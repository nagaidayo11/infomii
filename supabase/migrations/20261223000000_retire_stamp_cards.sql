-- Retire the loyalty API without deleting historical customer records.
drop function if exists public.stamp_redeem_atomic(uuid, integer, uuid);

do $$
declare
  legacy_table text;
begin
  foreach legacy_table in array array['stamp_programs','stamp_cards','stamp_events','stamp_redemptions']
  loop
    if to_regclass('public.' || legacy_table) is not null then
      execute format('revoke all privileges on table public.%I from public, anon, authenticated, service_role', legacy_table);
    end if;
  end loop;
end $$;

-- NOT VALID exempts existing rows while enforcing the rule for new writes.
alter table public.pages drop constraint if exists pages_kind_check;
alter table public.pages add constraint pages_kind_check check (kind = 'guide') not valid;
