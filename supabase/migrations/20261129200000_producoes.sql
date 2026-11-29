-- MakerCusto: histórico de produções registradas (Painel > Produção > "Registrei esta produção").
-- Cada registro guarda quanto saiu de cada rolo e o status que ele tinha antes, para poder desfazer em qualquer aparelho.
-- Mesmas regras das outras tabelas (RLS, limite por pessoa). Depende de 20261127150000 (função limite_por_usuario).

create table public.producoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  quando timestamptz not null default now(),
  nome text not null check (char_length(nome) between 1 and 120),
  qtd integer not null check (qtd between 1 and 1000000),
  descontos jsonb not null default '[]' check (jsonb_typeof(descontos) = 'array'),
  criado_em timestamptz not null default now()
);
create index producoes_user_quando on public.producoes (user_id, quando desc);

create trigger producoes_limite before insert on public.producoes
  for each row execute function public.limite_por_usuario('500');

alter table public.producoes enable row level security;
revoke all on public.producoes from anon;
grant select, insert, update, delete on public.producoes to authenticated;
create policy "ver os proprios" on public.producoes for select to authenticated using (user_id = (select auth.uid()));
create policy "criar os proprios" on public.producoes for insert to authenticated with check (user_id = (select auth.uid()));
create policy "alterar os proprios" on public.producoes for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "excluir os proprios" on public.producoes for delete to authenticated using (user_id = (select auth.uid()));
