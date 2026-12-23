-- LEX-35: one article per source link, so the article seed can be run again safely
-- (a second run updates the texts instead of adding copies).
alter table public.articles
  add constraint articles_source_url_key unique (source_url);
