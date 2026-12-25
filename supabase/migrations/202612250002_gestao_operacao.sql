begin;

create index if not exists gestao_registros_pagina_ordem on castro.registros (alterado, id);
create or replace function public.gestao_cabecalho() returns jsonb
language sql stable security definer set search_path = '' as $$
 select jsonb_build_object(
   'version', coalesce((select max(versao) from castro.historico), 0),
   'history', coalesce((select jsonb_agg(evento order by versao desc)
     from (select evento, versao from castro.historico order by versao desc limit 100) h), '[]'::jsonb)
 );
$$;

create or replace function public.gestao_registros_pagina(esperada bigint, depois uuid default null) returns jsonb
language sql stable security definer set search_path = '' as $$
 select case when esperada = coalesce((select max(versao) from castro.historico), 0) then
   coalesce((select jsonb_agg(dados order by alterado, id) from (
     select id, alterado, dados from castro.registros
     where depois is null or (alterado, id) > (select r.alterado, r.id from castro.registros r where r.id = depois)
     order by alterado, id limit 200
   ) pagina), '[]'::jsonb)
 end;
$$;

create or replace function public.gestao_consumo() returns jsonb
language sql stable security definer set search_path = '' as $$
 select jsonb_build_object(
   'databaseBytes', pg_database_size(current_database()),
   'storage', coalesce((select jsonb_object_agg(bucket_id, bytes) from (
     select bucket_id, coalesce(sum((metadata->>'size')::bigint), 0) bytes
     from storage.objects group by bucket_id
   ) buckets), '{}'::jsonb)
 );
$$;

create table if not exists public.gestao_push (
  endpoint text primary key,
  owner_id uuid not null,
  subscription jsonb not null,
  last_sent date
);
alter table public.gestao_push enable row level security;
revoke all on public.gestao_push from public, anon, authenticated;
grant select, insert, update, delete on public.gestao_push to service_role;

revoke execute on function public.gestao_cabecalho(), public.gestao_registros_pagina(bigint,uuid), public.gestao_consumo() from public, anon, authenticated;
grant execute on function public.gestao_cabecalho(), public.gestao_registros_pagina(bigint,uuid), public.gestao_consumo() to service_role;

commit;
