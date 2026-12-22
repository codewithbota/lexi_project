// LEX-28: sends one batch to the AI, checks every note and retries only the items that failed.
// The AI call is passed in as a function, so the retry logic is tested with a fake model.

import { MAX_RETRIES } from './config.ts';
import { buildSystemInstruction, buildUserMessage, type Language, type PromptItem } from './prompt.ts';
import { parseAnswer, type StudyNote, validateNote } from './validate.ts';

/** Calls a model and returns its raw text answer. Throws on network or HTTP errors. */
export type CallModel = (systemInstruction: string, userMessage: string) => Promise<string>;

export type ItemResult<T extends PromptItem> =
  | { item: T; status: 'ready'; note: StudyNote }
  | { item: T; status: 'failed'; reason: string };

export type PipelineOptions = {
  maxRetries?: number;
  /** Wait before a retry; replaced by an instant function in tests. */
  wait?: (ms: number) => Promise<void>;
};

const defaultWait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function generateNotes<T extends PromptItem>(
  items: T[],
  language: Language,
  callModel: CallModel,
  options: PipelineOptions = {},
): Promise<ItemResult<T>[]> {
  const maxRetries = options.maxRetries ?? MAX_RETRIES;
  const wait = options.wait ?? defaultWait;
  const systemInstruction = buildSystemInstruction(language);

  const results = new Map<T, ItemResult<T>>();
  let pending = [...items];
  const lastReason = new Map<T, string>();

  for (let attempt = 0; attempt <= maxRetries && pending.length > 0; attempt++) {
    if (attempt > 0) await wait(1000 * attempt); // 1 s, then 2 s

    let answer: unknown[] | null = null;
    try {
      const text = await callModel(systemInstruction, buildUserMessage(pending));
      answer = parseAnswer(text);
      if (answer === null) pending.forEach((item) => lastReason.set(item, 'answer is not a JSON array'));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      pending.forEach((item) => lastReason.set(item, `request failed: ${message}`));
    }

    if (answer === null) continue; // whole batch failed; try all pending items again

    if (answer.length !== pending.length) {
      // Notes cannot be matched to items safely when the count differs.
      pending.forEach((item) => lastReason.set(item, `expected ${pending.length} notes, got ${answer!.length}`));
      continue;
    }

    const stillPending: T[] = [];
    pending.forEach((item, index) => {
      const checked = validateNote(answer![index]);
      if (checked.ok) {
        results.set(item, { item, status: 'ready', note: checked.note });
      } else {
        lastReason.set(item, checked.problems.join('; '));
        stillPending.push(item);
      }
    });
    pending = stillPending;
  }

  for (const item of pending) {
    results.set(item, { item, status: 'failed', reason: lastReason.get(item) ?? 'unknown error' });
  }

  // Keep the original order of the items.
  return items.map((item) => results.get(item)!);
}
