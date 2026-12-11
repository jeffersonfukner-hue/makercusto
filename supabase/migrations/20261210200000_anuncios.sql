-- MakerCusto: anúncios por produto (fase 1 do Estúdio, aprovada pelo dono em 10/12/2026; docs/PLANO_ESTUDIO.md).
-- Um registro por produto e canal: 'ficha' (medidas, material, cuidados, STL) ou o canal (título, descrição, fotos).
-- O produto é o nome (as versões do mesmo nome são um produto só, como em produtos). Sem IA: só texto.
-- Plano: Grátis guarda 1 produto (para testar); Comunidade e Pro sem limite (decisão do dono, 10/12/2026).
-- Depende de 20261127150000 (limite_por_usuario), 20261130100000/20261130120000 (plano_efetivo) e 20261205050000 (dono_efetivo).

create table public.anuncios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default public.dono_efetivo() references auth.users (id) on delete cascade,
  produto text not null check (char_length(trim(produto)) between 1 and 120),
  produto_chave text generated always as (lower(trim(produto))) stored,
  canal text not null check (canal in ('ficha', 'Mercado Livre', 'Shopee')),
  dados jsonb not null default '{}'::jsonb check (jsonb_typeof(dados) = 'object' and octet_length(dados::text) <= 20000),
  atualizado_em timestamptz not null default now(),
  unique (user_id, produto_chave, canal)
);
create index anuncios_user_idx on public.anuncios (user_id, atualizado_em desc);
create trigger anuncios_limite before insert on public.anuncios for each row execute function public.limite_por_usuario('2000');

-- Grátis: só 1 produto com anúncio. Outro registro do mesmo produto (outro canal, ou salvar de novo) sempre entra.
create function public.limite_gratis_anuncios() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if public.plano_efetivo(new.user_id) <> 'gratis' then return new; end if;
  if exists (select 1 from public.anuncios x where x.user_id = new.user_id and x.produto_chave = lower(trim(new.produto))) then return new; end if;
  if exists (select 1 from public.anuncios x where x.user_id = new.user_id) then
    raise exception 'Plano Grátis: anúncios para 1 produto, para testar. Para fazer de todos os produtos, assine o Comunidade.' using errcode = 'check_violation';
  end if;
  return new;
end $$;
revoke all on function public.limite_gratis_anuncios() from public, anon, authenticated;
create trigger anuncios_plano before insert on public.anuncios for each row execute function public.limite_gratis_anuncios();

alter table public.anuncios enable row level security;
revoke all on public.anuncios from anon;
grant select, insert, update, delete on public.anuncios to authenticated;
create policy "ver os proprios" on public.anuncios for select to authenticated using (user_id = (select public.dono_efetivo()));
create policy "criar os proprios" on public.anuncios for insert to authenticated with check (user_id = (select public.dono_efetivo()));
create policy "alterar os proprios" on public.anuncios for update to authenticated using (user_id = (select public.dono_efetivo())) with check (user_id = (select public.dono_efetivo()));
create policy "excluir os proprios" on public.anuncios for delete to authenticated using (user_id = (select public.dono_efetivo()));
