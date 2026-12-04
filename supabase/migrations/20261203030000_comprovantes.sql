-- Comprovantes de pagamento lidos no aparelho (o arquivo não é guardado). Plano Pro, como o Financeiro.
create table public.comprovantes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  valor_centavos bigint not null check (valor_centavos > 0 and valor_centavos <= 100000000),
  data date not null, hora text not null default '' check (char_length(hora) <= 8),
  tipo text not null default 'outro' check (tipo in ('pix', 'ted', 'boleto', 'cartao', 'outro')),
  destino text not null default '' check (char_length(destino) <= 120), origem text not null default '' check (char_length(origem) <= 120),
  instituicao_origem text not null default '' check (char_length(instituicao_origem) <= 120), doc_origem text not null default '' check (char_length(doc_origem) <= 20),
  id_transacao text not null default '' check (char_length(id_transacao) <= 60),
  conta_fin_id text not null default '' check (char_length(conta_fin_id) <= 60), lancamento_id text not null default '' check (char_length(lancamento_id) <= 60),
  criado_em timestamptz not null default now()
);
create index comprovantes_user_idx on public.comprovantes (user_id);
create unique index comprovantes_transacao_uni on public.comprovantes (user_id, id_transacao) where id_transacao <> '';
create trigger comprovantes_limite before insert on public.comprovantes for each row execute function public.limite_por_usuario('2000');
create trigger comprovantes_plano before insert on public.comprovantes for each row execute function public.exige_plano('pro');
alter table public.comprovantes enable row level security;
revoke all on public.comprovantes from anon;
grant select, insert, update, delete on public.comprovantes to authenticated;
create policy "ver os proprios" on public.comprovantes for select to authenticated using (user_id = (select auth.uid()));
create policy "criar os proprios" on public.comprovantes for insert to authenticated with check (user_id = (select auth.uid()));
create policy "alterar os proprios" on public.comprovantes for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "excluir os proprios" on public.comprovantes for delete to authenticated using (user_id = (select auth.uid()));
