// Fila de produção: só o Pro usa; cada pessoa vê só a sua; formatos conferidos. Postgres local (PGlite).
import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const A = '00000000-0000-0000-0000-00000000000a'
const B = '00000000-0000-0000-0000-00000000000b'
let db: PGlite
const rejects = async (p: Promise<unknown>) => { try { await p } catch { return true } return false }
const como = async (u: string) => { await db.exec('reset role'); await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [u]); await db.exec('set role authenticated') }
let n = 0
const pagar = async (u: string, plano: string) => { await db.exec('reset role'); await db.query('select public.aplicar_evento_cobranca($1, $2, $3, $4, $5, $6, $7)', [`e${++n}`, 'pago', u, plano, new Date(Date.now() + 30 * 864e5).toISOString(), 'cartao', 'sub']) }
const item = (extra = '') => `insert into public.fila (impressora_id, impressora, dia, produto, parte, impressoes${extra ? ', status' : ''}) values ('a1', 'Kobra X A1', '2026-12-05', 'Caneca', 'Base', 2${extra})`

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
})

describe('fila de produção no banco', () => {
  it('Comunidade não usa; Pro usa e vê só a sua', async () => {
    await pagar(A, 'pro'); await pagar(B, 'comunidade')
    await como(B)
    expect(await rejects(db.exec(item()))).toBe(true)
    await como(A)
    await db.exec(item()); await db.exec(`update public.fila set status = 'feito', descontos = '[{"id":"r1","g":10}]'`)
    expect((await db.query('select status from public.fila')).rows).toEqual([{ status: 'feito' }])
    await como(B)
    expect((await db.query('select * from public.fila')).rows).toHaveLength(0)
  })
  it('recusa impressões, status e cores inválidos', async () => {
    await como(A)
    expect(await rejects(db.exec(`insert into public.fila (impressora_id, impressora, dia, produto, parte, impressoes) values ('a1', 'A1', '2026-12-05', 'Caneca', 'Base', 0)`))).toBe(true)
    expect(await rejects(db.exec(item(`, 'quebrado'`)))).toBe(true)
    expect(await rejects(db.exec(`insert into public.fila (impressora_id, impressora, dia, produto, parte, impressoes, cores) values ('a1', 'A1', '2026-12-05', 'Caneca', 'Base', 1, '{}')`))).toBe(true)
  })
})
