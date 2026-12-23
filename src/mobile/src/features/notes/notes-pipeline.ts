// LEX-41: sends the selected items to generate-lesson in batches of 10, one after another.
// The function that calls the server is passed in, so the logic is tested with a fake server.

/** Same batch size as on the server (LEX-28, config.ts). */
export const NOTES_BATCH_SIZE = 10;

/** [a,b,c,d] with size 2 -> [[a,b],[c,d]] */
export function chunk<T>(items: T[], size: number = NOTES_BATCH_SIZE): T[][] {
  if (size <= 0) throw new Error('size must be positive');
  const batches: T[][] = [];
  for (let i = 0; i < items.length; i += size) batches.push(items.slice(i, i + size));
  return batches;
}

export type BatchOutcome =
  | { kind: 'ok'; readyIds: string[]; failedIds: string[] }
  | { kind: 'stop'; reason: 'daily_limit_reached' | 'consent_required' }
  | { kind: 'error' }; // network or server error: the whole batch failed

export type CallBatch = (highlightIds: string[]) => Promise<BatchOutcome>;

export type RunSummary = {
  done: number; // items that got an answer (ready or failed)
  total: number;
  readyIds: string[];
  failedIds: string[];
  stoppedBy: 'daily_limit_reached' | 'consent_required' | null;
};

/**
 * Runs the batches in order and reports progress after each one: "10 / 23", "20 / 23", "23 / 23".
 * On the daily limit or missing consent it stops: the next batches would be refused too.
 * A batch with a network error marks its items as failed, so the user can press Try again.
 */
export async function runBatches(
  highlightIds: string[],
  callBatch: CallBatch,
  onProgress: (summary: RunSummary) => void,
): Promise<RunSummary> {
  const summary: RunSummary = { done: 0, total: highlightIds.length, readyIds: [], failedIds: [], stoppedBy: null };

  for (const batch of chunk(highlightIds)) {
    const outcome = await callBatch(batch);

    if (outcome.kind === 'stop') {
      summary.stoppedBy = outcome.reason;
      break;
    }
    if (outcome.kind === 'error') {
      summary.failedIds.push(...batch);
    } else {
      summary.readyIds.push(...outcome.readyIds);
      summary.failedIds.push(...outcome.failedIds);
    }
    summary.done += batch.length;
    onProgress({ ...summary, readyIds: [...summary.readyIds], failedIds: [...summary.failedIds] });
  }

  return summary;
}

/** Highlights that still need notes: no note yet, or the last attempt failed. */
export function itemsToPrepare(highlightIds: string[], readyHighlightIds: Set<string>): string[] {
  return highlightIds.filter((id) => !readyHighlightIds.has(id));
}
