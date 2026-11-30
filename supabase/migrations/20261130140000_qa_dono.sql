-- MakerCusto: o teste guiado (QA) é só da conta do dono (decisão do dono, 30/11/2026).
-- Dono = assinatura com origem 'dono' (gravada só pelo servidor).
-- Depende de 20261129180000_qa_respostas.sql e 20261130100000_planos.sql.

create function public.sou_dono() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.assinaturas a where a.user_id = (select auth.uid()) and a.origem = 'dono')
$$;
revoke all on function public.sou_dono() from public, anon;
grant execute on function public.sou_dono() to authenticated;

drop policy "ver os proprios" on public.qa_respostas;
drop policy "criar os proprios" on public.qa_respostas;
drop policy "alterar os proprios" on public.qa_respostas;
drop policy "excluir os proprios" on public.qa_respostas;
create policy "dono ve" on public.qa_respostas for select to authenticated using (user_id = (select auth.uid()) and (select public.sou_dono()));
create policy "dono cria" on public.qa_respostas for insert to authenticated with check (user_id = (select auth.uid()) and (select public.sou_dono()));
create policy "dono altera" on public.qa_respostas for update to authenticated
  using (user_id = (select auth.uid()) and (select public.sou_dono())) with check (user_id = (select auth.uid()) and (select public.sou_dono()));
create policy "dono exclui" on public.qa_respostas for delete to authenticated using (user_id = (select auth.uid()) and (select public.sou_dono()));
