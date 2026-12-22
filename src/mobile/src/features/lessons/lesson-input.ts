// LEX-36: rules for a new lesson (title and text). Pure functions, unit tested.
import { TEXT_MAX_LENGTH, TITLE_MAX_LENGTH } from '@/constants/limits';
import { en } from '@/i18n/en';

/**
 * Prepares pasted text for saving: Windows line breaks become "\n", spaces at both ends are removed.
 * Done before saving, so word positions in the reader match the saved text.
 */
export function normalizeText(text: string): string {
  return text.replace(/\r\n?/g, '\n').trim();
}

export type LessonInputCheck = {
  titleError: string | null;
  textError: string | null;
  length: number; // characters after normalizing
  overBy: number; // characters above the limit, 0 if the text fits
  canSave: boolean;
};

/** Checks the form. `showEmptyErrors` is false while the user is still typing, true after pressing Save. */
export function checkLessonInput(title: string, text: string, showEmptyErrors: boolean): LessonInputCheck {
  const cleanTitle = title.trim();
  const cleanText = normalizeText(text);
  const length = cleanText.length;
  const overBy = Math.max(0, length - TEXT_MAX_LENGTH);

  let titleError: string | null = null;
  if (cleanTitle.length > TITLE_MAX_LENGTH) titleError = en.lessons.titleTooLong;
  else if (cleanTitle.length === 0 && showEmptyErrors) titleError = en.lessons.titleRequired;

  let textError: string | null = null;
  if (overBy > 0) textError = en.lessons.textTooLong(overBy);
  else if (length === 0 && showEmptyErrors) textError = en.lessons.textRequired;

  const canSave = cleanTitle.length > 0 && cleanTitle.length <= TITLE_MAX_LENGTH && length > 0 && overBy === 0;
  return { titleError, textError, length, overBy, canSave };
}

/**
 * "Keep first 100,000 characters": cuts the text so it fits the limit.
 * Ends after the last sentence or, if there is none near the limit, after the last space,
 * so the text never ends in the middle of a word.
 */
export function keepFirst(text: string, max: number = TEXT_MAX_LENGTH): string {
  const clean = normalizeText(text);
  if (clean.length <= max) return clean;

  const head = clean.slice(0, max);
  const searchFrom = Math.floor(max * 0.9); // do not drop more than 10% of the allowed length
  const sentenceEnd = Math.max(head.lastIndexOf('. '), head.lastIndexOf('! '), head.lastIndexOf('? '), head.lastIndexOf('\n'));
  if (sentenceEnd >= searchFrom) return head.slice(0, sentenceEnd + 1).trim();

  const space = head.lastIndexOf(' ');
  if (space >= searchFrom) return head.slice(0, space).trim();

  return head;
}

/** "12 340 / 100 000" with spaces between thousands, the same on every phone. */
export function formatCounter(length: number, max: number = TEXT_MAX_LENGTH): string {
  const group = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${group(length)} / ${group(max)}`;
}
