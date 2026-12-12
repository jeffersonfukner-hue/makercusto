// Lançamento detalhado (12/12/2026): forma, quem pagou ou recebeu, CPF/CNPJ e ligação com o cliente ou fornecedor, só os da própria pessoa.
import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const A = '00000000-0000-0000-0000-00000000000a'
const B = '00000000-0000-0000-0000-00000000000b'
let db: PGlite
const rejects = async (p: Promise<unknown>) => { try { await p } catch { return true } return false }
const como = async (u: string) => { await db.exec('reset role'); await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [u]); await db.exec('set role authenticated') }
let n = 0
const pagar = async (u: string) => { await db.exec('reset role'); await db.query('select public.aplicar_evento_cobranca($1, $2, $3, $4, $5, $6, $7)', [`e${++n}`, 'pago', u, 'pro', new Date(Date.now() + 30 * 864e5).toISOString(), 'cartao', 'sub']) }
const lanc = (cols: string, vals: string) => `insert into public.lancamentos (data, tipo, categoria, valor_centavos${cols}) values ('2026-12-10', 'receita', 'Venda', 192000${vals})`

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
  await pagar(A); await pagar(B)
})

describe('lançamento detalhado', () => {
  it('grava forma, quem e CNPJ; recusa forma e documento fora do formato', async () => {
    await como(A)
    await db.exec(lanc(', forma, contraparte, documento', `, 'pix', 'NEW COMPANY LTDA', '53002246000169'`))
    expect((await db.query<{ forma: string }>(`select forma from public.lancamentos`)).rows[0].forma).toBe('pix')
    expect(await rejects(db.exec(lanc(', forma', `, 'cheque-voador'`)))).toBe(true)
    expect(await rejects(db.exec(lanc(', documento', `, '53.002.246/0001-69'`)))).toBe(true)
    expect(await rejects(db.exec(lanc(', documento', `, '123'`)))).toBe(true)
  })
  it('liga ao próprio cliente; não liga ao cliente de outra pessoa', async () => {
    await como(B)
    const cb = (await db.query<{ id: string }>(`insert into public.clientes (nome) values ('Cliente da B') returning id`)).rows[0].id
    await como(A)
    const ca = (await db.query<{ id: string }>(`insert into public.clientes (nome) values ('Cliente da A') returning id`)).rows[0].id
    await db.exec(lanc(', cliente_id', `, '${ca}'`))
    expect(await rejects(db.exec(lanc(', cliente_id', `, '${cb}'`)))).toBe(true)
    const fb = await (async () => { await como(B); return (await db.query<{ id: string }>(`insert into public.fornecedores (nome) values ('Loja da B') returning id`)).rows[0].id })()
    await como(A)
    expect(await rejects(db.exec(lanc(', fornecedor_id', `, '${fb}'`)))).toBe(true)
  })
})
