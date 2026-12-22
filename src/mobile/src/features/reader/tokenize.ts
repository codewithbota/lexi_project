// LEX-30: cuts a reader part into words and the gaps between them.
// Every token keeps its position in the WHOLE lesson text, so a highlight is saved as start/end offsets.

export type Token = {
  text: string;
  start: number; // position in the whole lesson text
  end: number; // exclusive
  isWord: boolean;
};

// Letters or digits, joined by an apostrophe or hyphen inside the word: don't, well-known, 2026
const WORD = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;

/** Tokens of text[from, to). Joining all token texts gives exactly that slice. */
export function tokenize(text: string, from = 0, to = text.length): Token[] {
  const slice = text.slice(from, to);
  const tokens: Token[] = [];
  let last = 0;

  for (const match of slice.matchAll(WORD)) {
    const index = match.index ?? 0;
    if (index > last) {
      tokens.push({ text: slice.slice(last, index), start: from + last, end: from + index, isWord: false });
    }
    tokens.push({ text: match[0], start: from + index, end: from + index + match[0].length, isWord: true });
    last = index + match[0].length;
  }
  if (last < slice.length) {
    tokens.push({ text: slice.slice(last), start: from + last, end: to, isWord: false });
  }
  return tokens;
}

/** Only the words, in order. A word's place in this list is its "word index" in the part. */
export function wordsOf(tokens: Token[]): Token[] {
  return tokens.filter((token) => token.isWord);
}
