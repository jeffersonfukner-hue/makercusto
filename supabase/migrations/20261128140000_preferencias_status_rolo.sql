-- MakerCusto: preferências da conta (tema visual) e status do rolo de filamento.
-- Mesmas regras das outras tabelas: cada pessoa só vê e altera o que é dela (RLS).
-- Depende de 20261127150000 (tabela filamentos).

-- Uma linha por pessoa. O tema acompanha a conta em qualquer aparelho.
create table public.preferencias (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  tema text not null default 'corporativo' check (tema in ('normal', 'neon', 'corporativo')),
  atualizado_em timestamptz not null default now()
);

alter table public.preferencias enable row level security;
revoke all on public.preferencias from anon;
grant select, insert, update, delete on public.preferencias to authenticated;
create policy "ver os proprios" on public.preferencias for select to authenticated using (user_id = (select auth.uid()));
create policy "criar os proprios" on public.preferencias for insert to authenticated with check (user_id = (select auth.uid()));
create policy "alterar os proprios" on public.preferencias for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "excluir os proprios" on public.preferencias for delete to authenticated using (user_id = (select auth.uid()));

-- Status do rolo: novo (ainda fechado), em uso, reserva (guardado para depois) ou acabou.
alter table public.filamentos
  add column status text not null default 'novo' check (status in ('novo', 'em_uso', 'reserva', 'acabou'));
