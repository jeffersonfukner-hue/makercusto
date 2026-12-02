-- Onde comprou: tipo (marketplace, loja física, loja online, direto com o vendedor) e link da compra. Pedido do dono em 02/12/2026.
alter table public.compras
  add column if not exists tipo_local text not null default 'marketplace' check (tipo_local in ('marketplace', 'fisica', 'online', 'direta')),
  add column if not exists link text not null default '' check (char_length(link) <= 300);
