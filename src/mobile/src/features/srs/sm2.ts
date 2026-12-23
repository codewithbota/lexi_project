// LEX-38: SM-2 spaced repetition (SuperMemo 2, P. Wozniak, 1990), adapted to three buttons.
// Pure functions without the database, so they are easy to test.

/** The three flashcard buttons (LEX-45). */
export type Rating = 'dont_know' | 'hard' | 'know';

/** One word's schedule, the same fields as the srs_state table. */
export type SrsState = {
  intervalDays: number; // days until the next review
  easeFactor: number; // how fast the interval grows, 2.5 at start, never below 1.3
  repetitions: number; // correct answers in a row
};

export const START_STATE: SrsState = { intervalDays: 0, easeFactor: 2.5, repetitions: 0 };
export const MIN_EASE = 1.3;

/**
 * SM-2 uses a grade from 0 to 5. Our buttons map to:
 * Don't know = 1 (forgot), Hard = 3 (remembered with difficulty), Know = 5 (easy).
 */
export const RATING_QUALITY: Record<Rating, number> = { dont_know: 1, hard: 3, know: 5 };

/** Rounds to 2 decimals, the precision of ease_factor numeric(4, 2) in the database. */
function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Next schedule after one answer.
 * - Don't know: start again, review tomorrow; the ease goes down.
 * - Hard / Know: 1st correct answer → 1 day, 2nd → 6 days, then interval × ease.
 */
export function nextState(state: SrsState, rating: Rating): SrsState {
  const q = RATING_QUALITY[rating];
  const easeFactor = Math.max(MIN_EASE, round2(state.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))));

  if (q < 3) {
    return { intervalDays: 1, easeFactor, repetitions: 0 };
  }

  const repetitions = state.repetitions + 1;
  let intervalDays: number;
  if (repetitions === 1) intervalDays = 1;
  else if (repetitions === 2) intervalDays = 6;
  else intervalDays = Math.round(state.intervalDays * state.easeFactor);

  return { intervalDays, easeFactor, repetitions };
}

/** Local date as YYYY-MM-DD (the user's day, not UTC). */
export function toDateString(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** The date of the next review: today + interval days. */
export function nextReviewDate(intervalDays: number, today: Date = new Date()): string {
  const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + intervalDays);
  return toDateString(date);
}
