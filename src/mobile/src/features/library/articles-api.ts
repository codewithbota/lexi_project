// LEX-34: reading library articles and opening one as a lesson.
import { createLesson } from '@/features/lessons/lessons-api';
import { supabase } from '@/lib/supabase';

import type { ArticleCard } from './library-filter';

/** All articles without their text (the list does not need it, so it loads fast). */
export async function listArticles(): Promise<ArticleCard[]> {
  const { data, error } = await supabase
    .from('articles')
    .select('id, title, category, level, reading_minutes, created_at')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as ArticleCard[];
}

/**
 * Opens an article: if the user already started it, returns that lesson (with its highlights and notes);
 * otherwise copies the article into a new lesson. Returns the lesson id.
 */
export async function openArticleAsLesson(articleId: string): Promise<string> {
  const { data: existing, error: findError } = await supabase
    .from('lessons')
    .select('id')
    .eq('article_id', articleId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (findError) throw findError;
  if (existing) return existing.id as string;

  const { data: article, error } = await supabase
    .from('articles')
    .select('title, text')
    .eq('id', articleId)
    .single();
  if (error) throw error;

  return createLesson({ title: article.title, text: article.text, sourceType: 'article', articleId });
}
