// Planos: teste de 7 dias no Comunidade, limites do Grátis e recursos por plano, em Postgres local (PGlite).
import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const A = '00000000-0000-0000-0000-00000000000a'
const B = '00000000-0000-0000-0000-00000000000b'
let db: PGlite
const rejects = async (p: Promise<unknown>) => { try { await p } catch { return true } return false }
const como = async (u: string) => { await db.exec('reset role'); await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [u]); await db.exec('set role authenticated') }
const admin = async () => { await db.exec('reset role') }
const fil = (n: number) => `insert into public.filamentos (nome, fornecedor, material, cor, preco_centavos, peso_g, comprado_em) values ('PLA ${n}', '', 'PLA', 'Preto', 8000, 1000, '2026-11-01')`
const prod = (nome: string) => `insert into public.produtos (nome, entrada) values ('${nome}', '{}')`

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated; grant usage on schema public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    insert into auth.users values ('${A}'), ('${B}');
  `)
  const dir = new URL('./migrations/', import.meta.url)
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'))
  // Estes testes são das regras depois do período de lançamento (13/12/2026): sem a data, vale a regra de sempre.
  await db.exec(`delete from public.config_sistema where chave = 'periodo_lancamento'`)
})

describe('planos', () => {
  it('conta nova ganha 7 dias de Comunidade (Pro só pago); a pessoa não muda o próprio plano', async () => {
    await como(A)
    const r = (await db.query<{ plano: string; efetivo: string }>('select plano, efetivo from public.minha_assinatura()')).rows[0]
    expect(r).toEqual({ plano: 'gratis', efetivo: 'comunidade' })
    const dias = (await db.query<{ d: number }>(`select round(extract(epoch from teste_ate - now()) / 86400)::int as d from public.minha_assinatura()`)).rows[0].d
    expect(dias).toBe(7)
    expect(await rejects(db.exec(`insert into public.clientes (nome) values ('Ana')`))).toBe(true) // Pro não entra no teste
    await db.exec(`insert into public.insumos (nome, qtd, custo_centavos) values ('Argola', 1, 10)`) // Comunidade entra
    expect(await rejects(db.exec(`update public.assinaturas set plano = 'pro'`))).toBe(true)
    expect(await rejects(db.exec(`insert into public.assinaturas (user_id, plano) values ('${A}', 'pro')`))).toBe(true)
    expect(await rejects(db.query('select public.plano_efetivo($1)', [A]))).toBe(true)
  })
  it('Grátis (teste acabou): 10 produtos por nome, versão nova entra, 5 rolos, 1 impressora, sem estoque e sem pedidos', async () => {
    await admin(); await db.exec(`update public.assinaturas set teste_ate = now() - interval '1 day' where user_id = '${A}'`)
    await como(A)
    for (let i = 0; i < 10; i++) await db.exec(prod(`P${i}`))
    expect(await rejects(db.exec(prod('P10')))).toBe(true)
    await db.exec(prod('p3 ')) // versão nova do mesmo nome
    for (let i = 0; i < 5; i++) await db.exec(fil(i))
    expect(await rejects(db.exec(fil(5)))).toBe(true)
    await db.exec(`insert into public.impressoras (nome, dados) values ('A1', '{}')`)
    expect(await rejects(db.exec(`insert into public.impressoras (nome, dados) values ('A2', '{}')`))).toBe(true)
    expect(await rejects(db.exec(`insert into public.insumos (nome, qtd, custo_centavos) values ('Argola', 1, 10)`))).toBe(true)
    expect(await rejects(db.exec(`insert into public.clientes (nome) values ('Ana')`))).toBe(true)
  })
  it('Comunidade: estoque sim, pedidos não; Pro: tudo', async () => {
    await admin(); await db.exec(`update public.assinaturas set plano = 'comunidade', valido_ate = now() + interval '30 days' where user_id = '${A}'`)
    await como(A)
    await db.exec(`insert into public.insumos (nome, qtd, custo_centavos) values ('Argola', 1, 10)`)
    await db.exec(prod('P20'))
    expect(await rejects(db.exec(`insert into public.clientes (nome) values ('Ana')`))).toBe(true)
    await admin(); await db.exec(`update public.assinaturas set plano = 'pro', valido_ate = null where user_id = '${A}'`)
    await como(A)
    await db.exec(`insert into public.clientes (nome) values ('Ana')`)
  })
  it('plano pago vencido (mais de 5 dias) volta ao Grátis', async () => {
    await como(B); await db.query('select * from public.minha_assinatura()')
    await admin(); await db.exec(`update public.assinaturas set plano = 'pro', valido_ate = now() - interval '6 days', teste_ate = null where user_id = '${B}'`)
    await como(B)
    expect((await db.query<{ efetivo: string }>('select efetivo from public.minha_assinatura()')).rows[0].efetivo).toBe('gratis')
  })
})
