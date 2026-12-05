-- Equipe, fase 1 (docs/PLANO_EQUIPE.md), autorizada pelo dono em 05/12/2026: sócio com acesso total aos mesmos dados.
-- Cada dado continua sendo do dono (user_id). Quem é membro de uma oficina trabalha nos dados do dono dela:
-- dono_efetivo() devolve o dono da oficina de quem está logado ou, se não for membro, a própria pessoa.
-- As regras de acesso e o user_id padrão das tabelas da oficina trocam auth.uid() por dono_efetivo(). Plano e limites seguem os do dono.

create table public.oficina_membros (
  id uuid primary key default gen_random_uuid(),
  dono_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  email text not null check (char_length(email) <= 120 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  membro_id uuid references auth.users (id) on delete cascade,
  papel text not null default 'admin' check (papel in ('admin', 'usuario')), -- fase 1: todo membro tem acesso total; o papel já fica guardado
  criado_em timestamptz not null default now(),
  aceito_em timestamptz,
  constraint oficina_membro_nao_e_dono check (membro_id is null or membro_id <> dono_id)
);
create unique index oficina_membros_email_uq on public.oficina_membros (dono_id, lower(email));
create unique index oficina_membros_membro_uq on public.oficina_membros (membro_id) where membro_id is not null; -- uma oficina por pessoa (fase 1)
alter table public.oficina_membros enable row level security;
revoke all on public.oficina_membros from anon;
grant select, delete on public.oficina_membros to authenticated;
grant insert (email, papel) on public.oficina_membros to authenticated;
grant update (papel) on public.oficina_membros to authenticated;
create policy "dono e membro veem" on public.oficina_membros for select to authenticated using (dono_id = (select auth.uid()) or membro_id = (select auth.uid()));
-- Quem pode convidar: não é membro de outra oficina e tem menos de 5 convites (função à parte para a regra não ler a própria tabela).
create or replace function public.pode_convidar() returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.oficina_membros m where m.membro_id = auth.uid())
     and (select count(*) from public.oficina_membros m where m.dono_id = auth.uid()) < 5
$$;
revoke all on function public.pode_convidar() from public, anon;
grant execute on function public.pode_convidar() to authenticated;
create policy "dono convida" on public.oficina_membros for insert to authenticated with check (dono_id = (select auth.uid()) and (select public.pode_convidar()));
create policy "dono muda o papel" on public.oficina_membros for update to authenticated using (dono_id = (select auth.uid())) with check (dono_id = (select auth.uid()));
create policy "dono remove ou membro sai" on public.oficina_membros for delete to authenticated using (dono_id = (select auth.uid()) or membro_id = (select auth.uid()));

create or replace function public.dono_efetivo() returns uuid
language sql stable security definer set search_path = '' as $$
  select coalesce((select m.dono_id from public.oficina_membros m where m.membro_id = auth.uid() limit 1), auth.uid())
$$;
revoke all on function public.dono_efetivo() from public, anon;
grant execute on function public.dono_efetivo() to authenticated;

-- Aceitar o convite: quem entra com a conta Google do e-mail convidado vira membro. Sem convite, não faz nada.
create or replace function public.aceitar_convite() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_email text := lower(coalesce(auth.email(), '')); v public.oficina_membros;
begin
  if auth.uid() is null then return null; end if;
  select * into v from public.oficina_membros where membro_id = auth.uid();
  if not found then
    if v_email = '' or exists (select 1 from public.oficina_membros where dono_id = auth.uid()) then return null; end if; -- quem já é dono de oficina não vira membro
    update public.oficina_membros set membro_id = auth.uid(), aceito_em = now()
     where id = (select id from public.oficina_membros where lower(email) = v_email and membro_id is null and dono_id <> auth.uid() order by criado_em limit 1)
     returning * into v;
    if not found then return null; end if;
  end if;
  return jsonb_build_object('dono_id', v.dono_id, 'dono_email', (select u.email from auth.users u where u.id = v.dono_id), 'papel', v.papel, 'aceito_em', v.aceito_em);
end $$;
revoke all on function public.aceitar_convite() from public, anon;
grant execute on function public.aceitar_convite() to authenticated;

-- Tabelas da oficina: regras de acesso e user_id padrão passam a usar dono_efetivo().
do $$
declare
  t text; r record; q text; c text;
  tabelas text[] := array['calculos', 'canais', 'clientes', 'compras', 'comprovantes', 'consignacoes', 'contas_fin', 'contas_fixas', 'cores',
    'extrato_importacoes', 'extrato_linhas', 'extrato_vinculos', 'fila', 'filamentos', 'fornecedores', 'impressoras', 'insumos', 'lancamentos',
    'marcas', 'materiais', 'pedido_recebimentos', 'pedidos', 'preferencias', 'producoes', 'produtos', 'produtos_prontos', 'socios'];
begin
  foreach t in array tabelas loop
    if to_regclass('public.' || t) is null then continue; end if;
    execute format('alter table public.%I alter column user_id set default public.dono_efetivo()', t);
    for r in select policyname, qual, with_check from pg_policies where schemaname = 'public' and tablename = t loop
      q := regexp_replace(r.qual, 'auth\.uid\(\)', 'public.dono_efetivo()', 'g');
      c := regexp_replace(r.with_check, 'auth\.uid\(\)', 'public.dono_efetivo()', 'g');
      execute format('alter policy %I on public.%I', r.policyname, t)
        || case when q is not null then format(' using (%s)', q) else '' end
        || case when c is not null then format(' with check (%s)', c) else '' end;
    end loop;
  end loop;
end $$;

-- Funções da conferência de extrato que conferem a dona da linha: também passam a usar o dono da oficina.
do $$
declare f record; def text;
begin
  for f in select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('vincular_linha_extrato', 'desvincular_linha_extrato', 'aplicar_analise_extrato') loop
    def := regexp_replace(pg_get_functiondef(f.oid), 'auth\.uid\(\)', 'public.dono_efetivo()', 'g');
    execute def;
  end loop;
end $$;

-- Plano: o membro usa o do dono (e não ganha teste grátis próprio).
create or replace function public.minha_assinatura()
returns table (plano text, efetivo text, teste_ate timestamptz, valido_ate timestamptz, situacao text, forma text)
language plpgsql security definer set search_path = '' as $$
declare v uuid := public.dono_efetivo();
begin
  if auth.uid() is null then raise exception 'Entre na conta.'; end if;
  if v = auth.uid() then
    insert into public.assinaturas (user_id, teste_ate) values (auth.uid(), now() + interval '7 days') on conflict (user_id) do nothing;
  end if;
  return query select a.plano, public.plano_efetivo(a.user_id), a.teste_ate, a.valido_ate, a.situacao, a.forma
    from public.assinaturas a where a.user_id = v;
end $$;
