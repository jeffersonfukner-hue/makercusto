-- MakerCusto: o teste da conta nova passa a ser 7 dias do plano Comunidade (decisão do dono, 30/11/2026).
-- O Pro (pedidos, clientes, consignação) só com assinatura paga. Contas já criadas mantêm o prazo que tinham,
-- mas durante o teste passam a ter o Comunidade.
-- Depende de 20261130110000_cobranca.sql.

create or replace function public.plano_efetivo(u uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case
      when a.plano <> 'gratis' and (a.valido_ate is null
        or a.valido_ate + case when a.situacao = 'cancelada' then interval '0' else interval '5 days' end > now()) then a.plano
      when a.teste_ate is not null and a.teste_ate > now() then 'comunidade'
      else 'gratis' end
    from public.assinaturas a where a.user_id = u), 'comunidade')
$$;
revoke all on function public.plano_efetivo(uuid) from public, anon, authenticated;

create or replace function public.minha_assinatura()
returns table (plano text, efetivo text, teste_ate timestamptz, valido_ate timestamptz, situacao text, forma text)
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Entre na conta.'; end if;
  insert into public.assinaturas (user_id, teste_ate) values (auth.uid(), now() + interval '7 days') on conflict (user_id) do nothing;
  return query select a.plano, public.plano_efetivo(a.user_id), a.teste_ate, a.valido_ate, a.situacao, a.forma
    from public.assinaturas a where a.user_id = auth.uid();
end $$;
revoke all on function public.minha_assinatura() from public, anon;
grant execute on function public.minha_assinatura() to authenticated;
