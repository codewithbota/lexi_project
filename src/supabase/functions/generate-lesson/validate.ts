// LEX-28: checks one AI note before it is saved. Pure functions, no network, so they are unit tested.

export type Example = { sentence: string; translation: string };

export type StudyNote = {
  base_form: string;
  part_of_speech: string;
  item_type: 'word' | 'phrasal verb' | 'idiom';
  translation: string;
  simple_explanation: string;
  context_meaning: string;
  examples: Example[];
  answer_in_example_1: string;
  distractors: string[];
};

export type ValidationResult = { ok: true; note: StudyNote } | { ok: false; problems: string[] };

const ITEM_TYPES = ['word', 'phrasal verb', 'idiom'];
const MAX_FIELD_LENGTH = 500;

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= MAX_FIELD_LENGTH;
}

const normalise = (value: string) => value.trim().toLowerCase();

/** Returns a cleaned note, or the list of problems that make it unusable. */
export function validateNote(raw: unknown): ValidationResult {
  const problems: string[] = [];
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ok: false, problems: ['not an object'] };
  }
  const n = raw as Record<string, unknown>;

  for (const field of ['base_form', 'part_of_speech', 'translation', 'simple_explanation', 'context_meaning', 'answer_in_example_1']) {
    if (!isText(n[field])) problems.push(`${field} is missing or empty`);
  }
  if (typeof n.item_type !== 'string' || !ITEM_TYPES.includes(n.item_type)) {
    problems.push('item_type is not word, phrasal verb or idiom');
  }

  const examples = n.examples;
  if (!Array.isArray(examples) || examples.length !== 2) {
    problems.push('examples must have exactly 2 items');
  } else {
    examples.forEach((example, i) => {
      const e = example as Record<string, unknown> | null;
      if (!e || !isText(e.sentence) || !isText(e.translation)) problems.push(`example ${i + 1} is incomplete`);
    });
  }

  const distractors = n.distractors;
  if (!Array.isArray(distractors) || distractors.length !== 3 || !distractors.every(isText)) {
    problems.push('distractors must be 3 non-empty strings');
  } else {
    const lower = (distractors as string[]).map(normalise);
    if (new Set(lower).size !== 3) problems.push('distractors repeat');
    if (isText(n.answer_in_example_1) && lower.includes(normalise(n.answer_in_example_1))) {
      problems.push('a distractor equals the answer');
    }
    if (isText(n.base_form) && lower.includes(normalise(n.base_form))) {
      problems.push('a distractor equals the base form');
    }
  }

  // The Insert-a-word exercise hides answer_in_example_1 in example 1, so it must really be there.
  if (problems.length === 0) {
    const firstSentence = normalise((examples as Example[])[0].sentence);
    if (!firstSentence.includes(normalise(n.answer_in_example_1 as string))) {
      problems.push('answer_in_example_1 is not in example 1');
    }
  }

  if (problems.length > 0) return { ok: false, problems };

  const trim = (value: unknown) => (value as string).trim();
  return {
    ok: true,
    note: {
      base_form: trim(n.base_form),
      part_of_speech: trim(n.part_of_speech),
      item_type: n.item_type as StudyNote['item_type'],
      translation: trim(n.translation),
      simple_explanation: trim(n.simple_explanation),
      context_meaning: trim(n.context_meaning),
      examples: (examples as Example[]).map((e) => ({ sentence: e.sentence.trim(), translation: e.translation.trim() })),
      answer_in_example_1: trim(n.answer_in_example_1),
      distractors: (distractors as string[]).map((d) => d.trim()),
    },
  };
}

/** Parses the AI answer. Returns null when it is not a JSON array. */
export function parseAnswer(text: string): unknown[] | null {
  try {
    // Some models wrap JSON in ```json ... ``` despite the instruction; remove that wrapper.
    const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    const value = JSON.parse(cleaned);
    return Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}
