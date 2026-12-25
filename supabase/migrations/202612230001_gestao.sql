begin;
create schema if not exists castro;
revoke all on schema castro from public, anon, authenticated;
create table if not exists castro.registros (
 id uuid primary key, tipo text not null, dados jsonb not null, alterado timestamptz not null default now(),
 check (dados->>'id'=id::text and dados->>'type'=tipo)
);
create index if not exists gestao_tipo_data on castro.registros(tipo,(dados->>'date'));
create index if not exists gestao_origem on castro.registros((dados->>'origin'));
create unique index if not exists gestao_usuario on castro.registros((dados->>'uid')) where tipo='Usuário';
create table if not exists castro.historico (
 versao bigint primary key, pedido uuid not null unique, autor uuid not null,
 instante timestamptz not null default now(), evento jsonb not null
);
create index if not exists gestao_autor on castro.historico(autor,instante);
alter table castro.registros enable row level security;
alter table castro.historico enable row level security;
revoke all on all tables in schema castro from public,anon,authenticated;
create or replace function public.gestao_ler() returns jsonb
language sql stable security definer set search_path = '' as $$
 select jsonb_build_object(
 'version',coalesce((select max(versao) from castro.historico),0),
 'rows',coalesce((select jsonb_agg(dados order by alterado,id) from castro.registros),'[]'::jsonb),
 'history',coalesce((select jsonb_agg(evento order by versao desc) from (select evento,versao from castro.historico order by versao desc limit 100) h),'[]'::jsonb));
$$;
create or replace function public.gestao_saldos() returns jsonb
language sql stable security definer set search_path = '' as $$
 select coalesce(jsonb_object_agg(sku,disponivel),'{}'::jsonb) from (
 select dados->>'sku' sku, bool_or(dados->>'status'='Disponível' and (dados->>'qty')::integer>0) disponivel
 from castro.registros where tipo='Estoque' and coalesce(dados->>'sku','')<>'' group by 1
 ) s;
$$;
create or replace function public.gestao_salvar(esperada bigint,evento jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
 atual bigint;
 item jsonb;
begin
 perform pg_advisory_xact_lock(23012026);
 if exists(select from castro.historico where pedido=(gestao_salvar.evento->>'id')::uuid and autor=(gestao_salvar.evento->>'actor')::uuid) then return 'ok'; end if;
 select coalesce(max(versao),0) into atual from castro.historico;
 if atual<>esperada then return 'conflito'; end if;
 if coalesce(jsonb_array_length(evento->'changes'),0)=0 then raise exception 'Operação vazia'; end if;
 for item in select value->'after' from jsonb_array_elements(evento->'changes') loop
   insert into castro.registros(id,tipo,dados) values ((item->>'id')::uuid,item->>'type',item)
   on conflict(id) do update set dados=excluded.dados,alterado=now();
 end loop;
 insert into castro.historico(versao,pedido,autor,evento) values(atual+1,(evento->>'id')::uuid,(evento->>'actor')::uuid,evento);
 return 'ok';
end;
$$;
revoke execute on function public.gestao_ler(), public.gestao_saldos(), public.gestao_salvar(bigint,jsonb) from public,anon,authenticated;
grant execute on function public.gestao_ler(), public.gestao_saldos(), public.gestao_salvar(bigint,jsonb) to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('gestao','gestao',false,900000,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do nothing;
commit;
