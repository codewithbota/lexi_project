// LEX-32: splits a lesson text into reader parts and finds the sentence around a word.
// Parts are stored as character positions (start, end) in the original text, never as copies,
// so highlight offsets in the database always point into the same text.

import { PART_MAX_LENGTH, PART_MIN_SHARE, SENTENCE_MAX_LENGTH } from '@/constants/limits';

export type TextPart = {
  index: number;
  start: number;
  end: number;
};

const PARAGRAPH_END = /\n\s*\n|\n/g;
const SENTENCE_END = /[.!?…]["'”’)\]]*\s+/g; 
const WHITESPACE = /\s+/g;

/**
 * Last position in text[from, to) right after a match of `pattern`, or -1.
 * The break goes after the match, so the next part starts at a word, not at a space.
 */
function lastBreak(text: string, from: number, to: number, pattern: RegExp): number {
  const window = text.slice(from, to);
  let result = -1;
  pattern.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(window)) !== null) {
    result = from + match.index + match[0].length;
    if (match[0].length === 0) pattern.lastIndex++; 
  }
  return result;
}

/**
 * Splits text into parts of at most `maxLength` characters.
 * Each part ends, in order of preference, after a paragraph, after a sentence, after a space,
 * and only if none is found, in the middle of a very long word.
 * Joining all parts gives exactly the original text.
 */
export function splitIntoParts(text: string, maxLength: number = PART_MAX_LENGTH): TextPart[] {
  if (maxLength <= 0) throw new Error('maxLength must be positive');
  const parts: TextPart[] = [];
  let start = 0;

  while (start < text.length) {
    let end: number;

    if (text.length - start <= maxLength) {
      end = text.length; 
    } else {
      const limit = start + maxLength;
      const earliest = start + Math.floor(maxLength * PART_MIN_SHARE);
      end =
        [PARAGRAPH_END, SENTENCE_END, WHITESPACE]
          .map((pattern) => lastBreak(text, earliest, limit, pattern))
          .find((position) => position > earliest) ?? limit;
    }

    parts.push({ index: parts.length, start, end });
    start = end;
  }

  return parts;
}

/** The text of one part. */
export function partText(text: string, part: TextPart): string {
  return text.slice(part.start, part.end);
}

/**
 * The sentence that contains text[start, end). Sent to the AI together with the selected word.
 * Long sentences are cut around the word to SENTENCE_MAX_LENGTH characters.
 */
export function findSentence(text: string, start: number, end: number): string {
  if (start < 0 || end > text.length || start >= end) throw new Error('Invalid selection');

  // Back to the end of the previous sentence or line
  let from = start;
  while (from > 0 && !/[.!?…\n]/.test(text[from - 1])) from--;

  // Forward to the end of this sentence or line
  let to = end;
  while (to < text.length && !/[.!?…\n]/.test(text[to])) to++;
  if (to < text.length && text[to] !== '\n') to++; // keep the final punctuation mark

  let sentence = text.slice(from, to);
  const wordAt = start - from; // position of the word inside the sentence

  if (sentence.length > SENTENCE_MAX_LENGTH) {
    const half = Math.floor((SENTENCE_MAX_LENGTH - (end - start)) / 2);
    const cutFrom = Math.max(0, Math.min(wordAt - half, sentence.length - SENTENCE_MAX_LENGTH));
    sentence = sentence.slice(cutFrom, cutFrom + SENTENCE_MAX_LENGTH);
  }

  return sentence.replace(/\s+/g, ' ').trim();
}
