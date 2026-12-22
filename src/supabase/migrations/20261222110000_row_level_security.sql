-- LEX-27: Row Level Security
-- Rule: a signed-in user sees and changes only their own rows.
-- Articles are readable by every signed-in user; only the administrator adds them.
-- AI notes (words) and usage are written only by the server (Edge Function with the service role),
-- so a user cannot fake AI results or reset the daily limit.

alter table public.profiles   enable row level security;
alter table public.articles   enable row level security;
alter table public.lessons    enable row level security;
alter table public.highlights enable row level security;
alter table public.words      enable row level security;
alter table public.srs_state  enable row level security;
alter table public.usage      enable row level security;

-- profiles: read and update own profile (the row is created by the sign-up trigger)
create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles: update own" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- articles: read only
create policy "articles: read for signed-in users" on public.articles
  for select to authenticated using (true);

-- lessons: full access to own lessons
create policy "lessons: read own" on public.lessons
  for select to authenticated using (user_id = (select auth.uid()));
create policy "lessons: insert own" on public.lessons
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "lessons: update own" on public.lessons
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "lessons: delete own" on public.lessons
  for delete to authenticated using (user_id = (select auth.uid()));

-- highlights: own rows, and only inside own lessons
create policy "highlights: read own" on public.highlights
  for select to authenticated using (user_id = (select auth.uid()));
create policy "highlights: insert own" on public.highlights
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.lessons l where l.id = lesson_id and l.user_id = (select auth.uid()))
  );
create policy "highlights: update own" on public.highlights
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "highlights: delete own" on public.highlights
  for delete to authenticated using (user_id = (select auth.uid()));

-- words: read, edit (translation, is_saved) and delete own; no insert (server only)
create policy "words: read own" on public.words
  for select to authenticated using (user_id = (select auth.uid()));
create policy "words: update own" on public.words
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "words: delete own" on public.words
  for delete to authenticated using (user_id = (select auth.uid()));

-- srs_state: full access to own schedule, only for own words
create policy "srs_state: read own" on public.srs_state
  for select to authenticated using (user_id = (select auth.uid()));
create policy "srs_state: insert own" on public.srs_state
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.words w where w.id = word_id and w.user_id = (select auth.uid()))
  );
create policy "srs_state: update own" on public.srs_state
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "srs_state: delete own" on public.srs_state
  for delete to authenticated using (user_id = (select auth.uid()));

-- usage: read own counter only; writes come from the server
create policy "usage: read own" on public.usage
  for select to authenticated using (user_id = (select auth.uid()));
