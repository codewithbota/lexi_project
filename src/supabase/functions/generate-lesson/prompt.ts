// LEX-28: prompt v3 (docs/02_technical_design/prompts) and the JSON schema the AI must follow.

export type Language = 'ru' | 'kk';

export type PromptItem = {
  text: string; // the selected word or phrase
  sentence: string; // the sentence it came from
};

const LANGUAGE_NAMES: Record<Language, string> = {
  ru: 'Russian',
  kk: 'Kazakh',
};

export function languageName(language: Language): string {
  return LANGUAGE_NAMES[language];
}

/** System instruction v3 with the target language filled in. */
export function buildSystemInstruction(language: Language): string {
  const name = languageName(language);
  const kazakhNote = language === 'kk' ? '\nFor Kazakh use natural standard Kazakh in Cyrillic.' : '';
  return `You are an English vocabulary teacher for ${name}-speaking learners at B1 level.${kazakhNote}

The user sends numbered items. Each item is a word or phrase selected from a text, followed by the sentence it came from.
Return ONLY a valid JSON array with one object per item, in the same order. No Markdown, no comments, no text outside the array.

Each object has exactly these fields:
- base_form: the dictionary form of the item.
- part_of_speech: noun, verb, adjective, adverb, phrasal verb, idiom or other.
- item_type: "word", "phrasal verb" or "idiom".
- translation: ONE short, natural ${name} equivalent of the meaning used in the sentence. No lists, no synonyms, no alternative meanings.
- simple_explanation: one short sentence in simple English (B1) that explains the item in general.
- context_meaning: one short sentence in simple English that says what the item means in THIS sentence. Refer to the situation in the sentence; do not copy the sentence.
- examples: exactly 2 objects, each {"sentence": ..., "translation": ...}. New, natural, short English sentences (B1) that use the same meaning as "translation", each with a natural ${name} translation of the whole sentence.
- answer_in_example_1: the exact form of the item in the first example, including any inflection.
- distractors: exactly 3 different English words or phrases of the same type and difficulty. Each one must fit the first example grammatically but make it clearly wrong in meaning. No synonyms. Nothing that could also be correct. Do not repeat distractors across items.

Rules: use the sentence to choose the right meaning; one meaning per item; natural ${name}, never word-for-word; do not invent facts about the text; keep every field short; do not add fields; do not explain your work.`;
}

/** Removes line breaks and the "|" separator so a text cannot break the item format. */
function clean(value: string): string {
  return value.replace(/[\r\n|]+/g, ' ').replace(/\s+/g, ' ').trim();
}

/** User message: "Items:\n1. give up | Many students give up ..." */
export function buildUserMessage(items: PromptItem[]): string {
  const lines = items.map((item, index) => `${index + 1}. ${clean(item.text)} | ${clean(item.sentence)}`);
  return `Items:\n${lines.join('\n')}`;
}

/** Structured output schema (docs/02_technical_design/prompts/response_schema.json). */
export const RESPONSE_SCHEMA = {
  type: 'ARRAY',
  items: {
    type: 'OBJECT',
    properties: {
      base_form: { type: 'STRING' },
      part_of_speech: { type: 'STRING' },
      item_type: { type: 'STRING', enum: ['word', 'phrasal verb', 'idiom'] },
      translation: { type: 'STRING' },
      simple_explanation: { type: 'STRING' },
      context_meaning: { type: 'STRING' },
      examples: {
        type: 'ARRAY',
        minItems: 2,
        maxItems: 2,
        items: {
          type: 'OBJECT',
          properties: {
            sentence: { type: 'STRING' },
            translation: { type: 'STRING' },
          },
          required: ['sentence', 'translation'],
        },
      },
      answer_in_example_1: { type: 'STRING' },
      distractors: { type: 'ARRAY', minItems: 3, maxItems: 3, items: { type: 'STRING' } },
    },
    required: [
      'base_form',
      'part_of_speech',
      'item_type',
      'translation',
      'simple_explanation',
      'context_meaning',
      'examples',
      'answer_in_example_1',
      'distractors',
    ],
  },
} as const;
