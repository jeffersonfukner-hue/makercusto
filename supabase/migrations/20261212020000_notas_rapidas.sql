-- Notas rápidas (11/12/2026, autorizado pelo dono): o bloquinho do topo acompanha a conta (Mac, iPad, celular).
-- Tabela própria, de quem escreveu (auth.uid()), e não de preferencias: lá a linha é da oficina (dono_efetivo()),
-- e o sócio da equipe veria as notas do dono. Uma linha por pessoa, até 5.000 caracteres.
create table public.notas_rapidas (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  texto text not null default '' check (char_length(texto) <= 5000),
  atualizado_em timestamptz not null default now()
);
alter table public.notas_rapidas enable row level security;
revoke all on public.notas_rapidas from anon;
grant select, insert, update, delete on public.notas_rapidas to authenticated;
create policy "ver as proprias" on public.notas_rapidas for select to authenticated using (user_id = (select auth.uid()));
create policy "criar as proprias" on public.notas_rapidas for insert to authenticated with check (user_id = (select auth.uid()));
create policy "alterar as proprias" on public.notas_rapidas for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "apagar as proprias" on public.notas_rapidas for delete to authenticated using (user_id = (select auth.uid()));
