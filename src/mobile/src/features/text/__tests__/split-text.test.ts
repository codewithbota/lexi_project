// LEX-32: unit tests for text splitting. Run with: npm test
import { describe, expect, it } from '@jest/globals';

import { findSentence, partText, splitIntoParts } from '../split-text';
import { PART_MAX_LENGTH, SENTENCE_MAX_LENGTH } from '@/constants/limits';

const SENTENCE = 'Reading every day helps learners remember new words in context. ';

/** A text of about `length` characters made of sentences and paragraphs. */
function makeText(length: number): string {
  let text = '';
  let n = 0;
  while (text.length < length) {
    text += SENTENCE;
    n++;
    if (n % 8 === 0) text += '\n\n';
  }
  return text.slice(0, length);
}

describe('splitIntoParts', () => {
  it('returns no parts for an empty text', () => {
    expect(splitIntoParts('')).toEqual([]);
  });

  it('keeps a short text in one part', () => {
    const text = 'A short text.';
    expect(splitIntoParts(text)).toEqual([{ index: 0, start: 0, end: text.length }]);
  });

  it('gives at least 12 parts for 60,000 characters (LEX-32 acceptance)', () => {
    expect(splitIntoParts(makeText(60_000)).length).toBeGreaterThanOrEqual(12);
  });

  it('never makes a part longer than 5,000 characters', () => {
    const parts = splitIntoParts(makeText(100_000));
    for (const part of parts) expect(part.end - part.start).toBeLessThanOrEqual(PART_MAX_LENGTH);
  });

  it('loses no characters: joined parts equal the original text', () => {
    const text = makeText(100_000);
    const parts = splitIntoParts(text);
    expect(parts.map((p) => partText(text, p)).join('')).toBe(text);
    parts.forEach((p, i) => {
      expect(p.index).toBe(i);
      if (i > 0) expect(p.start).toBe(parts[i - 1].end);
    });
  });

  it('ends a part after a paragraph when there is one', () => {
    const paragraph = 'word '.repeat(800).trim() + '.\n\n'; // about 4,000 characters
    const text = paragraph + 'word '.repeat(400);
    const [first] = splitIntoParts(text);
    expect(partText(text, first).endsWith('\n\n')).toBe(true);
  });

  it('ends a part after a sentence when there is no paragraph', () => {
    const text = 'This is a sentence. '.repeat(400); // 8,000 characters, no line breaks
    const [first] = splitIntoParts(text);
    expect(partText(text, first).endsWith('. ')).toBe(true);
  });

  it('cuts a very long word only when there is no other place', () => {
    const text = 'a'.repeat(12_000);
    const parts = splitIntoParts(text);
    expect(parts.map((p) => p.end - p.start)).toEqual([5_000, 5_000, 2_000]);
  });

  it('works with Windows line breaks', () => {
    const text = makeText(20_000).replace(/\n/g, '\r\n');
    const parts = splitIntoParts(text);
    expect(parts.map((p) => partText(text, p)).join('')).toBe(text);
  });
});

describe('findSentence', () => {
  const text = 'I like tea. Many students give up when the article is long! Then they rest.';

  it('returns the sentence around the selected word', () => {
    const start = text.indexOf('give up');
    expect(findSentence(text, start, start + 'give up'.length)).toBe(
      'Many students give up when the article is long!',
    );
  });

  it('works for the first and the last sentence', () => {
    expect(findSentence(text, 2, 6)).toBe('I like tea.');
    const start = text.indexOf('rest');
    expect(findSentence(text, start, start + 4)).toBe('Then they rest.');
  });

  it('stops at a line break (a title has no full stop)', () => {
    const withTitle = 'How memory works\nWe remember words better in context.';
    expect(findSentence(withTitle, 4, 10)).toBe('How memory works');
  });

  it('cuts a very long sentence but keeps the word', () => {
    const long = 'word '.repeat(600) + 'target ' + 'word '.repeat(600) + '.';
    const start = long.indexOf('target');
    const sentence = findSentence(long, start, start + 6);
    expect(sentence.length).toBeLessThanOrEqual(SENTENCE_MAX_LENGTH);
    expect(sentence).toContain('target');
  });

  it('rejects an empty selection', () => {
    expect(() => findSentence(text, 3, 3)).toThrow();
  });
});
