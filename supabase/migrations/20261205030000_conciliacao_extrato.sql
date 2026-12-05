-- Conferência de extrato bancário (fase 1), autorizada pelo dono em 05/12/2026. Regras em docs/CONCILIACAO.md.
-- Modelo do Kit Casa Pré, ajustado ao MakerCusto: cada pessoa (user_id) é a empresa; conta e cartão ficam na mesma tabela contas_fin.
-- Depende de limite_por_usuario e exige_plano.

-- 1. Dados da conta para reconhecer o extrato (código do banco, agência e conta com dígito).
alter table public.contas_fin
  add column if not exists banco_codigo text not null default '' check (banco_codigo ~ '^\d{0,5}$'),
  add column if not exists agencia text not null default '' check (char_length(agencia) <= 12),
  add column if not exists numero text not null default '' check (char_length(numero) <= 20);

-- 2. Entrada avulsa (dinheiro que entrou sem pedido): tipo "receita".
alter table public.lancamentos drop constraint if exists lancamentos_tipo_check;
alter table public.lancamentos add constraint lancamentos_tipo_check check (tipo in ('despesa', 'retirada', 'aporte', 'devolucao', 'receita'));

-- 3. Recebimentos de pedido com data. O app segue gravando só o total (pedidos.recebido_centavos);
--    a diferença vira um recebimento com a data do dia (no cadastro do pedido, a data do pedido).
create table public.pedido_recebimentos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  pedido_id uuid not null references public.pedidos (id) on delete cascade,
  data date not null,
  valor_centavos integer not null check (valor_centavos between 1 and 100000000),
  conta_fin_id text not null default '' check (char_length(conta_fin_id) <= 60),
  criado_em timestamptz not null default now()
);
create index pedido_recebimentos_pedido_idx on public.pedido_recebimentos (pedido_id, data desc);
create index pedido_recebimentos_conta_idx on public.pedido_recebimentos (user_id, conta_fin_id, data);
alter table public.pedido_recebimentos enable row level security;
revoke all on public.pedido_recebimentos from anon;
grant select on public.pedido_recebimentos to authenticated; -- quem grava é o gatilho do pedido
create policy "ver os proprios" on public.pedido_recebimentos for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.hoje_br() returns date language sql stable as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;

create or replace function public.pedido_registra_recebimento() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_dif integer := new.recebido_centavos - case when tg_op = 'INSERT' then 0 else old.recebido_centavos end;
  r record;
begin
  if tg_op = 'UPDATE' and new.conta_fin_id is distinct from old.conta_fin_id then
    update pedido_recebimentos set conta_fin_id = new.conta_fin_id where pedido_id = new.id;
  end if;
  if v_dif > 0 then
    insert into pedido_recebimentos (user_id, pedido_id, data, valor_centavos, conta_fin_id)
    values (new.user_id, new.id, case when tg_op = 'INSERT' then least(new.data, hoje_br()) else hoje_br() end, v_dif, new.conta_fin_id);
  elsif v_dif < 0 then
    -- Recebido diminuiu: tira dos recebimentos mais novos.
    v_dif := -v_dif;
    for r in select id, valor_centavos from pedido_recebimentos where pedido_id = new.id order by data desc, criado_em desc loop
      exit when v_dif <= 0;
      if r.valor_centavos <= v_dif then
        delete from pedido_recebimentos where id = r.id; v_dif := v_dif - r.valor_centavos;
      else
        update pedido_recebimentos set valor_centavos = valor_centavos - v_dif where id = r.id; v_dif := 0;
      end if;
    end loop;
  end if;
  return new;
end $$;
create trigger pedidos_recebimento after insert or update of recebido_centavos, conta_fin_id on public.pedidos
  for each row execute function public.pedido_registra_recebimento();

-- O que já foi recebido: pedido entregue usa a data da entrega; os outros, a data do pedido.
insert into public.pedido_recebimentos (user_id, pedido_id, data, valor_centavos, conta_fin_id)
select user_id, id, case when status = 'entregue' and entrega is not null then least(entrega, public.hoje_br()) else data end, recebido_centavos, conta_fin_id
  from public.pedidos where recebido_centavos > 0;

-- 4. Extrato: importações, linhas e vínculos.
create table public.extrato_importacoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  conta_fin_id uuid not null references public.contas_fin (id) on delete cascade,
  arquivo text not null check (char_length(arquivo) between 1 and 200),
  formato text not null default 'ofx' check (formato in ('ofx', 'csv', 'pdf')),
  inicio date, fim date,
  saldo_centavos bigint, saldo_em date,
  linhas_total integer not null default 0 check (linhas_total >= 0),
  linhas_novas integer not null default 0 check (linhas_novas >= 0),
  criado_em timestamptz not null default now()
);
create index extrato_importacoes_conta_idx on public.extrato_importacoes (conta_fin_id, criado_em desc);

create table public.extrato_linhas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  importacao_id uuid not null references public.extrato_importacoes (id) on delete cascade,
  conta_fin_id uuid not null references public.contas_fin (id) on delete cascade, -- conta ou cartão (contas_fin.tipo)
  data date not null,
  valor_centavos bigint not null check (valor_centavos <> 0 and abs(valor_centavos) <= 10000000000),
  descricao text not null default '' check (char_length(descricao) <= 300),
  fitid text check (char_length(fitid) <= 120),
  tipo_banco text check (char_length(tipo_banco) <= 30),
  chave text not null check (char_length(chave) between 1 and 400),
  status text not null default 'pendente' check (status in ('pendente', 'conferida', 'ignorada')),
  vinculo_tipo text check (vinculo_tipo in ('auto', 'manual')),
  vinculo_confianca text check (vinculo_confianca in ('alta', 'media')),
  sugestoes jsonb not null default '[]' check (jsonb_typeof(sugestoes) = 'array'),
  nota text check (char_length(nota) <= 300),
  revisado_em timestamptz,
  alertas text[] not null default '{}',
  alerta_status text not null default 'nenhum' check (alerta_status in ('nenhum', 'aberto', 'reconhecido', 'contestado')),
  alerta_nota text check (char_length(alerta_nota) <= 300),
  alerta_revisado_em timestamptz,
  criado_em timestamptz not null default now(),
  constraint extrato_ignorada_tem_nota check (status <> 'ignorada' or length(trim(coalesce(nota, ''))) > 0),
  constraint extrato_alerta_tem_nota check (alerta_status not in ('reconhecido', 'contestado') or length(trim(coalesce(alerta_nota, ''))) > 0)
);
-- A mesma linha do banco nunca entra duas vezes, mesmo importando o arquivo de novo.
create unique index extrato_linhas_chave_uq on public.extrato_linhas (conta_fin_id, chave);
create index extrato_linhas_conta_data_idx on public.extrato_linhas (conta_fin_id, data);
create index extrato_linhas_user_status_idx on public.extrato_linhas (user_id, status);
create index extrato_linhas_importacao_idx on public.extrato_linhas (importacao_id);

create table public.extrato_vinculos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  linha_id uuid not null references public.extrato_linhas (id) on delete cascade,
  origem text not null check (origem in ('lancamento', 'recebimento')),
  origem_id uuid not null,
  criado_em timestamptz not null default now(),
  -- Um lançamento do sistema só confere uma linha do extrato.
  constraint extrato_vinculos_origem_uq unique (origem, origem_id)
);
create index extrato_vinculos_linha_idx on public.extrato_vinculos (linha_id);

create trigger extrato_importacoes_limite before insert on public.extrato_importacoes for each row execute function public.limite_por_usuario('2000');
create trigger extrato_linhas_limite before insert on public.extrato_linhas for each row execute function public.limite_por_usuario('50000');
create trigger extrato_importacoes_plano before insert on public.extrato_importacoes for each row execute function public.exige_plano('pro');
create trigger extrato_linhas_plano before insert on public.extrato_linhas for each row execute function public.exige_plano('pro');

do $$
declare t text;
begin
  foreach t in array array['extrato_importacoes', 'extrato_linhas', 'extrato_vinculos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('create policy "ver os proprios" on public.%I for select to authenticated using (user_id = (select auth.uid()))', t);
  end loop;
end $$;
-- Importação e linhas: o app cria e apaga (desfazer a importação); a linha muda por update só nos campos de revisão.
grant select, insert, delete on public.extrato_importacoes to authenticated;
grant select, insert on public.extrato_linhas to authenticated;
grant update (status, nota, revisado_em, alerta_status, alerta_nota, alerta_revisado_em) on public.extrato_linhas to authenticated;
grant select on public.extrato_vinculos to authenticated; -- vínculo só pelas funções abaixo
create policy "criar os proprios" on public.extrato_importacoes for insert to authenticated with check (user_id = (select auth.uid()) and exists (select 1 from public.contas_fin c where c.id = conta_fin_id and c.user_id = (select auth.uid())));
create policy "excluir os proprios" on public.extrato_importacoes for delete to authenticated using (user_id = (select auth.uid()));
create policy "criar os proprios" on public.extrato_linhas for insert to authenticated with check (user_id = (select auth.uid()) and exists (select 1 from public.extrato_importacoes i where i.id = importacao_id and i.user_id = (select auth.uid()) and i.conta_fin_id = extrato_linhas.conta_fin_id));
create policy "alterar os proprios" on public.extrato_linhas for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- Justificar ("não precisa de lançamento") só vale para linha pendente sem vínculo; voltar de ignorada para pendente também.
create or replace function public.extrato_linha_revisao() returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status then
    if not ((old.status = 'pendente' and new.status = 'ignorada') or (old.status = 'ignorada' and new.status = 'pendente')) then
      raise exception 'Use Conferir ou Desfazer conferência para mudar esta linha.';
    end if;
    if new.status = 'pendente' then new.nota := null; end if;
    new.revisado_em := now();
  end if;
  if new.alerta_status is distinct from old.alerta_status then
    if old.alerta_status = 'nenhum' then raise exception 'Esta linha não tem alerta.'; end if;
    new.alerta_revisado_em := now();
  end if;
  return new;
end $$;
create trigger extrato_linhas_revisao before update on public.extrato_linhas for each row
  when (coalesce(current_setting('makercusto.extrato_funcao', true), '') <> '1') execute function public.extrato_linha_revisao();

-- 5. Movimentos do sistema numa conta: a fonte única da conferência. valor > 0 entra, < 0 sai.
--    A conta de um lançamento é a que pagou (pago_com_id) ou, sem ela, a do lançamento (conta_fin_id).
--    Parcela de cartão paga pela conta: grupo "fatura:cartão:vencimento" (sai do banco como um débito só).
create or replace function public.movimentos_da_conta(p_conta uuid, p_de date, p_ate date)
returns table (origem text, origem_id uuid, grupo text, rotulo text, data date, valor_centavos bigint)
language sql stable security invoker set search_path = public as $$
  select 'lancamento', l.id,
         case when l.pago_com_id = p_conta::text and l.conta_fin_id <> '' and l.conta_fin_id <> l.pago_com_id and l.vence <> ''
              then 'fatura:' || l.conta_fin_id || ':' || l.vence end,
         coalesce(nullif(l.descricao, ''), l.categoria), l.data,
         case when l.tipo in ('aporte', 'receita') then l.valor_centavos else -l.valor_centavos end::bigint
    from lancamentos l
   where coalesce(nullif(l.pago_com_id, ''), l.conta_fin_id) = p_conta::text
     and not l.a_pagar and l.data between p_de and p_ate
     and (l.tipo <> 'aporte' or l.categoria = 'Dinheiro')
  union all
  select 'recebimento', r.id, null, 'Pedido #' || p.numero || ' (' || p.cliente_nome || ')', r.data, r.valor_centavos::bigint
    from pedido_recebimentos r join pedidos p on p.id = r.pedido_id
   where r.conta_fin_id = p_conta::text and r.data between p_de and p_ate
$$;
revoke all on function public.movimentos_da_conta(uuid, date, date) from public, anon;
grant execute on function public.movimentos_da_conta(uuid, date, date) to authenticated;

-- 6. Vincular (atômico e conferido) e desfazer.
create or replace function public.vincular_linha_extrato(p_linha uuid, p_refs jsonb, p_tipo text default 'manual', p_confianca text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v extrato_linhas%rowtype;
  v_total bigint := 0; v_achou integer := 0; v_qtd integer;
  brl text;
begin
  perform set_config('makercusto.extrato_funcao', '1', true);
  select * into v from extrato_linhas where id = p_linha and user_id = auth.uid() for update;
  if not found then raise exception 'Linha do extrato não encontrada.'; end if;
  if v.status <> 'pendente' then raise exception 'Esta linha já foi conferida ou justificada. Desfaça antes de vincular de novo.'; end if;
  v_qtd := jsonb_array_length(coalesce(p_refs, '[]'));
  if v_qtd = 0 then raise exception 'Escolha ao menos um lançamento.'; end if;
  if (select count(distinct (x.origem, x.origem_id)) from jsonb_to_recordset(p_refs) x(origem text, origem_id uuid)) <> v_qtd then
    raise exception 'O mesmo lançamento foi escolhido duas vezes.';
  end if;
  if exists (select 1 from jsonb_to_recordset(p_refs) x(origem text, origem_id uuid) join extrato_vinculos e on e.origem = x.origem and e.origem_id = x.origem_id) then
    raise exception 'Um dos lançamentos escolhidos já confere outra linha do extrato.';
  end if;
  -- security definer: a função de movimentos roda como dona, então filtra a conta da pessoa aqui.
  if not exists (select 1 from contas_fin c where c.id = v.conta_fin_id and c.user_id = auth.uid()) then raise exception 'Conta não encontrada.'; end if;
  select count(*), coalesce(sum(m.valor_centavos), 0) into v_achou, v_total
    from jsonb_to_recordset(p_refs) x(origem text, origem_id uuid)
    join movimentos_da_conta(v.conta_fin_id, v.data - 90, v.data + 90) m on m.origem = x.origem and m.origem_id = x.origem_id
    left join lancamentos l on m.origem = 'lancamento' and l.id = m.origem_id
    left join pedido_recebimentos r on m.origem = 'recebimento' and r.id = m.origem_id
   where coalesce(l.user_id, r.user_id) = auth.uid();
  if v_achou <> v_qtd then raise exception 'Algum lançamento escolhido não é desta conta ou está a mais de 90 dias da data do extrato.'; end if;
  if v_total <> v.valor_centavos then
    brl := 'R$ ' || replace(to_char(abs(v_total) / 100.0, 'FM999999990.00'), '.', ',');
    raise exception 'A soma dos lançamentos (%) é diferente do valor do extrato (R$ %).', brl, replace(to_char(abs(v.valor_centavos) / 100.0, 'FM999999990.00'), '.', ',');
  end if;
  insert into extrato_vinculos (user_id, linha_id, origem, origem_id)
  select auth.uid(), v.id, x.origem, x.origem_id from jsonb_to_recordset(p_refs) x(origem text, origem_id uuid);
  update extrato_linhas set status = 'conferida', vinculo_tipo = case when p_tipo = 'auto' then 'auto' else 'manual' end,
         vinculo_confianca = p_confianca, sugestoes = '[]', revisado_em = now(),
         alerta_status = case when alerta_status = 'aberto' then 'nenhum' else alerta_status end -- conferida deixa de ser suspeita
   where id = v.id;
end $$;
revoke all on function public.vincular_linha_extrato(uuid, jsonb, text, text) from public, anon;
grant execute on function public.vincular_linha_extrato(uuid, jsonb, text, text) to authenticated;

create or replace function public.desvincular_linha_extrato(p_linha uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform set_config('makercusto.extrato_funcao', '1', true);
  if not exists (select 1 from extrato_linhas where id = p_linha and user_id = auth.uid()) then raise exception 'Linha do extrato não encontrada.'; end if;
  delete from extrato_vinculos where linha_id = p_linha;
  update extrato_linhas set status = 'pendente', vinculo_tipo = null, vinculo_confianca = null, nota = null, revisado_em = now() where id = p_linha;
end $$;
revoke all on function public.desvincular_linha_extrato(uuid) from public, anon;
grant execute on function public.desvincular_linha_extrato(uuid) to authenticated;

-- 7. Gravar a análise de uma vez: [{ linha_id, refs?, confianca?, sugestoes?, alertas? }].
--    Vínculo que conflita com outro vira sugestão, sem erro.
create or replace function public.aplicar_analise_extrato(p_payload jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  it jsonb; v_vinc integer := 0; v_sug integer := 0; v_ale integer := 0;
begin
  perform set_config('makercusto.extrato_funcao', '1', true);
  for it in select * from jsonb_array_elements(coalesce(p_payload, '[]')) loop
    if not exists (select 1 from extrato_linhas where id = (it->>'linha_id')::uuid and user_id = auth.uid()) then continue; end if;
    if jsonb_array_length(coalesce(it->'refs', '[]')) > 0 then
      begin
        perform vincular_linha_extrato((it->>'linha_id')::uuid, it->'refs', 'auto', it->>'confianca');
        v_vinc := v_vinc + 1;
      exception when others then
        update extrato_linhas set sugestoes = it->'refs' where id = (it->>'linha_id')::uuid and status = 'pendente';
        v_sug := v_sug + 1;
      end;
    elsif jsonb_array_length(coalesce(it->'sugestoes', '[]')) > 0 then
      update extrato_linhas set sugestoes = it->'sugestoes' where id = (it->>'linha_id')::uuid and status = 'pendente';
      v_sug := v_sug + 1;
    else
      update extrato_linhas set sugestoes = '[]' where id = (it->>'linha_id')::uuid and status = 'pendente';
    end if;
    if jsonb_array_length(coalesce(it->'alertas', '[]')) > 0 then
      update extrato_linhas set alertas = array(select jsonb_array_elements_text(it->'alertas')),
             alerta_status = case when alerta_status = 'nenhum' then 'aberto' else alerta_status end
       where id = (it->>'linha_id')::uuid and status = 'pendente';
      v_ale := v_ale + 1;
    end if;
  end loop;
  return jsonb_build_object('vinculadas', v_vinc, 'sugeridas', v_sug, 'alertas', v_ale);
end $$;
revoke all on function public.aplicar_analise_extrato(jsonb) from public, anon;
grant execute on function public.aplicar_analise_extrato(jsonb) to authenticated;

-- 8. Lançamento ou recebimento apagado: o vínculo some e a linha volta a pendente (nada fica conferido com o que não existe).
create or replace function public.extrato_solta_vinculo() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_linhas uuid[];
begin
  perform set_config('makercusto.extrato_funcao', '1', true);
  with apagados as (delete from extrato_vinculos where origem = tg_argv[0] and origem_id = old.id returning linha_id)
  select array_agg(linha_id) into v_linhas from apagados;
  if v_linhas is not null then
    delete from extrato_vinculos where linha_id = any(v_linhas); -- grupo (fatura): solta a linha inteira
    update extrato_linhas set status = 'pendente', vinculo_tipo = null, vinculo_confianca = null, revisado_em = now() where id = any(v_linhas);
  end if;
  return old;
end $$;
create trigger lancamentos_solta_extrato after delete on public.lancamentos for each row execute function public.extrato_solta_vinculo('lancamento');
create trigger recebimentos_solta_extrato after delete on public.pedido_recebimentos for each row execute function public.extrato_solta_vinculo('recebimento');
-- Lançamento ou recebimento alterado no valor, na conta, na data ou de volta para "a pagar": o vínculo também solta.
create trigger lancamentos_muda_extrato after update of valor_centavos, conta_fin_id, pago_com_id, data, a_pagar, tipo on public.lancamentos for each row
  when (old.valor_centavos is distinct from new.valor_centavos or old.conta_fin_id is distinct from new.conta_fin_id or old.pago_com_id is distinct from new.pago_com_id
        or old.data is distinct from new.data or old.a_pagar is distinct from new.a_pagar or old.tipo is distinct from new.tipo)
  execute function public.extrato_solta_vinculo('lancamento');
create trigger recebimentos_muda_extrato after update of valor_centavos, conta_fin_id, data on public.pedido_recebimentos for each row
  when (old.valor_centavos is distinct from new.valor_centavos or old.conta_fin_id is distinct from new.conta_fin_id or old.data is distinct from new.data)
  execute function public.extrato_solta_vinculo('recebimento');
