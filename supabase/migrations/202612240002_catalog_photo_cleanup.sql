begin;

create table if not exists public.catalog_photo_cleanup (
  object_key text primary key check (object_key ~ '^[a-z0-9-]{1,130}/[a-f0-9]{64}$'),
  queued_at timestamptz not null default now()
);

alter table public.catalog_photo_cleanup enable row level security;
revoke all on public.catalog_photo_cleanup from public, anon, authenticated;
grant select, insert, delete on public.catalog_photo_cleanup to service_role;

create or replace function public.catalog_queue_removed_photos()
returns trigger language plpgsql set search_path = ''
as $$
declare
  gallery jsonb := case when jsonb_typeof(old.product->'gallery') = 'array' then old.product->'gallery' else '[]'::jsonb end;
begin
  if tg_op = 'UPDATE' then
    if new.product is distinct from '{"removed":true}'::jsonb then
      return null;
    end if;
  end if;

  insert into public.catalog_photo_cleanup (object_key)
  select substr(source, length('/fotos-catalogo/') + 1)
  from (
    select old.product->>'image' as source
    union
    select photo->>'src' from jsonb_array_elements(gallery) as photo
    union
    select photo->>'thumbnailSrc' from jsonb_array_elements(gallery) as photo
  ) as candidates
  where source ~ '^/fotos-catalogo/[a-z0-9-]{1,130}/[a-f0-9]{64}$'
    and split_part(source, '/', 3) = old.slug
  on conflict do nothing;
  return null;
end;
$$;

revoke execute on function public.catalog_queue_removed_photos() from public, anon, authenticated;
grant execute on function public.catalog_queue_removed_photos() to service_role;

drop trigger if exists catalog_queue_removed_photos on public.catalog_overrides;
create trigger catalog_queue_removed_photos
after delete or update of product on public.catalog_overrides
for each row execute function public.catalog_queue_removed_photos();

create or replace function public.catalog_pending_photo_cleanup(retain_keys text[])
returns table (object_key text)
language sql stable set search_path = ''
as $$
  select pending.object_key
  from public.catalog_photo_cleanup as pending
  where not (pending.object_key = any(retain_keys)) and not exists (
    select 1 from public.catalog_overrides as listing
    where listing.product @> jsonb_build_object('image', '/fotos-catalogo/' || pending.object_key)
       or listing.product @> jsonb_build_object('gallery', jsonb_build_array(jsonb_build_object('src', '/fotos-catalogo/' || pending.object_key)))
       or listing.product @> jsonb_build_object('gallery', jsonb_build_array(jsonb_build_object('thumbnailSrc', '/fotos-catalogo/' || pending.object_key)))
  )
  order by pending.queued_at, pending.object_key
  limit 50;
$$;

revoke execute on function public.catalog_pending_photo_cleanup(text[]) from public, anon, authenticated;
grant execute on function public.catalog_pending_photo_cleanup(text[]) to service_role;

commit;
