-- Histórico de anúncios (27/12/2026, pedido do dono): o que foi publicado, quando, e se deu certo.
-- Só cria uma tabela nova. Cada linha é uma cópia do anúncio no dia em que a pessoa marcou "Publiquei"; mudar o anúncio depois não muda o histórico.
-- Da oficina (dono_efetivo), como em anuncios. As vendas saem dos Pedidos na tela; vendas_informadas é para quem não lança os pedidos no app.
create table public.anuncios_publicados (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default public.dono_efetivo() references auth.users (id) on delete cascade,
  produto text not null check (char_length(trim(produto)) between 1 and 120),
  canal text not null check (canal in ('Mercado Livre', 'Shopee')),
  publicado_em date not null,
  titulo text not null check (char_length(trim(titulo)) between 1 and 300),
  descricao text not null default '' check (char_length(descricao) <= 5000),
  preco_centavos integer check (preco_centavos is null or preco_centavos >= 0),
  sobra_centavos integer,
  capa text not null default '' check (char_length(capa) <= 200),
  link text not null default '' check (link = '' or (link ~* '^https?://' and char_length(link) <= 500)),
  avaliacao text not null default '' check (avaliacao in ('', 'certo', 'medio', 'errado')),
  vendas_informadas integer check (vendas_informadas is null or vendas_informadas between 0 and 100000),
  nota text not null default '' check (char_length(nota) <= 1000),
  criado_em timestamptz not null default now()
);
create index anuncios_publicados_user_idx on public.anuncios_publicados (user_id, publicado_em desc);
create trigger anuncios_publicados_limite before insert on public.anuncios_publicados for each row execute function public.limite_por_usuario('1000');

alter table public.anuncios_publicados enable row level security;
revoke all on public.anuncios_publicados from anon;
grant select, insert, update, delete on public.anuncios_publicados to authenticated;
create policy "ver os proprios" on public.anuncios_publicados for select to authenticated using (user_id = (select public.dono_efetivo()));
create policy "criar os proprios" on public.anuncios_publicados for insert to authenticated with check (user_id = (select public.dono_efetivo()));
create policy "alterar os proprios" on public.anuncios_publicados for update to authenticated using (user_id = (select public.dono_efetivo())) with check (user_id = (select public.dono_efetivo()));
create policy "excluir os proprios" on public.anuncios_publicados for delete to authenticated using (user_id = (select public.dono_efetivo()));
