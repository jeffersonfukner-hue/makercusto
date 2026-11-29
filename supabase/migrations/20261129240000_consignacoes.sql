-- MakerCusto: consignação em lojas físicas (remessas e acertos). A loja é um canal do tipo "loja".
-- Mesmas regras: RLS e limite por pessoa. Depende de 20261127150000 (limite_por_usuario).

create table public.consignacoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  numero integer not null check (numero >= 1),
  canal_id text not null default '' check (char_length(canal_id) <= 60),
  canal_nome text not null check (char_length(canal_nome) between 1 and 40),
  data date not null,
  acerto_em date not null,
  status text not null default 'aberta' check (status in ('aberta', 'encerrada')),
  itens jsonb not null check (jsonb_typeof(itens) = 'array' and jsonb_array_length(itens) between 1 and 100),
  acertos jsonb not null default '[]' check (jsonb_typeof(acertos) = 'array'),
  obs text not null default '' check (char_length(obs) <= 300),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (user_id, numero),
  check (acerto_em >= data)
);
create index consignacoes_user_idx on public.consignacoes (user_id, status, acerto_em);
create trigger consignacoes_limite before insert on public.consignacoes for each row execute function public.limite_por_usuario('500');

alter table public.consignacoes enable row level security;
revoke all on public.consignacoes from anon;
grant select, insert, update, delete on public.consignacoes to authenticated;
create policy "ver os proprios" on public.consignacoes for select to authenticated using (user_id = (select auth.uid()));
create policy "criar os proprios" on public.consignacoes for insert to authenticated with check (user_id = (select auth.uid()));
create policy "alterar os proprios" on public.consignacoes for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "excluir os proprios" on public.consignacoes for delete to authenticated using (user_id = (select auth.uid()));
