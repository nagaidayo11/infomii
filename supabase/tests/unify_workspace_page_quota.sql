-- Run on a staging/test database after 20261228000000_unify_workspace_page_quota.sql.
-- All fixture writes are rolled back; never run against customer data.
begin;
do $$
declare
  h uuid;
  other_h uuid;
  prefix text := 'mixed-quota-test-' || gen_random_uuid()::text;
begin
  insert into public.hotels (name) values ('Mixed quota test') returning id into h;
  insert into public.hotels (name) values ('Other quota test') returning id into other_h;
  perform private.ensure_hotel_subscription(h);
  perform private.ensure_hotel_subscription(other_h);

  insert into public.informations (hotel_id, title, slug, status)
  values (h, 'Legacy', prefix || '-legacy', 'draft');
  if public.count_workspace_pages(h) <> 1 or public.count_workspace_pages(other_h) <> 0 then
    raise exception 'Legacy-only or workspace isolation count failed';
  end if;
  begin
    insert into public.pages (hotel_id, title, slug) values (h, 'Second', prefix || '-blocked');
    raise exception 'Expected quota rejection';
  exception when raise_exception then
    if sqlerrm <> 'PAGE_LIMIT_REACHED' then raise; end if;
  end;
  begin
    insert into public.informations (hotel_id, title, slug) values (h, 'Second legacy', prefix || '-blocked-legacy');
    raise exception 'Expected quota rejection';
  exception when raise_exception then
    if sqlerrm <> 'PAGE_LIMIT_REACHED' then raise; end if;
  end;

  -- Promote the same logical legacy page to modern storage even at the ceiling.
  insert into public.pages (hotel_id, title, slug) values (h, 'Legacy', prefix || '-legacy');
  if public.count_workspace_pages(h) <> 1 then raise exception 'Mirror counted twice'; end if;
  update public.informations set status = 'published' where hotel_id = h and slug = prefix || '-legacy';
  update public.informations set status = 'draft', unpublish_at = null where hotel_id = h and slug = prefix || '-legacy';
  delete from public.pages where hotel_id = h and slug = prefix || '-legacy';
  if public.count_workspace_pages(h) <> 0 then raise exception 'Deleted draft mirror still counts'; end if;

  -- Mixed data with both legacy and modern pages, including a mirror.
  update public.subscriptions set plan = 'business', max_published_pages = 999 where hotel_id = h;
  insert into public.informations (hotel_id, title, slug, status)
  values (h, 'Legacy published', prefix || '-old', 'published');
  for n in 1..4 loop
    insert into public.pages (hotel_id, title, slug) values (h, 'Modern', prefix || '-new-' || n);
  end loop;
  update public.subscriptions set plan = 'pro', max_published_pages = 5 where hotel_id = h;
  insert into public.informations (hotel_id, title, slug, status)
  values (h, 'Mirror', prefix || '-new-1', 'published');
  if public.count_workspace_pages(h) <> 5 then raise exception 'Mixed count failed'; end if;
  begin
    insert into public.pages (hotel_id, title, slug) values (h, 'Sixth', prefix || '-sixth');
    raise exception 'Expected quota rejection';
  exception when raise_exception then
    if sqlerrm <> 'PAGE_LIMIT_REACHED' then raise; end if;
  end;
  update public.pages set title = 'Edited' where hotel_id = h;
  update public.subscriptions set plan = 'free', max_published_pages = 1 where hotel_id = h;
  if public.count_workspace_pages(h) <> 5 then raise exception 'Existing pages lost on downgrade'; end if;
  update public.informations set status = 'draft', unpublish_at = now() where hotel_id = h and slug = prefix || '-new-1';
  update public.informations set status = 'published', unpublish_at = null where hotel_id = h and slug = prefix || '-new-1';
  if public.count_workspace_pages(h) <> 5 then raise exception 'Existing mirror could not republish'; end if;
end;
$$;
rollback;
