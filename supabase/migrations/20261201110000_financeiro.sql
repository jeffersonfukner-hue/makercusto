-- Controle financeiro (plano Pro): despesas e retiradas lançadas, e contas fixas do mês.
-- Plano em docs/PLANO_FINANCEIRO.md. Mesmas regras: RLS, limite por pessoa e plano conferido no banco.
-- Depende de 20261127150000 (limite_por_usuario) e 20261130100000 (exige_plano).

create table public.contas_fixas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 40),
  categoria text not null check (char_length(categoria) between 1 and 40),
  valor_centavos integer not null default 0 check (valor_centavos between 0 and 100000000),
  dia smallint not null check (dia between 1 and 31),
  ativa boolean not null default true,
  desde text not null check (desde ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  criado_em timestamptz not null default now()
);
create index contas_fixas_user_idx on public.contas_fixas (user_id, dia);

create table public.lancamentos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  data date not null,
  tipo text not null check (tipo in ('despesa', 'retirada')),
  descricao text not null default '' check (char_length(descricao) <= 80),
  categoria text not null default '' check (char_length(categoria) <= 40),
  valor_centavos integer not null check (valor_centavos between 1 and 100000000),
  conta_id text not null default '' check (char_length(conta_id) <= 60),
  referente text not null default '' check (referente = '' or referente ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  criado_em timestamptz not null default now()
);
create index lancamentos_user_idx on public.lancamentos (user_id, data);

create trigger contas_fixas_limite before insert on public.contas_fixas for each row execute function public.limite_por_usuario('50');
create trigger lancamentos_limite before insert on public.lancamentos for each row execute function public.limite_por_usuario('5000');
create trigger contas_fixas_plano before insert on public.contas_fixas for each row execute function public.exige_plano('pro');
create trigger lancamentos_plano before insert on public.lancamentos for each row execute function public.exige_plano('pro');

alter table public.contas_fixas enable row level security;
alter table public.lancamentos enable row level security;
revoke all on public.contas_fixas, public.lancamentos from anon;
grant select, insert, update, delete on public.contas_fixas, public.lancamentos to authenticated;
create policy "ver os proprios" on public.contas_fixas for select to authenticated using (user_id = (select auth.uid()));
create policy "criar os proprios" on public.contas_fixas for insert to authenticated with check (user_id = (select auth.uid()));
create policy "alterar os proprios" on public.contas_fixas for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "excluir os proprios" on public.contas_fixas for delete to authenticated using (user_id = (select auth.uid()));
create policy "ver os proprios" on public.lancamentos for select to authenticated using (user_id = (select auth.uid()));
create policy "criar os proprios" on public.lancamentos for insert to authenticated with check (user_id = (select auth.uid()));
create policy "alterar os proprios" on public.lancamentos for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "excluir os proprios" on public.lancamentos for delete to authenticated using (user_id = (select auth.uid()));
