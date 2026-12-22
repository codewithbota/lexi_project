// LEX-30 / LEX-39: what happens when the user taps a word. Pure function, unit tested.
//
// Rules:
// 1. Tap a selected word or phrase -> it is removed.
// 2. First tap on a free word -> it becomes "pending" (blue) and waits for the second tap.
// 3. Tap the pending word again (or press "Add word") -> the word is selected.
// 4. Tap a later word in the same part, at most MAX_PHRASE_WORDS words away -> the phrase is selected.
// 5. Tap any other word -> the pending mark moves to that word.
// A new item is blocked when the lesson already has MAX_ITEMS_PER_LESSON items,
// and a phrase is blocked when it covers an already selected word.

import type { Token } from './tokenize';

export type Range = { start: number; end: number };

export type TapResult =
  | { type: 'remove'; index: number } // index in the `selected` list
  | { type: 'pending'; wordIndex: number }
  | { type: 'create'; range: Range; isPhrase: boolean }
  | { type: 'blocked'; reason: 'limit' | 'overlap' };

type TapInput = {
  words: Token[]; // words of the current part
  tappedIndex: number; // index in `words`
  pendingIndex: number | null;
  selected: Range[]; // all highlights of the lesson
  maxItems: number;
  maxPhraseWords: number;
};

const overlaps = (a: Range, b: Range) => a.start < b.end && b.start < a.end;

export function decideTap({ words, tappedIndex, pendingIndex, selected, maxItems, maxPhraseWords }: TapInput): TapResult {
  const tapped = words[tappedIndex];

  // 1. Remove an existing highlight
  const hit = selected.findIndex((range) => overlaps(range, tapped));
  if (hit !== -1) return { type: 'remove', index: hit };

  // 2. First tap
  if (pendingIndex === null) {
    return selected.length >= maxItems ? { type: 'blocked', reason: 'limit' } : { type: 'pending', wordIndex: tappedIndex };
  }

  // 3. Same word again: select the word
  if (tappedIndex === pendingIndex) {
    return { type: 'create', range: { start: tapped.start, end: tapped.end }, isPhrase: false };
  }

  // 4. Last word of a phrase
  const length = tappedIndex - pendingIndex + 1;
  if (tappedIndex > pendingIndex && length <= maxPhraseWords) {
    const range = { start: words[pendingIndex].start, end: tapped.end };
    if (selected.some((existing) => overlaps(existing, range))) return { type: 'blocked', reason: 'overlap' };
    return { type: 'create', range, isPhrase: true };
  }

  // 5. Somewhere else: move the pending mark
  return { type: 'pending', wordIndex: tappedIndex };
}

/** "Add word" button: selects the pending word. */
export function selectPending(words: Token[], pendingIndex: number): Range {
  const word = words[pendingIndex];
  return { start: word.start, end: word.end };
}
