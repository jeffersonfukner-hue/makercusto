-- MakerCusto: clientes, pedidos e estoque de produtos prontos; baixa de insumos e prontos no histórico de produções;
-- dois temas novos (suave e contraste). Mesmas regras: RLS, cada pessoa só vê o que é dela, limite por pessoa.
-- Depende de 20261127150000 (limite_por_usuario), 20261128140000 (preferencias) e 20261129200000 (producoes).

create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 60),
  telefone text not null default '' check (char_length(telefone) <= 30),
  email text not null default '' check (char_length(email) <= 120),
  cidade text not null default '' check (char_length(cidade) <= 60),
  obs text not null default '' check (char_length(obs) <= 300),
  criado_em timestamptz not null default now()
);
create index clientes_user_idx on public.clientes (user_id, nome);

create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  numero integer not null check (numero >= 1),
  cliente_id uuid references public.clientes (id) on delete set null,
  cliente_nome text not null check (char_length(cliente_nome) between 1 and 60),
  data date not null,
  entrega date,
  status text not null default 'orcamento' check (status in ('orcamento', 'confirmado', 'producao', 'pronto', 'entregue', 'cancelado')),
  itens jsonb not null check (jsonb_typeof(itens) = 'array' and jsonb_array_length(itens) between 1 and 100),
  desconto_centavos integer not null default 0 check (desconto_centavos between 0 and 100000000),
  frete_centavos integer not null default 0 check (frete_centavos between 0 and 100000000),
  recebido_centavos integer not null default 0 check (recebido_centavos between 0 and 100000000),
  obs text not null default '' check (char_length(obs) <= 500),
  baixas jsonb not null default '[]' check (jsonb_typeof(baixas) = 'array'),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (user_id, numero),
  check (entrega is null or entrega >= data)
);
create index pedidos_user_idx on public.pedidos (user_id, status, entrega);

create table public.produtos_prontos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 60),
  qtd integer not null check (qtd between 0 and 1000000),
  minimo integer not null default 0 check (minimo between 0 and 1000000),
  custo_centavos integer not null check (custo_centavos between 0 and 100000000),
  preco_centavos integer not null check (preco_centavos between 0 and 100000000),
  criado_em timestamptz not null default now()
);
create unique index produtos_prontos_nome_idx on public.produtos_prontos (user_id, lower(nome));

create trigger clientes_limite before insert on public.clientes for each row execute function public.limite_por_usuario('500');
create trigger pedidos_limite before insert on public.pedidos for each row execute function public.limite_por_usuario('2000');
create trigger produtos_prontos_limite before insert on public.produtos_prontos for each row execute function public.limite_por_usuario('300');

do $$
declare t text;
begin
  foreach t in array array['clientes', 'pedidos', 'produtos_prontos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "ver os proprios" on public.%I for select to authenticated using (user_id = (select auth.uid()))', t);
    execute format('create policy "criar os proprios" on public.%I for insert to authenticated with check (user_id = (select auth.uid()))', t);
    execute format('create policy "alterar os proprios" on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('create policy "excluir os proprios" on public.%I for delete to authenticated using (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- Produção registrada também guarda o que saiu dos insumos e o que entrou nos prontos (para desfazer).
alter table public.producoes add column extras jsonb not null default '{}' check (jsonb_typeof(extras) = 'object');

-- Temas novos.
alter table public.preferencias drop constraint if exists preferencias_tema_check;
alter table public.preferencias add constraint preferencias_tema_check check (tema in ('normal', 'neon', 'corporativo', 'suave', 'contraste'));
