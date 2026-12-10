-- Conexão com a API oficial do Mercado Livre (10/12/2026). Uma linha só, do app do dono no DevCenter do ML.
-- Os tokens ficam aqui, sem nenhuma política: só as funções do servidor (chave de serviço) leem e gravam.
create table public.ml_conexao (
  id int primary key default 1 check (id = 1),
  access_token text, refresh_token text, expira_em timestamptz,
  estado text, estado_expira timestamptz, -- proteção do retorno do login (state do OAuth), vale 10 minutos
  conta text not null default '', atualizado_em timestamptz not null default now()
);
alter table public.ml_conexao enable row level security;
revoke all on public.ml_conexao from anon, authenticated;

-- O que a área do dono mostra: conectado ou não, e com qual conta. Nunca devolve token.
create function public.ml_status() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.sou_dono() then raise exception 'Só o administrador.'; end if;
  return coalesce((select jsonb_build_object('conectado', c.refresh_token is not null, 'conta', c.conta, 'atualizado_em', c.atualizado_em) from public.ml_conexao c where c.id = 1),
    jsonb_build_object('conectado', false, 'conta', '', 'atualizado_em', null));
end $$;
revoke all on function public.ml_status() from public, anon;
grant execute on function public.ml_status() to authenticated;
