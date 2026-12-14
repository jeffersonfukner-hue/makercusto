-- Perfis do Personalizador (14/12/2026, autorizado pelo dono: "perfis na conta"). Medidas salvas de um aro personalizado
-- (e, depois, de outras modalidades), com nome no padrão do dono (ex.: aro-conico-boca80-1-alt26).
-- Tabela da oficina: o sócio da equipe vê e usa os mesmos perfis (dono_efetivo). Até 100 perfis por oficina.
-- Depende de 20261127150000 (limite_por_usuario) e 20261205050000 (dono_efetivo).
create table public.perfis_personalizador (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default public.dono_efetivo() references auth.users (id) on delete cascade,
  tipo text not null default 'aro' check (tipo ~ '^[a-z]{2,20}$'),
  nome text not null check (char_length(nome) between 1 and 80),
  dados jsonb not null default '{}'::jsonb check (jsonb_typeof(dados) = 'object' and pg_column_size(dados) <= 4000),
  criado_em timestamptz not null default now(),
  unique (user_id, tipo, nome)
);
create index perfis_personalizador_user_idx on public.perfis_personalizador (user_id, tipo, criado_em desc);
create trigger perfis_personalizador_limite before insert on public.perfis_personalizador for each row execute function public.limite_por_usuario('100');

alter table public.perfis_personalizador enable row level security;
revoke all on public.perfis_personalizador from anon;
grant select, insert, update, delete on public.perfis_personalizador to authenticated;
create policy "ver os proprios" on public.perfis_personalizador for select to authenticated using (user_id = (select public.dono_efetivo()));
create policy "criar os proprios" on public.perfis_personalizador for insert to authenticated with check (user_id = (select public.dono_efetivo()));
create policy "alterar os proprios" on public.perfis_personalizador for update to authenticated using (user_id = (select public.dono_efetivo())) with check (user_id = (select public.dono_efetivo()));
create policy "excluir os proprios" on public.perfis_personalizador for delete to authenticated using (user_id = (select public.dono_efetivo()));
