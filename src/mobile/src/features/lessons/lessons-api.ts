// LEX-36: saving and reading lessons. Screens call these functions instead of Supabase directly,
// so the storage can change later without touching the screens.
import { supabase } from '@/lib/supabase';

import { normalizeText } from './lesson-input';

export type SourceType = 'paste' | 'article' | 'pdf';

export type Lesson = {
  id: string;
  title: string;
  text: string;
  source_type: SourceType;
  article_id: string | null;
  created_at: string;
};

type NewLesson = {
  title: string;
  text: string;
  sourceType: SourceType;
  articleId?: string | null;
};

/** Creates a lesson for the signed-in user and returns its id. user_id is filled in by the database. */
export async function createLesson({ title, text, sourceType, articleId = null }: NewLesson): Promise<string> {
  const { data, error } = await supabase
    .from('lessons')
    .insert({ title: title.trim(), text: normalizeText(text), source_type: sourceType, article_id: articleId })
    .select('id')
    .single();
  if (error) throw error;
  return data.id as string;
}

/** Reads one lesson of the signed-in user (RLS returns nothing for other users' lessons). */
export async function getLesson(id: string): Promise<Lesson | null> {
  const { data, error } = await supabase
    .from('lessons')
    .select('id, title, text, source_type, article_id, created_at')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data as Lesson | null;
}
