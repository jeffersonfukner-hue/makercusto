-- Contador público dos Fundadores do Pro (14/12/2026, pedido do dono): "37/100 vagas reservadas" na página inicial e em Planos.
-- Interessados = e-mails diferentes somando a lista da página inicial (lista_espera), a lista de Fundadores com conta
-- (fundadores_espera) e quem já é fundador. A ordem de interesse é a primeira vez que o e-mail entrou em qualquer uma delas.
-- Os primeiros `vagas` (fundadores_config) têm a vaga reservada; o resto é lista de espera.
-- Quando a venda abrir: cada vaga reservada tem um prazo para assinar; quem não assinar perde a vez e o próximo da fila entra
-- (regra em docs/PLANO_COBRANCA.md, seção 11; liga junto com a cobrança).
-- Depende de 20261127180000 (lista_espera) e 20261130130000 (fundadores).

-- Fila de interesse, só para o servidor (tem e-mails).
create function public.interessados_fundador() returns table (email text, desde timestamptz, posicao integer)
language plpgsql stable security definer set search_path = '' as $$
begin
  return query
  select x.email, x.desde, (row_number() over (order by x.desde, x.email))::integer
  from (
    select lower(e.email) as email, min(e.quando) as desde from (
      select l.email::text as email, l.criado_em as quando from public.lista_espera l
      union all
      select u.email::text, f.entrou_em from public.fundadores_espera f join auth.users u on u.id = f.user_id where u.email is not null
      union all
      select u.email::text, f.desde from public.fundadores f join auth.users u on u.id = f.user_id where u.email is not null and f.saiu_em is null
    ) e group by lower(e.email)
  ) x;
end $$;
revoke all on function public.interessados_fundador() from public, anon, authenticated;

-- O que qualquer visitante vê: só números, nenhum e-mail.
create function public.contador_fundadores() returns table (vagas integer, interessados integer)
language plpgsql stable security definer set search_path = '' as $$
begin
  return query select c.vagas, (select count(*)::integer from public.interessados_fundador()) from public.fundadores_config c;
end $$;
revoke all on function public.contador_fundadores() from public;
grant execute on function public.contador_fundadores() to anon, authenticated;

-- Entrar pela página inicial. Devolve a posição na fila de quem acabou de entrar; nulo se o e-mail já estava
-- (a tela diz só "seu e-mail está na lista", sem revelar se alguém já tinha se inscrito com ele).
create function public.entrar_interesse_fundador(p_email text) returns integer
language plpgsql volatile security definer set search_path = '' as $$
declare e text := lower(trim(coalesce(p_email, ''))); pos integer;
begin
  if char_length(e) not between 5 and 120 or e !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Digite um e-mail válido.' using errcode = 'check_violation';
  end if;
  if exists (select 1 from public.interessados_fundador() i where i.email = e) then return null; end if;
  insert into public.lista_espera (email) values (e) on conflict (email) do nothing;
  select i.posicao into pos from public.interessados_fundador() i where i.email = e;
  return pos;
end $$;
revoke all on function public.entrar_interesse_fundador(text) from public;
grant execute on function public.entrar_interesse_fundador(text) to anon, authenticated;
