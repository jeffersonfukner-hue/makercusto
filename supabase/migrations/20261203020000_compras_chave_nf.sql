-- Nota fiscal importada (PDF do DANFE): guarda só a chave de acesso (44 dígitos). Impede importar a mesma nota duas vezes.
alter table public.compras add column if not exists chave_nf text not null default '' check (chave_nf = '' or chave_nf ~ '^\d{44}$');
create unique index if not exists compras_chave_nf_uni on public.compras (user_id, chave_nf) where chave_nf <> '';
