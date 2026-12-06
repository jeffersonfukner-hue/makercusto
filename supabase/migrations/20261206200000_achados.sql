-- MakerCusto: achados (links de anúncios de marketplace e do STL, para analisar depois). Pedido do dono em 06/12/2026.
-- Tabela da oficina: o membro da equipe grava nos dados do dono (dono_efetivo), com limite por dono.
-- Depende de 20261127150000 (limite_por_usuario) e 20261205050000 (dono_efetivo).

create table public.achados (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default public.dono_efetivo() references auth.users (id) on delete cascade,
  nome text not null default '' check (char_length(nome) <= 80),
  link_anuncio text not null default '' check (char_length(link_anuncio) <= 500),
  link_stl text not null default '' check (char_length(link_stl) <= 500),
  obs text not null default '' check (char_length(obs) <= 500),
  situacao text not null default 'nova' check (situacao in ('nova', 'boa', 'descartada')),
  criado_em timestamptz not null default now(),
  check (link_anuncio <> '' or link_stl <> '')
);
create index achados_user_idx on public.achados (user_id, criado_em desc);
create trigger achados_limite before insert on public.achados for each row execute function public.limite_por_usuario('500');

alter table public.achados enable row level security;
revoke all on public.achados from anon;
grant select, insert, update, delete on public.achados to authenticated;
create policy "ver os proprios" on public.achados for select to authenticated using (user_id = (select public.dono_efetivo()));
create policy "criar os proprios" on public.achados for insert to authenticated with check (user_id = (select public.dono_efetivo()));
create policy "alterar os proprios" on public.achados for update to authenticated using (user_id = (select public.dono_efetivo())) with check (user_id = (select public.dono_efetivo()));
create policy "excluir os proprios" on public.achados for delete to authenticated using (user_id = (select public.dono_efetivo()));
