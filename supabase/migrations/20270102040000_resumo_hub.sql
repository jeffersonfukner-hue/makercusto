-- Aurora One Hub (02/01/2027, autorizado pelo dono): a função resumo-hub lê as visitas por dia.
-- Só leitura, só no servidor. O app e os visitantes continuam sem acesso à tabela.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant select on table public.visitas_dia to service_role;
  end if;
end $$;
