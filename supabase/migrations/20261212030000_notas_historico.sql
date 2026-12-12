-- Notas rápidas com histórico (11/12/2026, pedido do dono): até 20 notas por pessoa, cada uma com até 5.000 caracteres.
-- Substitui notas_rapidas (uma folha só, criada no mesmo dia): a folha que existir vira a primeira nota.
-- Continua por pessoa (auth.uid()), não da oficina: o sócio da equipe não vê as notas do dono.
create table public.notas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  texto text not null default '' check (char_length(texto) <= 5000),
  criada_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index notas_user_idx on public.notas (user_id, atualizado_em desc);
alter table public.notas enable row level security;
revoke all on public.notas from anon;
grant select, insert, update, delete on public.notas to authenticated;
create policy "ver as proprias" on public.notas for select to authenticated using (user_id = (select auth.uid()));
create policy "criar as proprias" on public.notas for insert to authenticated with check (user_id = (select auth.uid()));
create policy "alterar as proprias" on public.notas for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "apagar as proprias" on public.notas for delete to authenticated using (user_id = (select auth.uid()));

-- No máximo 20 por pessoa: o app apaga a mais antiga antes de criar (e avisa); o banco garante.
create function public.limite_notas() returns trigger language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.notas n where n.user_id = new.user_id) >= 20 then
    raise exception 'Limite de 20 notas. Apague uma antes de criar outra.';
  end if;
  return new;
end $$;
create trigger limite_notas before insert on public.notas for each row execute function public.limite_notas();

insert into public.notas (user_id, texto, criada_em, atualizado_em)
  select user_id, texto, atualizado_em, atualizado_em from public.notas_rapidas where texto <> '';
drop table public.notas_rapidas;
