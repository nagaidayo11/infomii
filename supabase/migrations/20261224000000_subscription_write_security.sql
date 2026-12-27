-- Only trusted server operations (Stripe, Apple, bootstrap, approved development
-- entitlements) may modify billing rows. Existing subscriptions are not changed.
revoke insert, update, delete, truncate on table public.subscriptions from public, anon, authenticated;
drop policy if exists "authenticated create own subscriptions" on public.subscriptions;
drop policy if exists "authenticated update own subscriptions" on public.subscriptions;
drop policy if exists "authenticated delete own subscriptions" on public.subscriptions;

-- A member must not assign themselves to another workspace / role to bypass its
-- entitlement. Membership changes are handled by the existing server/definer RPCs.
revoke update on table public.hotel_memberships from public, anon, authenticated;
drop policy if exists "authenticated update own memberships" on public.hotel_memberships;

-- Preserve the legacy null-owner repair for an existing admin, but prevent members
-- from replacing an existing owner (including assigning a dev allowlisted user).
create or replace function private.protect_workspace_owner()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if new.owner_user_id is not distinct from old.owner_user_id then return new; end if;
  if current_user in ('authenticated', 'anon') then
    if old.owner_user_id is null and new.owner_user_id = auth.uid() and exists (
      select 1 from public.hotel_memberships m
      where m.hotel_id = old.id and m.user_id = auth.uid() and m.role = 'admin'
    ) then return new; end if;
    raise exception using errcode = '42501', message = 'WORKSPACE_OWNER_CHANGE_FORBIDDEN';
  end if;
  return new;
end;
$$;
revoke all on function private.protect_workspace_owner() from public;
drop trigger if exists protect_workspace_owner on public.hotels;
create trigger protect_workspace_owner before update of owner_user_id on public.hotels
for each row execute function private.protect_workspace_owner();

-- Fail the migration instead of silently retaining inherited/column write grants.
do $$
begin
  if has_any_column_privilege('authenticated', 'public.subscriptions', 'INSERT,UPDATE')
    or has_table_privilege('authenticated','public.subscriptions','DELETE,TRUNCATE')
    or has_any_column_privilege('anon','public.subscriptions','INSERT,UPDATE')
    or has_table_privilege('anon','public.subscriptions','DELETE,TRUNCATE')
    or has_any_column_privilege('authenticated','public.hotel_memberships','UPDATE')
    or has_any_column_privilege('anon','public.hotel_memberships','UPDATE') then
    raise exception 'Unexpected client write grants remain';
  end if;
  if not has_table_privilege('authenticated','public.subscriptions','SELECT')
    or not has_table_privilege('service_role','public.subscriptions','INSERT')
    or not has_table_privilege('service_role','public.subscriptions','UPDATE')
    or not has_table_privilege('service_role','public.subscriptions','DELETE') then
    raise exception 'Required subscription grants missing';
  end if;
end;
$$;
