-- Sócios no Financeiro (plano Pro), pedido do dono em 01/12/2026. Regras em src/domain/socios.ts e src/domain/financeiro.ts.
-- Lançamento ganha: quem pagou/de quem é (socio_id), se volta para o sócio (devolver) e até quando (vence).
-- Novos tipos: aporte (o sócio põe dinheiro, material ou equipamento) e devolucao (a empresa devolve ao sócio).
-- Mesmas regras: RLS, limite por pessoa e plano conferido no banco.

create table public.socios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 40),
  participacao smallint not null default 0 check (participacao between 0 and 100),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
create index socios_user_idx on public.socios (user_id);
create trigger socios_limite before insert on public.socios for each row execute function public.limite_por_usuario('10');
create trigger socios_plano before insert on public.socios for each row execute function public.exige_plano('pro');
alter table public.socios enable row level security;
revoke all on public.socios from anon;
grant select, insert, update, delete on public.socios to authenticated;
create policy "ver os proprios" on public.socios for select to authenticated using (user_id = (select auth.uid()));
create policy "criar os proprios" on public.socios for insert to authenticated with check (user_id = (select auth.uid()));
create policy "alterar os proprios" on public.socios for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "excluir os proprios" on public.socios for delete to authenticated using (user_id = (select auth.uid()));

alter table public.lancamentos drop constraint if exists lancamentos_tipo_check;
alter table public.lancamentos add constraint lancamentos_tipo_check check (tipo in ('despesa', 'retirada', 'aporte', 'devolucao'));
alter table public.lancamentos
  add column socio_id text not null default '' check (char_length(socio_id) <= 60),
  add column devolver boolean not null default false,
  add column vence text not null default '' check (vence = '' or vence ~ '^\d{4}-\d{2}-\d{2}$');
