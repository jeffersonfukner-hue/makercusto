-- Pedido: frete grátis para o cliente (a oficina paga) e venda em moeda estrangeira (moeda, valor combinado, cotação estimada
-- e valor final em reais depois da conversão). Pedido do dono em 02/12/2026. Regras em src/domain/pedidos.ts (totais).
alter table public.pedidos
  add column if not exists frete_gratis boolean not null default false,
  add column if not exists moeda text not null default '' check (moeda in ('', 'USD', 'EUR')),
  add column if not exists valor_moeda_centavos integer not null default 0 check (valor_moeda_centavos between 0 and 100000000),
  add column if not exists cotacao numeric(8,4) not null default 0 check (cotacao >= 0 and cotacao < 100),
  add column if not exists valor_final_centavos integer not null default 0 check (valor_final_centavos between 0 and 100000000);
