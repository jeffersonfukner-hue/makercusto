-- Tipos de filamento cadastrados pela pessoa (além da lista pronta do app: PLA, PETG, ABS...). Mesmas regras de "cores".
create table public.materiais (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 20),
  criado_em timestamptz not null default now()
);
create unique index materiais_nome_uni on public.materiais (user_id, lower(nome));
create trigger materiais_limite before insert on public.materiais for each row execute function public.limite_por_usuario('50');
alter table public.materiais enable row level security;
revoke all on public.materiais from anon;
grant select, insert, update, delete on public.materiais to authenticated;
create policy "ver os proprios" on public.materiais for select to authenticated using (user_id = (select auth.uid()));
create policy "criar os proprios" on public.materiais for insert to authenticated with check (user_id = (select auth.uid()));
create policy "alterar os proprios" on public.materiais for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "excluir os proprios" on public.materiais for delete to authenticated using (user_id = (select auth.uid()));
