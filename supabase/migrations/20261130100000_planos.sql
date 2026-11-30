-- MakerCusto: planos (Grátis, Comunidade, Pro) e teste de 14 dias. Aprovado pelo dono em 29/11/2026 (docs/PLANO_COBRANCA.md).
-- A regra mora no banco: limites do Grátis e recursos por plano são conferidos nos gatilhos, não só na tela.
-- Só o servidor muda o plano (pagamento ou ajuste do dono); a pessoa só lê a própria assinatura.
-- Depende das tabelas de 20261127150000 a 20261129240000.

create table public.assinaturas (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plano text not null default 'gratis' check (plano in ('gratis', 'comunidade', 'pro')),
  teste_ate timestamptz, -- Pro de teste até esta data
  valido_ate timestamptz, -- plano pago válido até esta data (nulo = sem prazo)
  origem text not null default 'teste' check (char_length(origem) <= 40),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.assinaturas enable row level security;
revoke all on public.assinaturas from anon, authenticated;
grant select on public.assinaturas to authenticated;
create policy "ver a propria" on public.assinaturas for select to authenticated using (user_id = (select auth.uid()));

-- Plano em vigor (igual a planoEfetivo em src/domain/planos.ts). Sem linha: conta nova, ainda no teste.
create function public.plano_efetivo(u uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case
      when a.plano <> 'gratis' and (a.valido_ate is null or a.valido_ate > now()) then a.plano
      when a.teste_ate is not null and a.teste_ate > now() then 'pro'
      else 'gratis' end
    from public.assinaturas a where a.user_id = u), 'pro')
$$;
revoke all on function public.plano_efetivo(uuid) from public, anon, authenticated;

-- Garante a linha da pessoa (conta nova ganha 14 dias de Pro) e devolve o plano. Chamada pelo app ao entrar.
create function public.minha_assinatura() returns table (plano text, efetivo text, teste_ate timestamptz, valido_ate timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Entre na conta.'; end if;
  insert into public.assinaturas (user_id, teste_ate) values (auth.uid(), now() + interval '14 days') on conflict (user_id) do nothing;
  return query select a.plano, public.plano_efetivo(a.user_id), a.teste_ate, a.valido_ate from public.assinaturas a where a.user_id = auth.uid();
end $$;
revoke all on function public.minha_assinatura() from public, anon;
grant execute on function public.minha_assinatura() to authenticated;

-- Recurso que exige plano mínimo (Comunidade ou Pro): bloqueia criar registro novo abaixo dele.
create function public.exige_plano() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p text := public.plano_efetivo(new.user_id);
begin
  if (tg_argv[0] = 'pro' and p <> 'pro') or (tg_argv[0] = 'comunidade' and p = 'gratis') then
    raise exception 'Plano %: disponível a partir do plano %.', initcap(case p when 'gratis' then 'Grátis' else p end), case tg_argv[0] when 'pro' then 'Pro' else 'Comunidade' end
      using errcode = 'check_violation';
  end if;
  return new;
end $$;

-- Limite de registros no Grátis (rolos, impressoras).
create function public.limite_gratis() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if public.plano_efetivo(new.user_id) <> 'gratis' then return new; end if;
  execute format('select count(*) from %I.%I where user_id = $1', tg_table_schema, tg_table_name) into n using new.user_id;
  if n >= tg_argv[0]::integer then
    raise exception 'Plano Grátis: limite de % %. Para cadastrar mais, assine o Comunidade.', tg_argv[0], tg_argv[1] using errcode = 'check_violation';
  end if;
  return new;
end $$;

-- Limite de produtos no Grátis: conta nomes diferentes (versão nova de um nome que já existe sempre entra).
create function public.limite_gratis_produtos() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if public.plano_efetivo(new.user_id) <> 'gratis' then return new; end if;
  if exists (select 1 from public.produtos x where x.user_id = new.user_id and lower(trim(x.nome)) = lower(trim(new.nome))) then return new; end if;
  select count(distinct lower(trim(nome))) into n from public.produtos where user_id = new.user_id;
  if n >= 10 then
    raise exception 'Plano Grátis: limite de 10 produtos. Para guardar mais, assine o Comunidade.' using errcode = 'check_violation';
  end if;
  return new;
end $$;

revoke all on function public.exige_plano() from public, anon, authenticated;
revoke all on function public.limite_gratis() from public, anon, authenticated;
revoke all on function public.limite_gratis_produtos() from public, anon, authenticated;

create trigger produtos_plano before insert on public.produtos for each row execute function public.limite_gratis_produtos();
create trigger filamentos_plano before insert on public.filamentos for each row execute function public.limite_gratis('5', 'rolos');
create trigger impressoras_plano before insert on public.impressoras for each row execute function public.limite_gratis('1', 'impressora');
create trigger insumos_plano before insert on public.insumos for each row execute function public.exige_plano('comunidade');
create trigger produtos_prontos_plano before insert on public.produtos_prontos for each row execute function public.exige_plano('comunidade');
create trigger canais_plano before insert on public.canais for each row execute function public.exige_plano('comunidade');
create trigger producoes_plano before insert on public.producoes for each row execute function public.exige_plano('comunidade');
create trigger pedidos_plano before insert on public.pedidos for each row execute function public.exige_plano('pro');
create trigger clientes_plano before insert on public.clientes for each row execute function public.exige_plano('pro');
create trigger consignacoes_plano before insert on public.consignacoes for each row execute function public.exige_plano('pro');
