-- MakerCusto: consumo do rolo de filamento (gramas já usadas), descontado ao registrar uma produção.
-- Depende de 20261127150000 (tabela filamentos). As políticas de RLS da tabela já cobrem a coluna nova.
alter table public.filamentos
  add column consumido_g integer not null default 0 check (consumido_g >= 0);
