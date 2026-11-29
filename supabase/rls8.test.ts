// Clientes, pedidos e produtos prontos, em Postgres local (PGlite).
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const A = '00000000-0000-0000-0000-00000000000a'
const B = '00000000-0000-0000-0000-00000000000b'
let db: PGlite
const mig = (f: string) => readFileSync(new URL(`./migrations/${f}`, import.meta.url), 'utf8')
const rejects = async (p: Promise<unknown>) => { try { await p } catch { return true } return false }
const como = async (u: string) => { await db.exec('reset role'); await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [u]); await db.exec('set role authenticated') }
const itens = `'[{"nome":"Chaveiro","qtd":2,"precoCents":1500,"custoCents":400}]'`

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated; grant usage on schema public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    insert into auth.users values ('${A}'), ('${B}');
  `)
  for (const f of ['20261127150000_filamentos_produtos_impressoras.sql', '20261128140000_preferencias_status_rolo.sql', '20261129200000_producoes.sql', '20261129210000_clientes_pedidos_prontos.sql', '20261129230000_canais.sql', '20261129240000_consignacoes.sql']) await db.exec(mig(f))
})

describe('clientes, pedidos e produtos prontos', () => {
  it('pedido com cliente: grava, número único por pessoa, e cliente apagado deixa o nome no pedido', async () => {
    await como(A)
    const c = (await db.query<{ id: string }>(`insert into public.clientes (nome, telefone) values ('Ana', '43999990000') returning id`)).rows[0].id
    await db.exec(`insert into public.pedidos (numero, cliente_id, cliente_nome, data, entrega, itens) values (1, '${c}', 'Ana', '2026-11-29', '2026-12-05', ${itens})`)
    expect(await rejects(db.exec(`insert into public.pedidos (numero, cliente_nome, data, itens) values (1, 'Bia', '2026-11-29', ${itens})`))).toBe(true)
    await db.exec(`delete from public.clientes where id = '${c}'`)
    expect((await db.query<{ cliente_id: string | null; cliente_nome: string }>('select cliente_id, cliente_nome from public.pedidos')).rows).toEqual([{ cliente_id: null, cliente_nome: 'Ana' }])
  })
  it('recusa pedido sem itens, status inválido e entrega antes do pedido', async () => {
    await como(A)
    expect(await rejects(db.exec(`insert into public.pedidos (numero, cliente_nome, data, itens) values (2, 'X', '2026-11-29', '[]')`))).toBe(true)
    expect(await rejects(db.exec(`insert into public.pedidos (numero, cliente_nome, data, itens, status) values (3, 'X', '2026-11-29', ${itens}, 'talvez')`))).toBe(true)
    expect(await rejects(db.exec(`insert into public.pedidos (numero, cliente_nome, data, entrega, itens) values (4, 'X', '2026-11-29', '2026-11-01', ${itens})`))).toBe(true)
  })
  it('produto pronto com nome único por pessoa (sem diferença de maiúscula) e cada um vê só o seu', async () => {
    await como(A)
    await db.exec(`insert into public.produtos_prontos (nome, qtd, custo_centavos, preco_centavos) values ('Chaveiro', 10, 400, 1500)`)
    expect(await rejects(db.exec(`insert into public.produtos_prontos (nome, qtd, custo_centavos, preco_centavos) values ('CHAVEIRO', 1, 0, 0)`))).toBe(true)
    await como(B)
    expect((await db.query('select * from public.produtos_prontos')).rows.length).toBe(0)
    expect((await db.query('select * from public.pedidos')).rows.length).toBe(0)
    await db.exec(`insert into public.produtos_prontos (nome, qtd, custo_centavos, preco_centavos) values ('Chaveiro', 1, 0, 0)`)
    expect(await rejects(db.exec(`insert into public.pedidos (user_id, numero, cliente_nome, data, itens) values ('${A}', 9, 'X', '2026-11-29', ${itens})`))).toBe(true)
  })
  it('temas novos aceitos e extras da produção', async () => {
    await como(A)
    await db.exec(`insert into public.preferencias (tema) values ('contraste')`)
    expect(await rejects(db.exec(`update public.preferencias set tema = 'roxo'`))).toBe(true)
    await db.exec(`insert into public.producoes (nome, qtd, extras) values ('X', 1, '{"pronto":{"nome":"X","qtd":1}}')`)
    expect(await rejects(db.exec(`insert into public.producoes (nome, qtd, extras) values ('X', 1, '[]')`))).toBe(true)
  })
})

describe('canais de venda', () => {
  it('canal com regra em JSON, pedido com canal e taxas, imposto na conta', async () => {
    await como(A)
    await db.exec(`insert into public.canais (nome, tipo, regra) values ('Shopee', 'marketplace', '{"faixas":[{"ateCents":null,"pct":14,"fixaCents":2600,"freteCents":0}]}')`)
    expect(await rejects(db.exec(`insert into public.canais (nome, tipo, regra) values ('X', 'feira', '{"faixas":[]}')`))).toBe(true)
    expect(await rejects(db.exec(`insert into public.canais (nome, tipo, regra) values ('X', 'loja', '{}')`))).toBe(true)
    await db.exec(`insert into public.pedidos (numero, cliente_nome, data, itens, canal_nome, origem, taxa_centavos) values (50, 'Ana', '2026-11-29', ${itens}, 'Shopee', '', 1050)`)
    expect(await rejects(db.exec(`update public.pedidos set taxa_centavos = -1 where numero = 50`))).toBe(true)
    await db.exec(`update public.preferencias set imposto = '{"regime":"simples","pct":6}'`)
    await como(B)
    expect((await db.query('select * from public.canais')).rows.length).toBe(0)
  })
})

describe('consignações', () => {
  const it2 = `'[{"nome":"Chaveiro","qtd":10,"precoCents":1500,"custoCents":400,"vendidas":0,"devolvidas":0}]'`
  it('grava remessa, recusa acerto antes da entrega e status inválido, e cada um vê só as suas', async () => {
    await como(A)
    await db.exec(`insert into public.consignacoes (numero, canal_nome, data, acerto_em, itens) values (1, 'Loja Da Ana', '2026-11-01', '2026-12-01', ${it2})`)
    expect(await rejects(db.exec(`insert into public.consignacoes (numero, canal_nome, data, acerto_em, itens) values (2, 'X', '2026-11-01', '2026-10-01', ${it2})`))).toBe(true)
    expect(await rejects(db.exec(`insert into public.consignacoes (numero, canal_nome, data, acerto_em, itens, status) values (3, 'X', '2026-11-01', '2026-12-01', ${it2}, 'vendida')`))).toBe(true)
    expect(await rejects(db.exec(`insert into public.consignacoes (numero, canal_nome, data, acerto_em, itens) values (1, 'X', '2026-11-01', '2026-12-01', ${it2})`))).toBe(true)
    await como(B)
    expect((await db.query('select * from public.consignacoes')).rows.length).toBe(0)
  })
})
