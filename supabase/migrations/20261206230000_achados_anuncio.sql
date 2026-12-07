-- MakerCusto: achados guardam o que a leitura do anúncio trouxe (preço, vendidos e foto). Pedido do dono em 06/12/2026.
-- A foto fica só como link (a imagem continua no Mercado Livre). Depende de 20261206200000_achados.sql.
alter table public.achados
  add column preco_centavos integer check (preco_centavos between 0 and 100000000),
  add column vendidos text not null default '' check (char_length(vendidos) <= 20),
  add column foto text not null default '' check (char_length(foto) <= 500 and (foto = '' or foto like 'https://%'));
