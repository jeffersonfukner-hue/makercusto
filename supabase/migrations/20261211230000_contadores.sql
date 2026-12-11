-- Contadores (11/12/2026, aprovado pelo dono): acessos por tipo de conta e cálculos da calculadora grátis.
-- Só números por dia (nada de quem, nem de IP). O app conta 1 acesso por navegador por dia (sem conta e com conta à parte)
-- e 1 cálculo por combinação de valores. Público lê só os totais; o dono vê o detalhe no Resumo.
create table public.visitas_dia (
  dia date not null,
  area text not null check (area in ('visitante', 'gratis', 'comunidade', 'pro', 'dono')),
  visitas bigint not null default 0,
  primary key (dia, area)
);
create table public.calculos_dia (dia date primary key, calculos bigint not null default 0);
alter table public.visitas_dia enable row level security;
alter table public.calculos_dia enable row level security;
revoke all on public.visitas_dia from anon, authenticated;
revoke all on public.calculos_dia from anon, authenticated;

create function public.registrar_visita() returns void
language plpgsql security definer set search_path = '' as $$
declare a text;
begin
  if auth.uid() is null then a := 'visitante';
  elsif public.sou_dono() then a := 'dono';
  else a := public.plano_efetivo(auth.uid()); end if;
  insert into public.visitas_dia (dia, area, visitas) values ((now() at time zone 'America/Sao_Paulo')::date, a, 1)
  on conflict (dia, area) do update set visitas = public.visitas_dia.visitas + 1;
end $$;
revoke all on function public.registrar_visita() from public;
grant execute on function public.registrar_visita() to anon, authenticated;

create function public.registrar_calculo() returns void
language sql security definer set search_path = '' as $$
  insert into public.calculos_dia (dia, calculos) values ((now() at time zone 'America/Sao_Paulo')::date, 1)
  on conflict (dia) do update set calculos = public.calculos_dia.calculos + 1;
$$;
revoke all on function public.registrar_calculo() from public;
grant execute on function public.registrar_calculo() to anon, authenticated;

create function public.contador_publico() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'visitas', (select coalesce(sum(v.visitas), 0) from public.visitas_dia v where v.area <> 'dono'),
    'calculos', (select coalesce(sum(c.calculos), 0) from public.calculos_dia c));
$$;
revoke all on function public.contador_publico() from public;
grant execute on function public.contador_publico() to anon, authenticated;

-- Detalhe para o dono: acessos por tipo de conta e cálculos (hoje, 7 dias, 30 dias, total).
create function public.admin_acessos() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if not public.sou_dono() then raise exception 'Só o administrador.'; end if;
  return jsonb_build_object(
    'areas', (select coalesce(jsonb_agg(jsonb_build_object('area', x.area, 'hoje', x.hoje, 'd7', x.d7, 'd30', x.d30, 'total', x.total)), '[]') from (
      select v.area,
        sum(v.visitas) filter (where v.dia = hoje) as hoje,
        sum(v.visitas) filter (where v.dia > hoje - 7) as d7,
        sum(v.visitas) filter (where v.dia > hoje - 30) as d30,
        sum(v.visitas) as total
      from public.visitas_dia v group by v.area) x),
    'calculos', (select jsonb_build_object(
        'hoje', coalesce(sum(c.calculos) filter (where c.dia = hoje), 0), 'd7', coalesce(sum(c.calculos) filter (where c.dia > hoje - 7), 0),
        'd30', coalesce(sum(c.calculos) filter (where c.dia > hoje - 30), 0), 'total', coalesce(sum(c.calculos), 0))
      from public.calculos_dia c));
end $$;
revoke all on function public.admin_acessos() from public, anon;
grant execute on function public.admin_acessos() to authenticated;

-- Uso por área com período (7 ou 30 dias), para a escolha no Resumo.
create function public.admin_areas(p_dias int default 7) returns table (tela text, pessoas bigint, ativos bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.sou_dono() then raise exception 'Só o administrador.'; end if;
  return query
    select e.tela, count(distinct e.user_id),
      (select count(distinct e2.user_id) from public.eventos e2 where e2.criado_em > now() - make_interval(days => least(greatest(p_dias, 1), 90)))
    from public.eventos e
    where e.evento = 'tela' and e.tela is not null and e.criado_em > now() - make_interval(days => least(greatest(p_dias, 1), 90))
    group by e.tela order by 2 desc;
end $$;
revoke all on function public.admin_areas(int) from public, anon;
grant execute on function public.admin_areas(int) to authenticated;
