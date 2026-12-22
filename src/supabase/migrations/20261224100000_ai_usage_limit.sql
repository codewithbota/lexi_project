-- LEX-29: daily AI limit, counted atomically on the server.
-- Also LEX-28: words.item_type now accepts the three types that the AI returns (prompt v3).

-- 1. item_type values used by prompt v3 and response_schema.json
alter table public.words drop constraint words_item_type_check;
alter table public.words
  add constraint words_item_type_check check (item_type in ('word', 'phrasal verb', 'idiom'));

-- 2. "Today" in Kazakhstan time (UTC+5), so the limit resets at local midnight, not at 05:00
create or replace function public.lexi_today()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Asia/Almaty')::date;
$$;

alter table public.usage alter column date set default public.lexi_today();

-- 3. Reserve p_count items before calling the AI.
--    Returns the new total for today, or -1 if the total would go above p_limit.
--    One statement with ON CONFLICT ... WHERE, so two parallel requests cannot both pass the limit.
create or replace function public.reserve_ai_items(p_user_id uuid, p_count integer, p_limit integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total integer;
begin
  if p_count <= 0 then
    raise exception 'p_count must be positive';
  end if;
  if p_count > p_limit then
    return -1;
  end if;

  insert into public.usage as u (user_id, date, items_processed)
  values (p_user_id, public.lexi_today(), p_count)
  on conflict (user_id, date) do update
    set items_processed = u.items_processed + excluded.items_processed
    where u.items_processed + excluded.items_processed <= p_limit
  returning u.items_processed into v_total;

  return coalesce(v_total, -1);
end;
$$;

-- 4. Give back reserved items that failed, so the user does not lose quota for AI errors.
create or replace function public.release_ai_items(p_user_id uuid, p_count integer)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.usage
  set items_processed = greatest(items_processed - p_count, 0)
  where user_id = p_user_id and date = public.lexi_today();
$$;

-- 5. Only the server (service role) may change the counter; the app cannot call these functions.
revoke execute on function public.reserve_ai_items(uuid, integer, integer) from public, anon, authenticated;
revoke execute on function public.release_ai_items(uuid, integer) from public, anon, authenticated;
grant execute on function public.reserve_ai_items(uuid, integer, integer) to service_role;
grant execute on function public.release_ai_items(uuid, integer) to service_role;
