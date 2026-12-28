-- One logical page per workspace/slug. Keep the existing legacy-active rule:
-- published or never-unpublished orphan rows count; historical deleted mirrors do not.
-- No changes to existing page content or publication state during migration.
create or replace function public.count_workspace_pages(target_hotel_id uuid)
returns bigint
language plpgsql
volatile
security invoker
set search_path = ''
as $$
begin
  if target_hotel_id is null then
    raise exception using errcode = '22004', message = 'missing_hotel_id';
  end if;
  if current_user = 'authenticated' and target_hotel_id is distinct from public.current_hotel_id() then
    raise exception using errcode = '42501', message = 'WORKSPACE_FORBIDDEN';
  end if;
  return (
    select count(*) from public.pages p where p.hotel_id = target_hotel_id
  ) + (
    select count(*) from public.informations i
    where i.hotel_id = target_hotel_id
      and (i.status = 'published' or i.unpublish_at is null)
      and not exists (
        select 1 from public.pages p where p.hotel_id = i.hotel_id and p.slug = i.slug
      )
  );
end;
$$;
revoke all on function public.count_workspace_pages(uuid) from public, anon, authenticated;
grant execute on function public.count_workspace_pages(uuid) to authenticated, service_role;

create or replace function private.enforce_page_creation_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  tier text;
  ceiling integer;
begin
  if new.hotel_id is null then return new; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.hotel_id::text, 0));
  select s.plan into tier from public.subscriptions s where s.hotel_id = new.hotel_id;
  ceiling := case tier when 'business' then 999 when 'pro' then 5 else 1 end;

  -- A matching mirror (in either direction) does not create another logical page.
  if tg_table_name = 'informations' and exists (
    select 1 from public.pages p where p.hotel_id = new.hotel_id and p.slug = new.slug
  ) then return new; end if;
  if tg_table_name = 'pages' and exists (
    select 1 from public.informations i where i.hotel_id = new.hotel_id and i.slug = new.slug
      and (i.status = 'published' or i.unpublish_at is null)
  ) then return new; end if;

  if public.count_workspace_pages(new.hotel_id) >= ceiling then
    raise exception using errcode = 'P0001', message = 'PAGE_LIMIT_REACHED';
  end if;
  return new;
end;
$$;
revoke all on function private.enforce_page_creation_limit() from public;

-- When a modern page is deleted, mark its retained publication copy as inactive
-- even if it was already a draft. Do this in the same deletion transaction.
create or replace function private.retire_deleted_page_mirror()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.informations
  set status = 'draft', publish_at = null,
      unpublish_at = coalesce(unpublish_at, pg_catalog.now()), updated_at = pg_catalog.now()
  where hotel_id = old.hotel_id and slug = old.slug
    and (status = 'published' or unpublish_at is null);
  return old;
end;
$$;
revoke all on function private.retire_deleted_page_mirror() from public;
drop trigger if exists retire_deleted_page_mirror on public.pages;
create trigger retire_deleted_page_mirror after delete on public.pages
for each row execute function private.retire_deleted_page_mirror();
