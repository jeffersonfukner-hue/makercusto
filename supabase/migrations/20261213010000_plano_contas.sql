-- Plano de contas da DRE (13/12/2026, aprovado pelo dono: "eu sugiro e você ajusta"): para cada categoria ajustada, o grupo da DRE.
-- Fica nas preferências da conta, para valer no computador, no iPad e no celular.
alter table public.preferencias
  add column plano_contas jsonb not null default '{}'::jsonb
  check (jsonb_typeof(plano_contas) = 'object' and pg_column_size(plano_contas) < 32000);
