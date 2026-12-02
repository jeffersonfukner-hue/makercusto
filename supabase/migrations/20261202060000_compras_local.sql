-- Compra: "onde comprou" (marketplace ou fornecedor) e, dentro do marketplace, a loja (vendedor). Pedido do dono em 02/12/2026.
alter table public.compras add column if not exists local text not null default '' check (char_length(local) <= 60);
update public.compras set local = loja, loja = '' where local = '';
alter table public.compras drop constraint if exists compras_loja_check;
alter table public.compras add constraint compras_loja_check check (char_length(loja) <= 60);
alter table public.compras add constraint compras_local_preenchido check (char_length(local) >= 1);
