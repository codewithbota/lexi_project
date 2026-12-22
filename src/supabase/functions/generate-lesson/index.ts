// LEX-28 / LEX-29: Edge Function generate-lesson.
// Input:  POST { lesson_id, highlight_ids: [up to 10 ids] } with the user's login token.
// Output: study notes saved in the words table, failed items, today's usage.
// The Gemini key lives only here (Supabase secret GEMINI_API_KEY); the app never sees it.

import { createClient } from 'npm:@supabase/supabase-js@2';

import { BATCH_SIZE, DAILY_LIMIT, DEFAULT_MODEL, PROMPT_VERSION } from './config.ts';
import { createGeminiCaller } from './gemini.ts';
import { generateNotes } from './pipeline.ts';
import type { Language } from './prompt.ts';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' },
  });
}

type Highlight = { id: string; text: string; sentence: string };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  try {
    return await handle(req);
  } catch (error) {
    console.error('generate-lesson failed', error instanceof Error ? error.message : error);
    return json({ error: 'internal_error' }, 500);
  }
});

async function handle(req: Request): Promise<Response> {
  const startedAt = Date.now();

  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) return json({ error: 'server_not_configured' }, 500);
  const model = Deno.env.get('GEMINI_MODEL') ?? DEFAULT_MODEL;

  // Server client: can write words and usage. Used only after the user is checked below.
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });

  // 1. Who is calling?
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'unauthorized' }, 401);
  const { data: userData, error: userError } = await admin.auth.getUser(token);
  if (userError || !userData.user) return json({ error: 'unauthorized' }, 401);
  const userId = userData.user.id;

  // 2. Check the request
  const body = await req.json().catch(() => null);
  const lessonId: unknown = body?.lesson_id;
  const highlightIds: unknown = body?.highlight_ids;
  if (
    typeof lessonId !== 'string' || !UUID.test(lessonId) ||
    !Array.isArray(highlightIds) || highlightIds.length === 0 || highlightIds.length > BATCH_SIZE ||
    !highlightIds.every((id) => typeof id === 'string' && UUID.test(id)) ||
    new Set(highlightIds).size !== highlightIds.length
  ) {
    return json({ error: 'bad_request', message: `Send lesson_id and 1-${BATCH_SIZE} different highlight_ids` }, 400);
  }
  const ids = highlightIds as string[];

  // 3. Consent (NFR-08): no AI call without it
  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('translation_language, ai_consent_at')
    .eq('id', userId)
    .single();
  if (profileError || !profile) return json({ error: 'profile_not_found' }, 404);
  if (!profile.ai_consent_at) return json({ error: 'consent_required' }, 403);
  const language = profile.translation_language as Language;

  // 4. The highlights must belong to this user and this lesson
  const { data: highlights, error: highlightsError } = await admin
    .from('highlights')
    .select('id, text, sentence')
    .eq('user_id', userId)
    .eq('lesson_id', lessonId)
    .in('id', ids);
  if (highlightsError) throw highlightsError;
  if (!highlights || highlights.length !== ids.length) return json({ error: 'highlight_not_found' }, 404);

  // 5. Items that already have a ready note are returned as they are (no new AI cost)
  const { data: readyWords, error: readyError } = await admin
    .from('words')
    .select('*')
    .in('highlight_id', ids)
    .eq('status', 'ready');
  if (readyError) throw readyError;
  const readyIds = new Set((readyWords ?? []).map((w) => w.highlight_id));
  const toProcess = (highlights as Highlight[]).filter((h) => !readyIds.has(h.id));

  if (toProcess.length === 0) {
    return json({ items: orderByRequest(readyWords ?? [], ids), failed: [], usage: await todayUsage(admin, userId) });
  }

  // 6. Daily limit (LEX-29): reserve the items before calling the AI
  const { data: total, error: reserveError } = await admin.rpc('reserve_ai_items', {
    p_user_id: userId,
    p_count: toProcess.length,
    p_limit: DAILY_LIMIT,
  });
  if (reserveError) throw reserveError;
  if (total === -1) {
    return json({ error: 'daily_limit_reached', usage: await todayUsage(admin, userId) }, 429);
  }

  // 7. AI notes with checks and up to 2 retries
  const results = await generateNotes(toProcess, language, createGeminiCaller(apiKey, model));
  const failed = results.filter((r) => r.status === 'failed');

  // 8. Failed items do not count towards the limit
  if (failed.length > 0) {
    const { error: releaseError } = await admin.rpc('release_ai_items', { p_user_id: userId, p_count: failed.length });
    if (releaseError) throw releaseError;
  }

  // 9. Save notes; a failed item is saved with status 'failed' so the app can show "Try again"
  const rows = results.map((r) => {
    const base = { user_id: userId, lesson_id: lessonId, highlight_id: r.item.id, ai_model: model, prompt_version: PROMPT_VERSION };
    if (r.status === 'failed') {
      return {
        ...base, status: 'failed', base_form: null, part_of_speech: null, item_type: null, translation: null,
        ai_translation: null, simple_explanation: null, context_meaning: null, examples: [], distractors: [],
        answer_in_example_1: null, is_edited: false,
      };
    }
    const n = r.note;
    return {
      ...base, status: 'ready', base_form: n.base_form, part_of_speech: n.part_of_speech, item_type: n.item_type,
      translation: n.translation, ai_translation: n.translation, simple_explanation: n.simple_explanation,
      context_meaning: n.context_meaning, examples: n.examples, distractors: n.distractors,
      answer_in_example_1: n.answer_in_example_1, is_edited: false,
    };
  });
  const { data: saved, error: saveError } = await admin.from('words').upsert(rows, { onConflict: 'highlight_id' }).select();
  if (saveError) throw saveError;

  // Log numbers only, never the user's text (privacy)
  console.log(JSON.stringify({
    event: 'generate-lesson', model, items: toProcess.length, failed: failed.length, ms: Date.now() - startedAt,
  }));

  return json({
    items: orderByRequest([...(readyWords ?? []), ...(saved ?? [])], ids),
    failed: failed.map((r) => ({ highlight_id: r.item.id, reason: r.status === 'failed' ? r.reason : '' })),
    usage: await todayUsage(admin, userId),
  });
}

function orderByRequest<T extends { highlight_id: string }>(rows: T[], ids: string[]): T[] {
  return [...rows].sort((a, b) => ids.indexOf(a.highlight_id) - ids.indexOf(b.highlight_id));
}

// deno-lint-ignore no-explicit-any
async function todayUsage(admin: any, userId: string) {
  const { data: today } = await admin.rpc('lexi_today');
  const { data } = await admin.from('usage').select('items_processed').eq('user_id', userId).eq('date', today).maybeSingle();
  return { used: data?.items_processed ?? 0, limit: DAILY_LIMIT };
}
