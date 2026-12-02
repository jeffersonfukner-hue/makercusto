-- Nova compra (Financeiro, plano Pro), pedido do dono em 02/12/2026. Regras em src/domain/compras.ts.
-- A compra guarda loja, forma de pagamento, parcelas, quem pagou e os itens (JSON). Ela gera rolos (filamentos.compra_id),
-- entradas no estoque e lançamentos (lancamentos.compra_id); parcelas de cartão e boleto ficam "a pagar" até o "Paguei".
create table public.compras (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ref text not null check (char_length(ref) between 1 and 60),
  data date not null,
  loja text not null check (char_length(loja) between 1 and 60),
  forma text not null check (forma in ('pix', 'debito', 'dinheiro', 'credito', 'boleto')),
  parcelas smallint not null default 1 check (parcelas between 1 and 24),
  primeiro_venc text not null default '' check (primeiro_venc = '' or primeiro_venc ~ '^\d{4}-\d{2}-\d{2}$'),
  socio_id text not null default '' check (char_length(socio_id) <= 60),
  devolver boolean not null default false,
  frete_centavos integer not null default 0 check (frete_centavos between 0 and 10000000),
  itens jsonb not null default '[]'::jsonb check (jsonb_typeof(itens) = 'array' and jsonb_array_length(itens) <= 30),
  obs text not null default '' check (char_length(obs) <= 200),
  criado_em timestamptz not null default now()
);
create index compras_user_idx on public.compras (user_id, data desc);
create trigger compras_limite before insert on public.compras for each row execute function public.limite_por_usuario('2000');
create trigger compras_plano before insert on public.compras for each row execute function public.exige_plano('pro');
alter table public.compras enable row level security;
revoke all on public.compras from anon;
grant select, insert, update, delete on public.compras to authenticated;
create policy "ver os proprios" on public.compras for select to authenticated using (user_id = (select auth.uid()));
create policy "criar os proprios" on public.compras for insert to authenticated with check (user_id = (select auth.uid()));
create policy "alterar os proprios" on public.compras for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "excluir os proprios" on public.compras for delete to authenticated using (user_id = (select auth.uid()));

alter table public.lancamentos
  add column if not exists a_pagar boolean not null default false,
  add column if not exists compra_id text not null default '' check (char_length(compra_id) <= 60);
alter table public.filamentos add column if not exists compra_id text not null default '' check (char_length(compra_id) <= 60);
