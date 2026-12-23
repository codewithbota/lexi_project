// LEX-38: saves a flashcard answer to srs_state. Used by the flashcards screen (LEX-45).
import { supabase } from '@/lib/supabase';

import { nextReviewDate, nextState, type Rating, START_STATE, toDateString } from './sm2';

type SrsRow = {
  word_id: string;
  interval_days: number;
  ease_factor: number | string; // numeric can come as a string
  repetitions: number;
};

/** Words due today or earlier, oldest first. */
export async function listDueWordIds(limit = 20): Promise<string[]> {
  const { data, error } = await supabase
    .from('srs_state')
    .select('word_id')
    .lte('next_review_date', toDateString(new Date()))
    .order('next_review_date', { ascending: true })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map((row) => row.word_id as string);
}

/** Applies one answer with SM-2 and saves the new schedule. Returns the next review date. */
export async function reviewWord(wordId: string, rating: Rating): Promise<string> {
  const { data, error } = await supabase
    .from('srs_state')
    .select('word_id, interval_days, ease_factor, repetitions')
    .eq('word_id', wordId)
    .maybeSingle();
  if (error) throw error;

  const row = data as SrsRow | null;
  const current = row
    ? { intervalDays: row.interval_days, easeFactor: Number(row.ease_factor), repetitions: row.repetitions }
    : START_STATE;

  const next = nextState(current, rating);
  const date = nextReviewDate(next.intervalDays);

  const { error: saveError } = await supabase.from('srs_state').upsert(
    {
      word_id: wordId,
      interval_days: next.intervalDays,
      ease_factor: next.easeFactor,
      repetitions: next.repetitions,
      next_review_date: date,
      last_reviewed_at: new Date().toISOString(),
    },
    { onConflict: 'word_id' },
  );
  if (saveError) throw saveError;
  return date;
}
