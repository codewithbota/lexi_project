// LEX-30 / LEX-39: reader settings in one place.

/** Words and phrases per lesson (FR-13). 50 items = 5 AI batches of 10, about 4 minutes of AI work. */
export const MAX_ITEMS_PER_LESSON = 50;

/** Longest phrase in words. Phrasal verbs and idioms are short ("a blessing in disguise" = 4). */
export const MAX_PHRASE_WORDS = 8;

/** Highlight colours (soft, so the text stays readable). */
export const READER_COLORS = {
  word: '#FDE68A', // yellow
  phrase: '#BBF7D0', // green
  pending: '#BFDBFE', // blue: first tap, waiting for the second
};
