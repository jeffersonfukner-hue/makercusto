-- MakerCusto: base da cobrança (sem provedor ligado ainda). Plano em docs/PLANO_COBRANCA.md, aprovado em 29/11/2026.
-- Situação e forma de pagamento na assinatura, tolerância de 5 dias depois do vencimento,
-- registro dos avisos do provedor (cada aviso vale uma vez) e a função que só o servidor chama.
-- Depende de 20261130100000_planos.sql.

alter table public.assinaturas
  add column situacao text not null default 'ativa' check (situacao in ('ativa', 'atrasada', 'cancelada')),
  add column forma text check (forma in ('cartao', 'pix_automatico', 'pix', 'boleto')),
  add column assinatura_externa text check (char_length(assinatura_externa) <= 100);

-- Avisos do provedor já aplicados. Ninguém do app lê nem escreve; só a função abaixo.
create table public.cobranca_eventos (
  id text primary key check (char_length(id) <= 200),
  acao text not null,
  user_id uuid references auth.users (id) on delete cascade,
  recebido_em timestamptz not null default now()
);
alter table public.cobranca_eventos enable row level security;
revoke all on public.cobranca_eventos from anon, authenticated;

-- Plano em vigor (igual a planoEfetivo em src/domain/planos.ts): pago vale até a validade mais 5 dias; cancelado, só até a validade.
create or replace function public.plano_efetivo(u uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case
      when a.plano <> 'gratis' and (a.valido_ate is null
        or a.valido_ate + case when a.situacao = 'cancelada' then interval '0' else interval '5 days' end > now()) then a.plano
      when a.teste_ate is not null and a.teste_ate > now() then 'pro'
      else 'gratis' end
    from public.assinaturas a where a.user_id = u), 'pro')
$$;
revoke all on function public.plano_efetivo(uuid) from public, anon, authenticated;

drop function public.minha_assinatura();
create function public.minha_assinatura()
returns table (plano text, efetivo text, teste_ate timestamptz, valido_ate timestamptz, situacao text, forma text)
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Entre na conta.'; end if;
  insert into public.assinaturas (user_id, teste_ate) values (auth.uid(), now() + interval '14 days') on conflict (user_id) do nothing;
  return query select a.plano, public.plano_efetivo(a.user_id), a.teste_ate, a.valido_ate, a.situacao, a.forma
    from public.assinaturas a where a.user_id = auth.uid();
end $$;
revoke all on function public.minha_assinatura() from public, anon;
grant execute on function public.minha_assinatura() to authenticated;

-- Aplica um aviso do provedor (chamada pela função asaas-webhook, com a chave de servidor).
-- Devolve 'repetido' se o aviso já foi aplicado. Conta do dono (origem 'dono') nunca é mexida.
create function public.aplicar_evento_cobranca(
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
  elsif p_acao = 'atrasado' then
    update public.assinaturas set situacao = 'atrasada', atualizado_em = now() where user_id = p_user and situacao <> 'cancelada';
  elsif p_acao = 'cancelado' then
    update public.assinaturas set situacao = 'cancelada', atualizado_em = now() where user_id = p_user;
  else -- estornado: o plano pago acaba agora
    update public.assinaturas set valido_ate = now(), situacao = 'cancelada', atualizado_em = now() where user_id = p_user;
  end if;
  return 'ok';
end $$;
revoke all on function public.aplicar_evento_cobranca(text, text, uuid, text, timestamptz, text, text) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.aplicar_evento_cobranca(text, text, uuid, text, timestamptz, text, text) to service_role;
  end if;
end $$;
