-- Juros do parcelamento da compra (total pago no cartão menos o valor da compra), pedido do dono em 02/12/2026.
-- Vira despesa "Juros e tarifas" nas parcelas (src/domain/compras.ts). Unidades por embalagem ficam nos itens (JSON).
alter table public.compras add column if not exists juros_centavos integer not null default 0 check (juros_centavos between 0 and 10000000);
