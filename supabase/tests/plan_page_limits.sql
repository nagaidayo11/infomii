-- Run ONLY in a staging/test database after applying 20261225000000_plan_page_limits.sql.
-- All test fixtures are rolled back.
begin;
do $$
declare
  h uuid;
  base_slug text := 'quota-test-' || gen_random_uuid()::text;
  rejected boolean := false;
begin
  insert into public.hotels (name) values ('Quota regression test') returning id into h;
  perform private.ensure_hotel_subscription(h);
  insert into public.pages (hotel_id, title, slug) values (h, 'First', base_slug || '-1');
  begin
    insert into public.pages (hotel_id, title, slug) values (h, 'Second', base_slug || '-2');
  exception when raise_exception then
    if sqlerrm <> 'PAGE_LIMIT_REACHED' then raise; end if;
    rejected := true;
  end;
  if not rejected then raise exception 'Free accepted second page'; end if;

  update public.subscriptions set plan = 'business', max_published_pages = 999 where hotel_id = h;
  for i in 2..6 loop
    insert into public.pages (hotel_id, title, slug) values (h, 'Page ' || i, base_slug || '-' || i);
  end loop;
  update public.subscriptions set plan = 'pro', max_published_pages = 5 where hotel_id = h;
  if (select count(*) from public.pages where hotel_id = h) <> 6 then raise exception 'Existing pages were lost'; end if;
  update public.pages set title = 'Edited' where hotel_id = h and slug = base_slug || '-6';
  insert into public.informations (hotel_id, title, slug, status)
  values (h, 'Existing page', base_slug || '-6', 'draft');
  update public.informations set status = 'published' where slug = base_slug || '-6';

  rejected := false;
  begin
    insert into public.pages (hotel_id, title, slug) values (h, 'Seventh', base_slug || '-7');
  exception when raise_exception then
    if sqlerrm <> 'PAGE_LIMIT_REACHED' then raise; end if;
    rejected := true;
  end;
  if not rejected then raise exception 'Pro accepted additional page while over limit'; end if;

  delete from public.pages where hotel_id = h and slug in (base_slug || '-4', base_slug || '-5');
  insert into public.pages (hotel_id, title, slug) values (h, 'Replacement', base_slug || '-7');
  if (select count(*) from public.pages where hotel_id = h) <> 5 then raise exception 'Pro did not recover creation slot'; end if;
end;
$$;
rollback;
