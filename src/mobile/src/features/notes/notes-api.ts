// LEX-41 / LEX-42: AI consent, calling generate-lesson, reading notes and adding them to the dictionary.
import { FunctionsHttpError } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';

import type { BatchOutcome } from './notes-pipeline';

export type Example = { sentence: string; translation: string };

export type StudyNote = {
  id: string;
  highlight_id: string;
  status: 'ready' | 'failed';
  base_form: string | null;
  part_of_speech: string | null;
  item_type: 'word' | 'phrasal verb' | 'idiom' | null;
  translation: string | null;
  simple_explanation: string | null;
  context_meaning: string | null;
  examples: Example[];
  is_saved: boolean;
};

const NOTE_COLUMNS =
  'id, highlight_id, status, base_form, part_of_speech, item_type, translation, simple_explanation, context_meaning, examples, is_saved';

// ---------- consent (NFR-08) ----------

export async function hasAiConsent(): Promise<boolean> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return false;
  const { data, error } = await supabase.from('profiles').select('ai_consent_at').eq('id', auth.user.id).single();
  if (error) throw error;
  return data.ai_consent_at !== null;
}

/** Saves the time of consent in profiles.ai_consent_at. */
export async function giveAiConsent(): Promise<void> {
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('Not signed in');
  const { error } = await supabase
    .from('profiles')
    .update({ ai_consent_at: new Date().toISOString() })
    .eq('id', auth.user.id);
  if (error) throw error;
}

// ---------- notes ----------

export async function listNotes(lessonId: string): Promise<StudyNote[]> {
  const { data, error } = await supabase.from('words').select(NOTE_COLUMNS).eq('lesson_id', lessonId);
  if (error) throw error;
  return (data ?? []) as StudyNote[];
}

/** One call of the Edge Function for up to 10 highlights (LEX-28). */
export async function generateBatch(lessonId: string, highlightIds: string[]): Promise<BatchOutcome> {
  const { data, error } = await supabase.functions.invoke('generate-lesson', {
    body: { lesson_id: lessonId, highlight_ids: highlightIds },
  });

  if (error) {
    if (error instanceof FunctionsHttpError) {
      const body = await (error.context as Response).json().catch(() => null);
      if (body?.error === 'daily_limit_reached' || body?.error === 'consent_required') {
        return { kind: 'stop', reason: body.error };
      }
    }
    return { kind: 'error' };
  }

  const items = (data?.items ?? []) as { highlight_id: string; status: string }[];
  return {
    kind: 'ok',
    readyIds: items.filter((w) => w.status === 'ready').map((w) => w.highlight_id),
    failedIds: items.filter((w) => w.status === 'failed').map((w) => w.highlight_id),
  };
}

// ---------- dictionary (LEX-42) ----------

/**
 * "Add to dictionary": marks the notes as saved and creates their review schedule (SM-2, LEX-38).
 * A new schedule is due today, so the word appears in flashcards right away.
 */
export async function addToDictionary(noteIds: string[]): Promise<void> {
  if (noteIds.length === 0) return;
  const { error } = await supabase.from('words').update({ is_saved: true }).in('id', noteIds);
  if (error) throw error;

  const { error: srsError } = await supabase
    .from('srs_state')
    .upsert(
      noteIds.map((id) => ({ word_id: id })),
      { onConflict: 'word_id', ignoreDuplicates: true },
    );
  if (srsError) throw srsError;
}
