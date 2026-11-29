-- MakerCusto: canais de venda (venda direta, marketplace, loja física), canal e taxas no pedido, e imposto na conta.
-- Plano em docs/PLANO_CANAIS.md. Mesmas regras: RLS e limite por pessoa.
-- Depende de 20261127150000 (limite_por_usuario), 20261128140000 (preferencias) e 20261129210000 (pedidos).

create table public.canais (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 40),
  tipo text not null check (tipo in ('direta', 'marketplace', 'loja')),
  regra jsonb not null check (jsonb_typeof(regra) = 'object' and coalesce(jsonb_typeof(regra -> 'faixas'), '') = 'array'),
  conferido_em date not null default current_date,
  obs text not null default '' check (char_length(obs) <= 400),
  criado_em timestamptz not null default now()
);
create index canais_user_idx on public.canais (user_id, nome);
create trigger canais_limite before insert on public.canais for each row execute function public.limite_por_usuario('30');

alter table public.canais enable row level security;
revoke all on public.canais from anon;
grant select, insert, update, delete on public.canais to authenticated;
create policy "ver os proprios" on public.canais for select to authenticated using (user_id = (select auth.uid()));
create policy "criar os proprios" on public.canais for insert to authenticated with check (user_id = (select auth.uid()));
create policy "alterar os proprios" on public.canais for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "excluir os proprios" on public.canais for delete to authenticated using (user_id = (select auth.uid()));

-- Pedido: canal (o nome fica gravado, mesmo se o canal for apagado), origem e taxas da época.
alter table public.pedidos
  add column canal_id text not null default '' check (char_length(canal_id) <= 60),
  add column canal_nome text not null default '' check (char_length(canal_nome) <= 40),
  add column origem text not null default '' check (char_length(origem) <= 40),
  add column taxa_centavos integer not null default 0 check (taxa_centavos between 0 and 100000000),
  add column imposto_centavos integer not null default 0 check (imposto_centavos between 0 and 100000000);

-- Imposto da conta: MEI (fixo por mês, nada por venda) ou Simples (percentual sobre a venda).
alter table public.preferencias add column imposto jsonb check (imposto is null or jsonb_typeof(imposto) = 'object');
