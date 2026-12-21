-- MakerCusto: Laboratório (decisão do dono, 21/12/2026). Versão nova das telas, visível só para o dono e para quem ele liberar.
-- Só abre a tela. Não dá acesso a dados novos nem à Área administrativa (que continua em sou_dono()).
-- Quem entra: linha em lab_acesso, gravada só pelo servidor (nenhum e-mail ou id fica neste arquivo, o repositório pode ser lido por outros).
-- Depende de sou_dono() (20261130140000_qa_dono.sql).
create table public.lab_acesso (
  user_id uuid primary key references auth.users (id) on delete cascade,
  criado_em timestamptz not null default now()
);
alter table public.lab_acesso enable row level security;
revoke all on public.lab_acesso from anon, authenticated;

create function public.acesso_lab() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.sou_dono() or exists (select 1 from public.lab_acesso l where l.user_id = (select auth.uid()))
$$;
revoke all on function public.acesso_lab() from public, anon;
grant execute on function public.acesso_lab() to authenticated;
