-- Período de lançamento e limites por dia (13/12/2026, aprovado pelo dono; detalhes em docs/PLANO_COBRANCA.md).
-- 1) Até a data em config_sistema.periodo_lancamento (o dono muda na Área do dono > Configurações), toda conta usa o app como Pro.
--    Plano pago em dia continua valendo primeiro; depois do lançamento, volta a regra de sempre (teste de 7 dias, depois Grátis).
-- 2) Ações que rodam no aparelho (Personalizador, importar G-code) e a leitura de anúncio têm limite por dia nos planos abaixo do Pro.
--    O contador fica no banco e só muda pela função usar_recurso (quem chama não consegue escrever direto na tabela).

insert into public.config_sistema (chave, valor) values ('periodo_lancamento', '{"ate": "2027-01-31"}')
  on conflict (chave) do nothing;

-- Último dia do lançamento, no fuso de São Paulo (null: sem lançamento).
create or replace function public.lancamento_ate() returns date
language sql stable security definer set search_path = '' as $$
  select nullif(c.valor ->> 'ate', '')::date from public.config_sistema c where c.chave = 'periodo_lancamento'
$$;
revoke all on function public.lancamento_ate() from public, anon, authenticated;

create or replace function public.plano_efetivo(u uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    -- plano pago dentro da validade (5 dias de tolerância, nenhum se cancelado)
    when exists (select 1 from public.assinaturas a where a.user_id = u and a.plano <> 'gratis' and (a.valido_ate is null
      or a.valido_ate + case when a.situacao = 'cancelada' then interval '0' else interval '5 days' end > now()))
      then (select a.plano from public.assinaturas a where a.user_id = u)
    -- período de lançamento: tudo liberado
    when public.lancamento_ate() is not null and (now() at time zone 'America/Sao_Paulo')::date <= public.lancamento_ate() then 'pro'
    -- teste de 7 dias (conta sem linha ainda: está começando o teste, como antes)
    when not exists (select 1 from public.assinaturas a where a.user_id = u) then 'comunidade'
    when exists (select 1 from public.assinaturas a where a.user_id = u and a.teste_ate is not null and a.teste_ate > now()) then 'comunidade'
    else 'gratis' end
$$;
revoke all on function public.plano_efetivo(uuid) from public, anon, authenticated;

-- Limite por dia de cada recurso em cada plano (null: sem limite). Igual a LIMITE_DIARIO em src/domain/planos.ts.
create or replace function public.limite_diario(p text, r text) returns integer
language sql immutable set search_path = '' as $$
  select case p
    when 'gratis' then case r when 'personalizador' then 3 when 'gcode' then 3 when 'anuncio' then 5 end
    when 'comunidade' then case r when 'personalizador' then 10 when 'anuncio' then 20 end
    else null end
$$;

create table public.uso_diario (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  recurso text not null check (recurso in ('personalizador', 'gcode', 'anuncio')),
  dia date not null,
  qtd integer not null default 0 check (qtd >= 0),
  primary key (user_id, recurso, dia)
);
alter table public.uso_diario enable row level security;
revoke all on public.uso_diario from anon, authenticated;
grant select on public.uso_diario to authenticated;
create policy "ver o proprio" on public.uso_diario for select to authenticated using (user_id = (select auth.uid()));

-- Usa o recurso agora (qtd vezes). Passou do limite: não conta e avisa. Devolve o que já foi usado hoje e o limite.
create or replace function public.usar_recurso(p_recurso text, p_qtd integer default 1)
returns table (permitido boolean, usados integer, limite integer, plano text)
language plpgsql security definer set search_path = '' as $$
declare
  u uuid := auth.uid();
  pl text;
  lim integer;
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  atual integer;
begin
  if u is null then raise exception 'Entre na conta.'; end if;
  if p_recurso not in ('personalizador', 'gcode', 'anuncio') then raise exception 'Recurso desconhecido.'; end if;
  if p_qtd is null or p_qtd < 1 or p_qtd > 500 then raise exception 'Quantidade inválida.'; end if;
  pl := public.plano_efetivo(u);
  lim := public.limite_diario(pl, p_recurso);
  insert into public.uso_diario (user_id, recurso, dia, qtd) values (u, p_recurso, hoje, 0) on conflict do nothing;
  select d.qtd into atual from public.uso_diario d where d.user_id = u and d.recurso = p_recurso and d.dia = hoje for update;
  if lim is not null and atual + p_qtd > lim then
    return query select false, atual, lim, pl; return;
  end if;
  update public.uso_diario d set qtd = d.qtd + p_qtd where d.user_id = u and d.recurso = p_recurso and d.dia = hoje;
  return query select true, atual + p_qtd, lim, pl;
end $$;
revoke all on function public.usar_recurso(text, integer) from public, anon;
grant execute on function public.usar_recurso(text, integer) to authenticated;

-- O que já foi usado hoje (para mostrar "2 de 3 hoje" antes de usar).
create or replace function public.meu_uso_hoje()
returns table (recurso text, usados integer, limite integer, plano text)
language sql stable security definer set search_path = '' as $$
  select r.recurso, coalesce((select d.qtd from public.uso_diario d where d.user_id = auth.uid() and d.recurso = r.recurso
      and d.dia = (now() at time zone 'America/Sao_Paulo')::date), 0),
    public.limite_diario(public.plano_efetivo(auth.uid()), r.recurso), public.plano_efetivo(auth.uid())
  from (values ('personalizador'), ('gcode'), ('anuncio')) as r(recurso)
  where auth.uid() is not null
$$;
revoke all on function public.meu_uso_hoje() from public, anon;
grant execute on function public.meu_uso_hoje() to authenticated;
