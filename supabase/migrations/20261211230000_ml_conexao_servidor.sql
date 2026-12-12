-- 11/12/2026: a migração ml_conexao tirou o acesso também do servidor, e ml-conectar falhava com
-- "Não deu para começar a conexão". Só o service_role (funções do servidor) lê e grava os tokens.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant select, insert, update, delete on table public.ml_conexao to service_role;
  end if;
end $$;
revoke all on table public.ml_conexao from anon, authenticated;
