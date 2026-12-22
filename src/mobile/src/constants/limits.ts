// Text limits in one place (LEX-32, LEX-36). Each number has a written reason in the technical design.
/** Longest text in one lesson. 30 dense pages are about 90,000 characters. */
export const TEXT_MAX_LENGTH = 100_000;
/** Longest lesson title (same limit as lessons.title in the database). */
export const TITLE_MAX_LENGTH = 200;
/** A reader part is at most this long: about 2-2.5 pages, 4-6 minutes of reading, fast to show on a phone. */
export const PART_MAX_LENGTH = 5_000;
/** A part may end earlier (at a paragraph or sentence end) but not shorter than this share of the maximum. */
export const PART_MIN_SHARE = 0.7;
/** The sentence sent to the AI with a word is cut to this length (same limit as highlights.sentence). */
export const SENTENCE_MAX_LENGTH = 1_000;
