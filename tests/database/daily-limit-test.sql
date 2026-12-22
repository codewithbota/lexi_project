-- LEX-29: daily AI limit test.
-- Run in Supabase: Dashboard -> SQL Editor -> paste -> Run.
-- Expected result: a table where every row has result = 'PASS'. Test data is deleted at the end.

delete from auth.users where id = '00000000-0000-0000-0000-0000000000c1';
drop table if exists pg_temp.results;
create temp table results (check_name text, result text);
grant all on results to authenticated;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000c1', 'limit-test@example.com');

-- 15 requests of 10 items = 150 items, all allowed
do $$
declare
  i integer;
  total integer;
begin
  for i in 1..15 loop
    total := public.reserve_ai_items('00000000-0000-0000-0000-0000000000c1', 10, 150);
  end loop;
  insert into results values ('150 items in one day are allowed',
    case when total = 150 then 'PASS' else 'FAIL: total = ' || total end);
end $$;

insert into results
select 'item 151 is refused',
  case when public.reserve_ai_items('00000000-0000-0000-0000-0000000000c1', 1, 150) = -1 then 'PASS' else 'FAIL' end;

insert into results
select 'a refused request does not change the counter',
  case when items_processed = 150 then 'PASS' else 'FAIL: ' || items_processed end
from public.usage where user_id = '00000000-0000-0000-0000-0000000000c1' and date = public.lexi_today();

-- 3 items failed in the AI: they are given back
select public.release_ai_items('00000000-0000-0000-0000-0000000000c1', 3);
insert into results
select 'failed items are given back',
  case when public.reserve_ai_items('00000000-0000-0000-0000-0000000000c1', 3, 150) = 150 then 'PASS' else 'FAIL' end;

-- Next day: move today's row to yesterday, the new day starts from zero
update public.usage set date = date - 1
where user_id = '00000000-0000-0000-0000-0000000000c1' and date = public.lexi_today();
insert into results
select 'the limit resets the next day',
  case when public.reserve_ai_items('00000000-0000-0000-0000-0000000000c1', 10, 150) = 10 then 'PASS' else 'FAIL' end;

-- The app (role authenticated) cannot call the limit functions
set role authenticated;
do $$
begin
  perform public.reserve_ai_items('00000000-0000-0000-0000-0000000000c1', 1, 1000);
  insert into results values ('the app cannot change the counter', 'FAIL');
exception
  when insufficient_privilege then insert into results values ('the app cannot change the counter', 'PASS');
  when others then insert into results values ('the app cannot change the counter', 'FAIL: ' || sqlerrm);
end $$;
reset role;

delete from auth.users where id = '00000000-0000-0000-0000-0000000000c1';

select * from results;
