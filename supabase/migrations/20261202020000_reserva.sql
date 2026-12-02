-- Reserva para reinvestir (% do que sobra no mês depois do pró-labore e da reposição do material), pedido do dono em 01/12/2026.
-- Regra em src/domain/socios.ts (divisaoDoMes). Padrão 10% (hipótese, editável).
alter table public.preferencias add column if not exists reserva_pct smallint check (reserva_pct between 0 and 100);
