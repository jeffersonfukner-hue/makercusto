-- MakerCusto: área administrativa (plano aprovado pelo dono em 07/12/2026, docs/PLANO_ADMIN.md).
-- config_sistema: valores que o dono muda na hora (todos leem; só o dono grava).
-- tickets: pedidos de ajuda (a pessoa vê os seus; o dono vê e responde todos).
-- eventos: registro de uso enxuto (cada um grava os seus; só o dono lê, pelos resumos).
-- Depende de sou_dono() (20261130140000_qa_dono.sql) e assinaturas (20261130100000_planos.sql).

-- Configurações ---------------------------------------------------------------------------------
create table public.config_sistema (
  chave text primary key check (chave ~ '^[a-z_]{2,40}$'),
  valor jsonb not null,
  atualizado_em timestamptz not null default now()
);
alter table public.config_sistema enable row level security;
revoke all on public.config_sistema from anon, authenticated;
grant select on public.config_sistema to anon, authenticated;
grant insert, update, delete on public.config_sistema to authenticated;
create policy "todos leem" on public.config_sistema for select to anon, authenticated using (true);
create policy "dono grava" on public.config_sistema for insert to authenticated with check ((select public.sou_dono()) and pg_column_size(valor) <= 4000);
create policy "dono altera" on public.config_sistema for update to authenticated using ((select public.sou_dono())) with check ((select public.sou_dono()) and pg_column_size(valor) <= 4000);
create policy "dono apaga" on public.config_sistema for delete to authenticated using ((select public.sou_dono()));
insert into public.config_sistema (chave, valor) values
  ('whatsapp_suporte', '"5543998650196"'),
  ('aviso', '{"texto": "", "ate": null}'),
  ('ativacao', '"produto_salvo"');

-- Tickets ---------------------------------------------------------------------------------------
create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  email text check (char_length(email) <= 200),
  texto text not null check (char_length(texto) between 3 and 2000),
  tela text check (char_length(tela) <= 120),
  versao text check (char_length(versao) <= 60),
  aparelho text check (char_length(aparelho) <= 120),
  status text not null default 'aberto' check (status in ('aberto', 'respondendo', 'resolvido')),
  nota text check (char_length(nota) <= 1000), -- anotação do dono
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index tickets_status_idx on public.tickets (status, criado_em desc);
alter table public.tickets enable row level security;
revoke all on public.tickets from anon, authenticated;
grant select, insert on public.tickets to authenticated;
grant update (status, nota, atualizado_em) on public.tickets to authenticated;
create policy "ver os proprios ou dono" on public.tickets for select to authenticated using (user_id = (select auth.uid()) or (select public.sou_dono()));
create policy "criar o proprio" on public.tickets for insert to authenticated with check (user_id = (select auth.uid()) and status = 'aberto' and nota is null);
create policy "dono altera" on public.tickets for update to authenticated using ((select public.sou_dono())) with check ((select public.sou_dono()));
-- Até 20 pedidos de ajuda por pessoa por dia (evita enxurrada).
create function public.tickets_limite() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.tickets t where t.user_id = new.user_id and t.criado_em > now() - interval '1 day') >= 20 then
    raise exception 'Limite de pedidos de ajuda por dia atingido. Use o WhatsApp do suporte.';
  end if;
  return new;
end $$;
create trigger tickets_limite before insert on public.tickets for each row execute function public.tickets_limite();
revoke all on function public.tickets_limite() from public, anon, authenticated; -- função de gatilho: ninguém chama direto

-- Registro de uso -------------------------------------------------------------------------------
create table public.eventos (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  evento text not null check (evento in ('entrou', 'tela', 'produto_salvo', 'pedido_criado', 'producao_registrada', 'extrato_importado',
    'movimento_lancado', 'dica_aberta', 'ajuda_pedida', 'erro_salvar', 'calculou')),
  tela text check (char_length(tela) <= 40),
  versao text check (char_length(versao) <= 60),
  criado_em timestamptz not null default now()
);
create index eventos_user_idx on public.eventos (user_id, criado_em desc);
create index eventos_data_idx on public.eventos (criado_em desc, evento);
alter table public.eventos enable row level security;
revoke all on public.eventos from anon, authenticated;
grant insert on public.eventos to authenticated;
create policy "grava o proprio" on public.eventos for insert to authenticated with check (user_id = (select auth.uid()));
-- Sem select: o dono lê só pelos resumos abaixo.

-- Resumo da semana para o painel de decisão (só o dono) ------------------------------------------
create function public.admin_resumo(p_semanas int default 8) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  semanas int := least(greatest(coalesce(p_semanas, 8), 2), 26);
  ativ text := coalesce((select c.valor #>> '{}' from public.config_sistema c where c.chave = 'ativacao'), 'produto_salvo');
  out jsonb;
begin
  if not public.sou_dono() then raise exception 'Só o administrador.'; end if;
  with sem as (
    select generate_series(date_trunc('week', now()) - make_interval(weeks => semanas - 1), date_trunc('week', now()), interval '1 week') as ini
  ),
  usuarios as (select u.id, u.created_at from auth.users u),
  por_semana as (
    select s.ini,
      (select count(*) from usuarios u where u.created_at >= s.ini and u.created_at < s.ini + interval '1 week') as cadastros,
      (select count(distinct e.user_id) from public.eventos e where e.criado_em >= s.ini and e.criado_em < s.ini + interval '1 week') as ativos,
      (select count(*) from usuarios u where u.created_at >= s.ini and u.created_at < s.ini + interval '1 week'
        and exists (select 1 from public.eventos e where e.user_id = u.id and e.evento = ativ and e.criado_em < u.created_at + interval '7 days')) as ativaram,
      (select count(*) from usuarios u where u.created_at >= s.ini and u.created_at < s.ini + interval '1 week'
        and exists (select 1 from public.eventos e where e.user_id = u.id and e.criado_em >= s.ini + interval '1 week' and e.criado_em < s.ini + interval '2 weeks')) as voltaram_s2,
      (select count(*) from usuarios u where u.created_at >= s.ini and u.created_at < s.ini + interval '1 week'
        and exists (select 1 from public.eventos e where e.user_id = u.id and e.criado_em >= s.ini + interval '3 weeks' and e.criado_em < s.ini + interval '4 weeks')) as voltaram_s4,
      (select count(*) from public.eventos e where e.evento = 'erro_salvar' and e.criado_em >= s.ini and e.criado_em < s.ini + interval '1 week') as erros
    from sem s
  ),
  ativos7 as (select distinct e.user_id from public.eventos e where e.criado_em > now() - interval '7 days'),
  areas as (
    select e.tela, count(distinct e.user_id) as pessoas from public.eventos e
    where e.evento = 'tela' and e.criado_em > now() - interval '7 days' and e.tela is not null group by e.tela
  ),
  acoes as (
    select e.evento, count(*) as vezes, count(distinct e.user_id) as pessoas from public.eventos e
    where e.evento not in ('tela', 'entrou') and e.criado_em > now() - interval '7 days' group by e.evento
  ),
  versoes as (
    select v.versao, count(*) as pessoas from (
      select distinct on (e.user_id) e.user_id, e.versao from public.eventos e
      where e.criado_em > now() - interval '14 days' and e.versao is not null order by e.user_id, e.criado_em desc
    ) v group by v.versao
  )
  select jsonb_build_object(
    'ativacao', ativ,
    'total_usuarios', (select count(*) from usuarios),
    'ativos_7d', (select count(*) from ativos7),
    'semanas', (select coalesce(jsonb_agg(jsonb_build_object('ini', p.ini::date, 'cadastros', p.cadastros, 'ativos', p.ativos, 'ativaram', p.ativaram,
      'voltaram_s2', p.voltaram_s2, 'voltaram_s4', p.voltaram_s4, 'erros', p.erros) order by p.ini), '[]') from por_semana p),
    'areas', (select coalesce(jsonb_agg(jsonb_build_object('tela', a.tela, 'pessoas', a.pessoas) order by a.pessoas desc), '[]') from areas a),
    'acoes', (select coalesce(jsonb_agg(jsonb_build_object('evento', a.evento, 'vezes', a.vezes, 'pessoas', a.pessoas) order by a.pessoas desc), '[]') from acoes a),
    'versoes', (select coalesce(jsonb_agg(jsonb_build_object('versao', v.versao, 'pessoas', v.pessoas) order by v.versao desc), '[]') from versoes v),
    'planos', (select coalesce(jsonb_object_agg(x.plano, x.n), '{}') from (select a.plano, count(*) n from public.assinaturas a group by a.plano) x),
    'tickets_abertos', (select count(*) from public.tickets t where t.status <> 'resolvido')
  ) into out;
  return out;
end $$;
revoke all on function public.admin_resumo(int) from public, anon;
grant execute on function public.admin_resumo(int) to authenticated;

-- Lista de usuários (só o dono) -----------------------------------------------------------------
create function public.admin_usuarios() returns table (
  user_id uuid, email text, criado_em timestamptz, ultimo_uso timestamptz, plano text, origem text, areas text[], acoes_30d bigint
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.sou_dono() then raise exception 'Só o administrador.'; end if;
  return query
  select u.id, u.email::text, u.created_at,
    (select max(e.criado_em) from public.eventos e where e.user_id = u.id),
    coalesce(a.plano, 'gratis'), coalesce(a.origem, ''),
    coalesce((select array_agg(distinct e.tela order by e.tela) from public.eventos e where e.user_id = u.id and e.evento = 'tela' and e.criado_em > now() - interval '30 days' and e.tela is not null), '{}'),
    (select count(*) from public.eventos e where e.user_id = u.id and e.evento not in ('tela', 'entrou') and e.criado_em > now() - interval '30 days')
  from auth.users u left join public.assinaturas a on a.user_id = u.id
  order by 4 desc nulls last, u.created_at desc
  limit 2000;
end $$;
revoke all on function public.admin_usuarios() from public, anon;
grant execute on function public.admin_usuarios() to authenticated;
