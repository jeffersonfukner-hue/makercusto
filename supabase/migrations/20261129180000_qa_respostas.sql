-- MakerCusto: respostas do teste guiado (QA) feito dentro do app.
-- Cada pessoa só vê e altera o que é dela (RLS). A pergunta e a seção ficam junto da resposta,
-- para a leitura fazer sentido mesmo se o roteiro (docs/QA.md) mudar depois.
-- Depende de 20261127150000 (função limite_por_usuario).

create table public.qa_respostas (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_id text not null check (char_length(item_id) between 1 and 120),
  secao text not null default '' check (char_length(secao) <= 200),
  pergunta text not null default '' check (char_length(pergunta) <= 500),
  status text not null default '' check (status in ('', 'ok', 'falhou')),
  nota text not null default '' check (char_length(nota) <= 2000),
  atualizado_em timestamptz not null default now(),
  primary key (user_id, item_id)
);

create trigger qa_respostas_limite before insert on public.qa_respostas
  for each row execute function public.limite_por_usuario('500');

alter table public.qa_respostas enable row level security;
revoke all on public.qa_respostas from anon;
grant select, insert, update, delete on public.qa_respostas to authenticated;
create policy "ver os proprios" on public.qa_respostas for select to authenticated using (user_id = (select auth.uid()));
create policy "criar os proprios" on public.qa_respostas for insert to authenticated with check (user_id = (select auth.uid()));
create policy "alterar os proprios" on public.qa_respostas for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "excluir os proprios" on public.qa_respostas for delete to authenticated using (user_id = (select auth.uid()));
