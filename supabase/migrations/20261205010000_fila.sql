-- Fila de produção por impressora (docs/PLANO_PRODUTO.md, fase 5). Plano Pro, como Pedidos.
-- Cada linha é uma ou mais impressões de uma parte, numa impressora, num dia. Cores e descontos em JSON (formato conferido no app).
create table public.fila (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  impressora_id text not null check (char_length(impressora_id) between 1 and 60),
  impressora text not null check (char_length(impressora) between 1 and 60),
  dia date not null,
  produto text not null check (char_length(produto) between 1 and 120),
  parte text not null check (char_length(parte) between 1 and 60),
  impressoes int not null check (impressoes between 1 and 999),
  pecas_por_impressao int not null default 1 check (pecas_por_impressao between 1 and 999),
  horas numeric not null default 0 check (horas >= 0 and horas <= 500),
  cores jsonb not null default '[]' check (jsonb_typeof(cores) = 'array' and jsonb_array_length(cores) <= 16),
  pedido int not null default 0 check (pedido >= 0),
  status text not null default 'fila' check (status in ('fila', 'imprimindo', 'feito')),
  descontos jsonb not null default '[]' check (jsonb_typeof(descontos) = 'array' and jsonb_array_length(descontos) <= 32),
  criado_em timestamptz not null default now()
);
create index fila_user_idx on public.fila (user_id, dia);
create trigger fila_limite before insert on public.fila for each row execute function public.limite_por_usuario('500');
create trigger fila_plano before insert on public.fila for each row execute function public.exige_plano('pro');
alter table public.fila enable row level security;
revoke all on public.fila from anon;
grant select, insert, update, delete on public.fila to authenticated;
create policy "ver os proprios" on public.fila for select to authenticated using (user_id = (select auth.uid()));
create policy "criar os proprios" on public.fila for insert to authenticated with check (user_id = (select auth.uid()));
create policy "alterar os proprios" on public.fila for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "excluir os proprios" on public.fila for delete to authenticated using (user_id = (select auth.uid()));
