-- Contas e cartões (Financeiro, plano Pro), aprovado pelo dono em 02/12/2026. Regras em src/domain/contasFin.ts.
-- Cartão guarda só banco, bandeira e os 4 últimos números (nunca o número inteiro). Dono: '' = empresa, senão id do sócio.
create table public.contas_fin (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('conta', 'cartao')),
  nome text not null default '' check (char_length(nome) <= 40),
  banco text not null check (char_length(banco) between 1 and 40),
  dono text not null default '' check (char_length(dono) <= 60),
  bandeira text not null default '' check (char_length(bandeira) <= 30),
  final text not null default '' check (final = '' or final ~ '^\d{4}$'),
  fechamento smallint not null default 0 check (fechamento between 0 and 31),
  vencimento smallint not null default 0 check (vencimento between 0 and 31),
  saldo_inicial_centavos bigint not null default 0 check (abs(saldo_inicial_centavos) <= 1000000000),
  saldo_desde date,
  ativa boolean not null default true,
  criado_em timestamptz not null default now()
);
create index contas_fin_user_idx on public.contas_fin (user_id);
create trigger contas_fin_limite before insert on public.contas_fin for each row execute function public.limite_por_usuario('30');
create trigger contas_fin_plano before insert on public.contas_fin for each row execute function public.exige_plano('pro');
alter table public.contas_fin enable row level security;
revoke all on public.contas_fin from anon;
grant select, insert, update, delete on public.contas_fin to authenticated;
create policy "ver os proprios" on public.contas_fin for select to authenticated using (user_id = (select auth.uid()));
create policy "criar os proprios" on public.contas_fin for insert to authenticated with check (user_id = (select auth.uid()));
create policy "alterar os proprios" on public.contas_fin for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "excluir os proprios" on public.contas_fin for delete to authenticated using (user_id = (select auth.uid()));

alter table public.lancamentos
  add column if not exists conta_fin_id text not null default '' check (char_length(conta_fin_id) <= 60),
  add column if not exists pago_com_id text not null default '' check (char_length(pago_com_id) <= 60);
alter table public.pedidos add column if not exists conta_fin_id text not null default '' check (char_length(conta_fin_id) <= 60);
alter table public.compras add column if not exists conta_fin_id text not null default '' check (char_length(conta_fin_id) <= 60);
