-- Achados em quadro (Kanban), 10/12/2026: novas colunas Analisando, Testando e No catálogo. Os valores antigos continuam (nova, boa, descartada).
alter table public.achados drop constraint if exists achados_situacao_check;
alter table public.achados add constraint achados_situacao_check check (situacao in ('nova', 'analisando', 'boa', 'testando', 'catalogo', 'descartada'));
