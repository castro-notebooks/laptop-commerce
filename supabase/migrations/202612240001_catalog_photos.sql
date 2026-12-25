begin;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values (
  'catalog-photos', 'catalog-photos', true, 1000000,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create or replace function public.catalog_migrate_photos(
  target_slug text, expected_product jsonb, replacement_product jsonb
) returns boolean
language plpgsql
set search_path = ''
as $$
begin
  update public.catalog_overrides
  set product = replacement_product
  where slug = target_slug and product = expected_product;
  return found;
end;
$$;

revoke execute on function public.catalog_migrate_photos(text, jsonb, jsonb)
  from public, anon, authenticated;
grant execute on function public.catalog_migrate_photos(text, jsonb, jsonb) to service_role;

commit;
