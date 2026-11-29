// Migração do consumo do rolo, em Postgres local (PGlite).
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const A = '00000000-0000-0000-0000-00000000000a'
let db: PGlite
const mig = (f: string) => readFileSync(new URL(`./migrations/${f}`, import.meta.url), 'utf8')
const rejects = async (p: Promise<unknown>) => { try { await p } catch { return true } return false }

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated; grant usage on schema public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    insert into auth.users values ('${A}');
  `)
  await db.exec(mig('20261127150000_filamentos_produtos_impressoras.sql'))
  await db.exec(mig('20261128140000_preferencias_status_rolo.sql'))
  await db.exec(mig('20261129140000_consumo_rolo.sql'))
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [A]); await db.exec('set role authenticated')
})

describe('consumo do rolo', () => {
  it('começa em zero, aceita desconto e recusa valor negativo', async () => {
    await db.exec(`insert into public.filamentos (nome, fornecedor, material, cor, preco_centavos, peso_g, comprado_em) values ('PLA Preto 001', '', 'PLA', 'Preto', 8000, 1000, '2026-11-01')`)
    expect(Number((await db.query<{ c: number }>('select consumido_g c from public.filamentos')).rows[0].c)).toBe(0)
    await db.exec(`update public.filamentos set consumido_g = 250, status = 'em_uso'`)
    expect(Number((await db.query<{ c: number }>('select consumido_g c from public.filamentos')).rows[0].c)).toBe(250)
    expect(await rejects(db.exec(`update public.filamentos set consumido_g = -1`))).toBe(true)
  })
})
