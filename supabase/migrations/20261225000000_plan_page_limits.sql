-- New commercial plan ceilings. No existing pages, cards or publication state are changed.
alter table public.subscriptions alter column max_published_pages set default 1;

update public.subscriptions
set max_published_pages = case plan when 'free' then 1 when 'pro' then 5 else 999 end
where plan in ('free', 'pro')
  and max_published_pages is distinct from case plan when 'free' then 1 else 5 end;

-- The existing bootstrap RPC previously reset Free to 3 on each login.
create or replace function private.ensure_hotel_subscription(target_hotel_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  sub_id uuid;
begin
  if target_hotel_id is null then raise exception 'missing_hotel_id'; end if;
  insert into public.subscriptions (hotel_id, plan, status, max_published_pages)
  values (target_hotel_id, 'free', 'active', 1)
  on conflict (hotel_id) do nothing;
  select id into sub_id from public.subscriptions where hotel_id = target_hotel_id;
  return sub_id;
end;
$$;

-- All creation paths (blank, templates, AI, older clients/direct API) share a DB-level guard.
-- UPDATE is deliberately not guarded: existing pages may be edited or republished.
create or replace function private.enforce_page_creation_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  tier text;
  ceiling integer;
  used_count integer;
begin
  if new.hotel_id is null then return new; end if;
  -- Serialize insertions for the same workspace.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.hotel_id::text, 0));
  select s.plan into tier from public.subscriptions s where s.hotel_id = new.hotel_id;
  ceiling := case tier when 'business' then 999 when 'pro' then 5 else 1 end;
  -- A publication mirror is not a new page. This lets pre-existing drafts publish.
  if tg_table_name = 'informations' and exists (
    select 1 from public.pages p where p.hotel_id = new.hotel_id and p.slug = new.slug
  ) then return new; end if;
  select count(*) into used_count from public.pages p where p.hotel_id = new.hotel_id;
  -- The legacy information-only editor is no longer the normal creation path.
  -- Guard its new inserts too, without counting deleted card-page publication mirrors.
  if tg_table_name = 'informations' then
    select used_count + count(*) into used_count from public.informations i
    where i.hotel_id = new.hotel_id
      and not exists (select 1 from public.pages p where p.hotel_id = i.hotel_id and p.slug = i.slug)
      and (i.status = 'published' or i.unpublish_at is null);
  end if;
  if used_count >= ceiling then
    raise exception using errcode = 'P0001', message = 'PAGE_LIMIT_REACHED';
  end if;
  return new;
end;
$$;
revoke all on function private.enforce_page_creation_limit() from public;
drop trigger if exists enforce_page_creation_limit on public.pages;
create trigger enforce_page_creation_limit before insert on public.pages
for each row execute function private.enforce_page_creation_limit();
drop trigger if exists enforce_page_creation_limit on public.informations;
create trigger enforce_page_creation_limit before insert on public.informations
for each row execute function private.enforce_page_creation_limit();
