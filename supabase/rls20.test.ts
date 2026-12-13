// Período de lançamento e limites por dia (13/12/2026). Postgres local (PGlite).
import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const A = '00000000-0000-0000-0000-00000000000a'
const B = '00000000-0000-0000-0000-00000000000b'
let db: PGlite
const rejects = async (p: Promise<unknown>) => { try { await p } catch { return true } return false }
const como = async (u: string) => { await db.exec('reset role'); await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [u]); await db.exec('set role authenticated') }
const admin = async () => { await db.exec('reset role') }
const plano = async (u: string) => { await admin(); return (await db.query<{ p: string }>(`select public.plano_efetivo('${u}') as p`)).rows[0].p }
const usar = async (r: string, q = 1) => (await db.query<{ permitido: boolean; usados: number; limite: number | null; plano: string }>(`select * from public.usar_recurso('${r}', ${q})`)).rows[0]
const lancamento = async (ate: string | null) => { await admin(); await db.exec(ate ? `insert into public.config_sistema (chave, valor) values ('periodo_lancamento', '{"ate": "${ate}"}') on conflict (chave) do update set valor = excluded.valor` : `delete from public.config_sistema where chave = 'periodo_lancamento'`) }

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
  await admin()
  await db.exec(`insert into public.assinaturas (user_id, teste_ate) values ('${A}', now() - interval '1 day'), ('${B}', now() - interval '1 day')`)
})

describe('período de lançamento', () => {
  it('até a data, toda conta é Pro; depois, volta a regra de sempre', async () => {
    await lancamento('2999-12-31')
    expect(await plano(A)).toBe('pro')
    await lancamento('2000-01-01')
    expect(await plano(A)).toBe('gratis')
    await lancamento(null)
    expect(await plano(A)).toBe('gratis')
  })
  it('no lançamento, o que era só do Pro entra', async () => {
    await lancamento('2999-12-31'); await como(A)
    await db.exec(`insert into public.clientes (nome) values ('Ana')`)
  })
  it('só o dono muda a data', async () => {
    await como(B)
    await db.exec(`update public.config_sistema set valor = '{"ate": "2000-01-01"}' where chave = 'periodo_lancamento'`)
    expect(await plano(B)).toBe('pro')
  })
})

describe('limites por dia', () => {
  it('Grátis: 3 do Personalizador por dia; a 4ª não conta', async () => {
    await lancamento(null); await como(A)
    expect(await usar('personalizador')).toMatchObject({ permitido: true, usados: 1, limite: 3, plano: 'gratis' })
    expect(await usar('personalizador', 2)).toMatchObject({ permitido: true, usados: 3 })
    expect(await usar('personalizador')).toMatchObject({ permitido: false, usados: 3, limite: 3 })
    expect(await usar('anuncio')).toMatchObject({ permitido: true, usados: 1, limite: 5 })
    expect((await db.query('select * from public.meu_uso_hoje() order by recurso')).rows).toEqual([
      { recurso: 'anuncio', usados: 1, limite: 5, plano: 'gratis' }, { recurso: 'gcode', usados: 0, limite: 3, plano: 'gratis' }, { recurso: 'personalizador', usados: 3, limite: 3, plano: 'gratis' }])
  })
  it('Pro (ou lançamento): sem limite', async () => {
    await lancamento('2999-12-31'); await como(A)
    expect(await usar('personalizador', 50)).toMatchObject({ permitido: true, limite: null, plano: 'pro' })
  })
  it('ninguém escreve direto no contador nem vê o dos outros', async () => {
    await como(B)
    expect(await rejects(db.exec(`insert into public.uso_diario (recurso, dia, qtd) values ('gcode', current_date, 0)`))).toBe(true)
    expect(await rejects(db.exec(`update public.uso_diario set qtd = 0`))).toBe(true)
    expect((await db.query('select * from public.uso_diario')).rows).toHaveLength(0)
    expect(await rejects(db.query(`select * from public.usar_recurso('outro')`))).toBe(true)
  })
})
