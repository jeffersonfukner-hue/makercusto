// Controle financeiro: só o Pro lança; cada pessoa vê só o que é dela; formatos conferidos. Postgres local (PGlite).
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
const lanc = (extra = '') => `insert into public.lancamentos (data, tipo, categoria, valor_centavos${extra ? ', referente, conta_id' : ''}) values ('2026-12-10', 'despesa', 'Energia', 18000${extra})`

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

describe('financeiro no banco', () => {
  it('Comunidade não lança; Pro lança e vê só o seu', async () => {
    await pagar(A, 'pro'); await pagar(B, 'comunidade')
    await como(B)
    expect(await rejects(db.exec(lanc()))).toBe(true)
    expect(await rejects(db.exec(`insert into public.contas_fixas (nome, categoria, dia, desde) values ('Luz', 'Energia', 10, '2026-12')`))).toBe(true)
    await como(A)
    await db.exec(lanc()); await db.exec(lanc(`, '2026-12', 'conta-1'`))
    await db.exec(`insert into public.contas_fixas (nome, categoria, valor_centavos, dia, desde) values ('Luz', 'Energia', 18000, 10, '2026-12')`)
    expect((await db.query('select * from public.lancamentos')).rows).toHaveLength(2)
    await como(B)
    expect((await db.query('select * from public.lancamentos')).rows).toHaveLength(0)
    expect((await db.query('select * from public.contas_fixas')).rows).toHaveLength(0)
  })
  it('recusa valor zero, tipo, mês e dia inválidos', async () => {
    await como(A)
    expect(await rejects(db.exec(`insert into public.lancamentos (data, tipo, valor_centavos) values ('2026-12-10', 'despesa', 0)`))).toBe(true)
    expect(await rejects(db.exec(`insert into public.lancamentos (data, tipo, valor_centavos) values ('2026-12-10', 'presente', 10)`))).toBe(true)
    expect(await rejects(db.exec(lanc(`, '2026-13', 'x'`)))).toBe(true)
    expect(await rejects(db.exec(`insert into public.contas_fixas (nome, categoria, dia, desde) values ('X', 'Outros', 32, '2026-12')`))).toBe(true)
    expect(await rejects(db.exec(`insert into public.contas_fixas (nome, categoria, dia, desde) values ('X', 'Outros', 5, '12/2026')`))).toBe(true)
  })
})
