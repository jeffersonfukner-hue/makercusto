-- MakerCusto: achados guardam o que é preciso para saber se vale produzir (fase 3 do docs/PLANO_MARKETPLACE.md, 07/12/2026).
-- Gramas e horas de uma peça, ou o id de um produto parecido já calculado. Depende de 20261206230000_achados_anuncio.sql.
alter table public.achados
  add column gramas numeric(9, 2) check (gramas > 0 and gramas <= 100000),
  add column horas numeric(7, 2) check (horas > 0 and horas <= 2000),
  add column produto_id text not null default '' check (char_length(produto_id) <= 60);
