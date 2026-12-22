// LEX-30: saving selected words and phrases (table highlights, LEX-27). RLS keeps them private.
import { supabase } from '@/lib/supabase';

export type Highlight = {
  id: string;
  start_offset: number;
  end_offset: number;
  text: string;
  sentence: string;
  colour: string;
};

const COLUMNS = 'id, start_offset, end_offset, text, sentence, colour';

export async function listHighlights(lessonId: string): Promise<Highlight[]> {
  const { data, error } = await supabase
    .from('highlights')
    .select(COLUMNS)
    .eq('lesson_id', lessonId)
    .order('start_offset');
  if (error) throw error;
  return (data ?? []) as Highlight[];
}

type NewHighlight = {
  lessonId: string;
  start: number;
  end: number;
  text: string;
  sentence: string;
  colour: 'yellow' | 'green';
};

export async function createHighlight(h: NewHighlight): Promise<Highlight> {
  const { data, error } = await supabase
    .from('highlights')
    .insert({
      lesson_id: h.lessonId,
      start_offset: h.start,
      end_offset: h.end,
      text: h.text,
      sentence: h.sentence,
      colour: h.colour,
    })
    .select(COLUMNS)
    .single();
  if (error) throw error;
  return data as Highlight;
}

export async function deleteHighlight(id: string): Promise<void> {
  const { error } = await supabase.from('highlights').delete().eq('id', id);
  if (error) throw error;
}
