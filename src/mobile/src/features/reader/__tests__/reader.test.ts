// LEX-30 / LEX-39: unit tests for word cutting and tap rules. Run with: npm test
import { describe, expect, it } from '@jest/globals';

import { MAX_ITEMS_PER_LESSON, MAX_PHRASE_WORDS } from '../reader-config';
import { decideTap, type Range, selectPending } from '../selection';
import { tokenize, wordsOf } from '../tokenize';

describe('tokenize', () => {
  const text = "Many students don't give up, even on well-known texts.";

  it('keeps every character: joined tokens equal the text', () => {
    expect(tokenize(text).map((t) => t.text).join('')).toBe(text);
  });

  it("keeps don't and well-known as one word, punctuation is not a word", () => {
    expect(wordsOf(tokenize(text)).map((t) => t.text)).toEqual([
      'Many', 'students', "don't", 'give', 'up', 'even', 'on', 'well-known', 'texts',
    ]);
  });

  it('gives positions in the whole lesson text, not in the part', () => {
    const full = 'First part. Second part here.';
    const from = full.indexOf('Second');
    const [first] = wordsOf(tokenize(full, from, full.length));
    expect(first).toMatchObject({ text: 'Second', start: from, end: from + 6 });
    expect(full.slice(first.start, first.end)).toBe('Second');
  });

  it('works with Russian and Kazakh letters too', () => {
    expect(wordsOf(tokenize('Сөз және слово.')).map((t) => t.text)).toEqual(['Сөз', 'және', 'слово']);
  });
});

describe('decideTap', () => {
  const words = wordsOf(tokenize('Many students give up when the article is very long and hard to read.'));
  const at = (i: number): Range => ({ start: words[i].start, end: words[i].end });
  const base = { words, selected: [] as Range[], maxItems: MAX_ITEMS_PER_LESSON, maxPhraseWords: MAX_PHRASE_WORDS };

  it('first tap marks the word as pending', () => {
    expect(decideTap({ ...base, tappedIndex: 2, pendingIndex: null })).toEqual({ type: 'pending', wordIndex: 2 });
  });

  it('second tap on the same word selects the word', () => {
    expect(decideTap({ ...base, tappedIndex: 2, pendingIndex: 2 })).toEqual({
      type: 'create', range: at(2), isPhrase: false,
    });
  });

  it('tap on a later word selects the phrase from first to last word', () => {
    const result = decideTap({ ...base, tappedIndex: 3, pendingIndex: 2 }); // give ... up
    expect(result).toEqual({ type: 'create', range: { start: words[2].start, end: words[3].end }, isPhrase: true });
  });

  it('a phrase longer than 8 words is not created; the pending mark moves', () => {
    expect(decideTap({ ...base, tappedIndex: 12, pendingIndex: 0 })).toEqual({ type: 'pending', wordIndex: 12 });
  });

  it('tap on an earlier word moves the pending mark', () => {
    expect(decideTap({ ...base, tappedIndex: 1, pendingIndex: 5 })).toEqual({ type: 'pending', wordIndex: 1 });
  });

  it('tap on a selected word removes it', () => {
    expect(decideTap({ ...base, selected: [at(0), at(4)], tappedIndex: 4, pendingIndex: null })).toEqual({
      type: 'remove', index: 1,
    });
  });

  it('tap on any word of a selected phrase removes the whole phrase', () => {
    const phrase = { start: words[2].start, end: words[3].end };
    expect(decideTap({ ...base, selected: [phrase], tappedIndex: 3, pendingIndex: null })).toEqual({
      type: 'remove', index: 0,
    });
  });

  it('a phrase over an already selected word is blocked', () => {
    expect(decideTap({ ...base, selected: [at(3)], tappedIndex: 4, pendingIndex: 2 })).toEqual({
      type: 'blocked', reason: 'overlap',
    });
  });

  it('the 51st item is blocked (LEX-39 acceptance)', () => {
    const fifty = Array.from({ length: MAX_ITEMS_PER_LESSON }, (_, i) => ({ start: 1000 + i * 10, end: 1005 + i * 10 }));
    expect(decideTap({ ...base, selected: fifty, tappedIndex: 0, pendingIndex: null })).toEqual({
      type: 'blocked', reason: 'limit',
    });
  });

  it('"Add word" selects the pending word', () => {
    expect(selectPending(words, 5)).toEqual(at(5));
  });
});
