-- LEX-27: Row Level Security test (two accounts)
-- Run in Supabase: Dashboard -> SQL Editor -> paste -> Run.
-- The test users and their data are deleted at the end, so no test data stays in the database.
-- Expected result: a table where every row has result = 'PASS'.

-- Clean up after an earlier interrupted run
delete from auth.users where id in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b');
drop table if exists pg_temp.results;
create temp table results (check_name text, result text);
grant all on results to authenticated;

-- Two test users
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'rls-test-a@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'rls-test-b@example.com');

-- Act as user A: create a lesson and a highlight
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', false);

insert into public.lessons (id, title, source_type, text)
values ('00000000-0000-0000-0000-0000000000a1', 'Lesson of A', 'paste', 'The quick brown fox jumps over the lazy dog.');

insert into public.highlights (lesson_id, start_offset, end_offset, text, sentence)
values ('00000000-0000-0000-0000-0000000000a1', 4, 9, 'quick', 'The quick brown fox jumps over the lazy dog.');

insert into results
select 'A sees own lesson', case when count(*) = 1 then 'PASS' else 'FAIL' end from public.lessons;

-- Act as user B
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', false);

insert into results
select 'B cannot read lessons of A', case when count(*) = 0 then 'PASS' else 'FAIL' end
from public.lessons where id = '00000000-0000-0000-0000-0000000000a1';

insert into results
select 'B cannot read highlights of A', case when count(*) = 0 then 'PASS' else 'FAIL' end from public.highlights;

with changed as (
  update public.lessons set title = 'Changed by B' where id = '00000000-0000-0000-0000-0000000000a1' returning 1
)
insert into results
select 'B cannot change lesson of A', case when count(*) = 0 then 'PASS' else 'FAIL' end from changed;

with removed as (
  delete from public.lessons where id = '00000000-0000-0000-0000-0000000000a1' returning 1
)
insert into results
select 'B cannot delete lesson of A', case when count(*) = 0 then 'PASS' else 'FAIL' end from removed;

-- B tries to add a highlight into the lesson of A (must be refused)
do $$
begin
  insert into public.highlights (lesson_id, start_offset, end_offset, text, sentence)
  values ('00000000-0000-0000-0000-0000000000a1', 10, 15, 'brown', 'The quick brown fox jumps over the lazy dog.');
  insert into results values ('B cannot add highlight to lesson of A', 'FAIL');
exception
  when insufficient_privilege then insert into results values ('B cannot add highlight to lesson of A', 'PASS');
  when others then insert into results values ('B cannot add highlight to lesson of A', 'FAIL: ' || sqlerrm);
end $$;

-- B creates an own lesson, then tries to write AI notes into it directly (must be refused: server only)
insert into public.lessons (id, title, source_type, text)
values ('00000000-0000-0000-0000-0000000000b1', 'Lesson of B', 'paste', 'Reading every day builds vocabulary.');

do $$
begin
  insert into public.words (lesson_id, base_form, translation)
  values ('00000000-0000-0000-0000-0000000000b1', 'vocabulary', 'словарный запас');
  insert into results values ('Users cannot insert AI notes', 'FAIL');
exception
  when insufficient_privilege then insert into results values ('Users cannot insert AI notes', 'PASS');
  when others then insert into results values ('Users cannot insert AI notes', 'FAIL: ' || sqlerrm);
end $$;

-- B tries to reset the daily limit (must be refused: server only)
do $$
begin
  insert into public.usage (user_id, items_processed) values ('00000000-0000-0000-0000-00000000000b', 0);
  insert into results values ('Users cannot write usage', 'FAIL');
exception
  when insufficient_privilege then insert into results values ('Users cannot write usage', 'PASS');
  when others then insert into results values ('Users cannot write usage', 'FAIL: ' || sqlerrm);
end $$;

-- Profiles were created by the sign-up trigger; B sees only own profile
insert into results
select 'B sees only own profile', case when count(*) = 1 then 'PASS' else 'FAIL' end from public.profiles;

-- Back to the admin role and delete the test users (their lessons, highlights and profiles go with them)
reset role;
delete from auth.users where id in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b');

select * from results;
