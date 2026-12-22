-- LEX-27: Initial database schema for Lexi
-- Seven tables from the ER diagram (docs/02_technical_design).
-- Run once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- Later changes go into NEW migration files; this file is never edited after it is applied.

-- ---------------------------------------------------------------------------
-- Helper: keeps updated_at current on every UPDATE
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 1. profiles: one row per user, created automatically at sign-up
-- ---------------------------------------------------------------------------
create table public.profiles (
  id                   uuid primary key references auth.users (id) on delete cascade,
  display_name         text check (char_length(display_name) <= 50),
  interface_language   text not null default 'en' check (interface_language in ('en', 'ru', 'kk')),
  translation_language text not null default 'ru' check (translation_language in ('ru', 'kk')),
  theme                text not null default 'light' check (theme in ('light', 'dark')),
  daily_goal           integer not null default 10 check (daily_goal in (5, 10, 20)),
  reminder_time        time,
  ai_consent_at        timestamptz,            -- NFR-08: when the user agreed to send words to the AI; null = no consent
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Creates the profile row when a new account appears in auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 2. articles: library texts added by the content administrator
-- ---------------------------------------------------------------------------
create table public.articles (
  id              uuid primary key default gen_random_uuid(),
  title           text not null check (char_length(title) between 1 and 200),
  category        text not null check (category in ('life', 'sport', 'food', 'health')),
  level           text not null check (level in ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  reading_minutes integer not null check (reading_minutes > 0),
  text            text not null check (char_length(text) between 1 and 100000),
  source_url      text not null,              -- where the text was taken from
  licence         text not null,              -- e.g. 'Public domain (VOA)', 'CC BY-SA 4.0'
  created_at      timestamptz not null default now()
);

create index articles_category_level_idx on public.articles (category, level);

-- ---------------------------------------------------------------------------
-- 3. lessons: a text the user reads (from the library, pasted, later PDF)
-- ---------------------------------------------------------------------------
create table public.lessons (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  article_id  uuid references public.articles (id) on delete set null,
  title       text not null check (char_length(title) between 1 and 200),
  source_type text not null check (source_type in ('article', 'paste', 'pdf')),
  text        text not null check (char_length(text) between 1 and 100000),
  created_at  timestamptz not null default now(),
  check (source_type <> 'article' or article_id is not null)
);

create index lessons_user_created_idx on public.lessons (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 4. highlights: words and phrases the user selected in a lesson
--    start_offset / end_offset = character positions in lessons.text
--    ("start" and "end" in the ER diagram; "end" is a reserved word in SQL)
-- ---------------------------------------------------------------------------
create table public.highlights (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  lesson_id    uuid not null references public.lessons (id) on delete cascade,
  start_offset integer not null check (start_offset >= 0),
  end_offset   integer not null,
  text         text not null check (char_length(text) between 1 and 200),
  sentence     text not null check (char_length(sentence) between 1 and 1000),  -- sent to the AI with the word
  colour       text not null default 'yellow' check (colour in ('yellow', 'green', 'blue', 'pink', 'orange')),
  created_at   timestamptz not null default now(),
  check (end_offset > start_offset),
  unique (lesson_id, start_offset, end_offset)
);

create index highlights_lesson_idx on public.highlights (lesson_id);

-- ---------------------------------------------------------------------------
-- 5. words: AI study notes for a highlight; is_saved = added to the dictionary
-- ---------------------------------------------------------------------------
create table public.words (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null default auth.uid() references auth.users (id) on delete cascade,
  lesson_id           uuid not null references public.lessons (id) on delete cascade,
  highlight_id        uuid unique references public.highlights (id) on delete set null,
  status              text not null default 'ready' check (status in ('ready', 'failed')),
  base_form           text,
  part_of_speech      text,
  item_type           text check (item_type in ('word', 'phrase')),
  translation         text,                   -- shown to the user (may be edited)
  ai_translation      text,                   -- original AI translation, kept for comparison
  is_edited           boolean not null default false,
  simple_explanation  text,
  context_meaning     text,
  examples            jsonb not null default '[]'::jsonb,  -- [{ "en": "...", "translation": "..." }, ...]
  distractors         jsonb not null default '[]'::jsonb,  -- wrong options for Insert a word
  answer_in_example_1 text,                   -- the form of the word used in example 1
  ai_model            text,                   -- e.g. 'gemini-3.5-flash-lite'
  prompt_version      text,                   -- e.g. 'v3'
  is_saved            boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  check (status <> 'ready' or (base_form is not null and translation is not null))
);

create index words_lesson_idx on public.words (lesson_id);
create index words_user_saved_idx on public.words (user_id) where is_saved;

create trigger words_set_updated_at
  before update on public.words
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 6. srs_state: SM-2 review schedule, one row per saved word
-- ---------------------------------------------------------------------------
create table public.srs_state (
  word_id          uuid primary key references public.words (id) on delete cascade,
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  interval_days    integer not null default 0 check (interval_days >= 0),
  ease_factor      numeric(4, 2) not null default 2.50 check (ease_factor >= 1.30),
  repetitions      integer not null default 0 check (repetitions >= 0),
  next_review_date date not null default current_date,
  last_reviewed_at timestamptz
);

create index srs_state_user_due_idx on public.srs_state (user_id, next_review_date);

-- ---------------------------------------------------------------------------
-- 7. usage: AI items processed per user per day (daily limit 150)
-- ---------------------------------------------------------------------------
create table public.usage (
  user_id         uuid not null references auth.users (id) on delete cascade,
  date            date not null default current_date,
  items_processed integer not null default 0 check (items_processed >= 0),
  primary key (user_id, date)
);
