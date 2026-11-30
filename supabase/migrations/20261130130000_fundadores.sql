-- MakerCusto: Fundadores do Pro (decisão do dono, 30/11/2026).
-- Os primeiros 100 assinantes do Pro pagam o preço de fundador (R$ 19,90/mês ou R$ 199,00/ano) para sempre,
-- enquanto mantiverem a assinatura, e ganham o selo "Fundador". Quem cancela perde a vaga.
-- Lista de espera: quem está nela tem a vez quando abre vaga (por ordem de entrada).
-- Vaga que abre por cancelamento volta para a lista só até `reabrir_ate` (1º ano depois do lançamento; nulo = sempre).
-- Campanhas (Black Friday, oferta relâmpago): o dono aumenta `vagas` na configuração.
-- Depende de 20261130120000_teste_comunidade.sql.

create table public.fundadores_config (
  id integer primary key default 1 check (id = 1),
  vagas integer not null default 100 check (vagas >= 0),
  reabrir_ate timestamptz, -- até quando vaga de quem cancela volta para a lista (definir no lançamento: + 1 ano)
  preco_mensal_centavos integer not null default 1990,
  preco_anual_centavos integer not null default 19900
);
insert into public.fundadores_config default values;
alter table public.fundadores_config enable row level security;
revoke all on public.fundadores_config from anon, authenticated;

-- Quem é ou foi fundador. Só o servidor escreve (aviso de pagamento).
create table public.fundadores (
  user_id uuid primary key references auth.users (id) on delete cascade,
  desde timestamptz not null default now(),
  saiu_em timestamptz -- nulo = fundador ativo
);
alter table public.fundadores enable row level security;
revoke all on public.fundadores from anon, authenticated;

-- Lista de espera: a pessoa entra e sai sozinha; não vê a lista dos outros.
create table public.fundadores_espera (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  entrou_em timestamptz not null default now(),
  ordem bigint generated always as identity unique -- ordem de chegada (desempate exato)
);
alter table public.fundadores_espera enable row level security;
revoke all on public.fundadores_espera from anon, authenticated;
grant select, insert, delete on public.fundadores_espera to authenticated;
create policy "ver a propria" on public.fundadores_espera for select to authenticated using (user_id = (select auth.uid()));
create policy "entrar" on public.fundadores_espera for insert to authenticated with check (user_id = (select auth.uid()));
create policy "sair" on public.fundadores_espera for delete to authenticated using (user_id = (select auth.uid()));

-- Vagas ocupadas: fundadores ativos + quem saiu depois de `reabrir_ate` (essa vaga não reabre).
create function public.fundadores_ocupadas() returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.fundadores f, public.fundadores_config c
  where f.saiu_em is null or (c.reabrir_ate is not null and f.saiu_em > c.reabrir_ate)
$$;
revoke all on function public.fundadores_ocupadas() from public, anon, authenticated;

-- A pessoa pode virar fundadora agora? A lista tem a vez: quem está nela pega vaga pela ordem;
-- quem não está só pega se sobrar vaga depois de todos da lista.
create function public.pode_ser_fundador(u uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare livres integer; pos integer; fila integer;
begin
  if exists (select 1 from public.fundadores where user_id = u and saiu_em is null) then return false; end if;
  if exists (select 1 from public.fundadores where user_id = u) then return false; end if; -- quem cancelou perdeu a vaga
  select c.vagas - public.fundadores_ocupadas() into livres from public.fundadores_config c;
  if livres <= 0 then return false; end if;
  select count(*) into fila from public.fundadores_espera;
  select count(*) + 1 into pos from public.fundadores_espera e
    where e.ordem < (select ordem from public.fundadores_espera where user_id = u);
  if exists (select 1 from public.fundadores_espera where user_id = u) then return pos <= livres; end if;
  return fila < livres;
end $$;
revoke all on function public.pode_ser_fundador(uuid) from public, anon, authenticated;

-- O que o app mostra: vagas, se a pessoa é fundadora, se está na lista e em que posição, e se a vaga dela está liberada.
create function public.minha_vaga_fundador()
returns table (vagas integer, ocupadas integer, fundador boolean, na_lista boolean, posicao integer, pode boolean, preco_mensal integer, preco_anual integer)
language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'Entre na conta.'; end if;
  return query select c.vagas, public.fundadores_ocupadas(),
    exists (select 1 from public.fundadores f where f.user_id = u and f.saiu_em is null),
    exists (select 1 from public.fundadores_espera e where e.user_id = u),
    (select count(*)::integer + 1 from public.fundadores_espera e
      where e.ordem < (select x.ordem from public.fundadores_espera x where x.user_id = u)),
    public.pode_ser_fundador(u), c.preco_mensal_centavos, c.preco_anual_centavos
  from public.fundadores_config c;
end $$;
revoke all on function public.minha_vaga_fundador() from public, anon;
grant execute on function public.minha_vaga_fundador() to authenticated;

-- Aviso de pagamento: Pro pago por quem pode ser fundador vira fundador (sai da lista);
-- cancelado ou estornado: fundador perde a vaga.
create or replace function public.aplicar_evento_cobranca(
  p_evento text, p_acao text, p_user uuid, p_plano text, p_valido_ate timestamptz, p_forma text, p_externo text
) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if p_acao not in ('pago', 'atrasado', 'cancelado', 'estornado') then raise exception 'Ação desconhecida: %', p_acao; end if;
  insert into public.cobranca_eventos (id, acao, user_id) values (p_evento, p_acao, p_user) on conflict (id) do nothing;
  if not found then return 'repetido'; end if;
  if exists (select 1 from public.assinaturas where user_id = p_user and origem = 'dono') then return 'dono'; end if;
  if p_acao = 'pago' then
    if p_plano not in ('comunidade', 'pro') then raise exception 'Plano inválido: %', p_plano; end if;
    insert into public.assinaturas (user_id, plano, valido_ate, situacao, forma, assinatura_externa, origem)
      values (p_user, p_plano, p_valido_ate, 'ativa', p_forma, p_externo, 'asaas')
    on conflict (user_id) do update set plano = excluded.plano,
      valido_ate = greatest(coalesce(public.assinaturas.valido_ate, excluded.valido_ate), excluded.valido_ate),
      situacao = 'ativa', forma = coalesce(excluded.forma, public.assinaturas.forma),
      assinatura_externa = coalesce(excluded.assinatura_externa, public.assinaturas.assinatura_externa),
      origem = 'asaas', atualizado_em = now();
    if p_plano = 'pro' and public.pode_ser_fundador(p_user) then
      insert into public.fundadores (user_id) values (p_user);
      delete from public.fundadores_espera where user_id = p_user;
    end if;
  elsif p_acao = 'atrasado' then
    update public.assinaturas set situacao = 'atrasada', atualizado_em = now() where user_id = p_user and situacao <> 'cancelada';
  elsif p_acao = 'cancelado' then
    update public.assinaturas set situacao = 'cancelada', atualizado_em = now() where user_id = p_user;
    update public.fundadores set saiu_em = now() where user_id = p_user and saiu_em is null;
  else
    update public.assinaturas set valido_ate = now(), situacao = 'cancelada', atualizado_em = now() where user_id = p_user;
    update public.fundadores set saiu_em = now() where user_id = p_user and saiu_em is null;
  end if;
  return 'ok';
end $$;
revoke all on function public.aplicar_evento_cobranca(text, text, uuid, text, timestamptz, text, text) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.aplicar_evento_cobranca(text, text, uuid, text, timestamptz, text, text) to service_role;
  end if;
end $$;
