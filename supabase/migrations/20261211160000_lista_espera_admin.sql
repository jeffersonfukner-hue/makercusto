-- Lista de espera na Área do dono (11/12/2026, pedido do dono). Junta as duas listas:
-- "site" (só o e-mail, na página inicial, sem conta) e "fundador" (conta Google, em Planos > Fundadores do Pro).
-- Só o dono lê e remove (a pessoa pede para sair pelo suporte, como diz a página /privacidade/).
create function public.admin_lista_espera() returns table (origem text, chave text, email text, criado_em timestamptz, ordem bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.sou_dono() then raise exception 'Só o administrador.'; end if;
  return query
    select 'site'::text, l.id::text, l.email, l.criado_em, null::bigint from public.lista_espera l
    union all
    select 'fundador'::text, f.user_id::text, coalesce(u.email::text, ''), f.entrou_em, f.ordem::bigint
    from public.fundadores_espera f left join auth.users u on u.id = f.user_id
    order by 4 desc
    limit 20000;
end $$;
revoke all on function public.admin_lista_espera() from public, anon;
grant execute on function public.admin_lista_espera() to authenticated;

create function public.admin_remover_espera(p_origem text, p_chave text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.sou_dono() then raise exception 'Só o administrador.'; end if;
  if p_origem = 'site' then delete from public.lista_espera where id = p_chave::uuid;
  elsif p_origem = 'fundador' then delete from public.fundadores_espera where user_id = p_chave::uuid;
  else raise exception 'Origem inválida.'; end if;
end $$;
revoke all on function public.admin_remover_espera(text, text) from public, anon;
grant execute on function public.admin_remover_espera(text, text) to authenticated;
