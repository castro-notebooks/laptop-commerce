begin;

create or replace function public.gestao_auditoria_anterior(antes bigint)
returns table (versao bigint, evento jsonb)
language sql stable security definer set search_path = '' as $$
  select h.versao, h.evento
  from castro.historico h
  where h.versao < antes
  order by h.versao desc
  limit 50;
$$;

revoke execute on function public.gestao_auditoria_anterior(bigint) from public, anon, authenticated;
grant execute on function public.gestao_auditoria_anterior(bigint) to service_role;

commit;
