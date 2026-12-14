create table if not exists public.catalog_overrides (
  slug text primary key,
  product jsonb
);

-- Existing null rows represent hidden products from the original catalog.
alter table public.catalog_overrides add column if not exists hidden boolean;
update public.catalog_overrides set hidden = (product is null) where hidden is null;
alter table public.catalog_overrides alter column hidden set default false;
alter table public.catalog_overrides alter column hidden set not null;

alter table public.catalog_overrides enable row level security;

revoke all on table public.catalog_overrides from public, anon, authenticated;
grant select, insert, update, delete on table public.catalog_overrides to service_role;

