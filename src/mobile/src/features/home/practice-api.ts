// LEX-94: how many dictionary words are due for review today (srs_state, see LEX-38).
import { supabase } from '@/lib/supabase';

/** Local date as YYYY-MM-DD, e.g. 2026-12-24. */
export function localDate(date: Date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export async function countDueToday(): Promise<number> {
  const { count, error } = await supabase
    .from('srs_state')
    .select('word_id', { count: 'exact', head: true })
    .lte('next_review_date', localDate());
  if (error) throw error;
  return count ?? 0;
}
