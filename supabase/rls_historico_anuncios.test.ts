// Histórico de anúncios (27/12/2026). Postgres local (PGlite).
import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const A = '00000000-0000-0000-0000-00000000000a'
const B = '00000000-0000-0000-0000-00000000000b'
let db: PGlite
const rejects = async (p: Promise<unknown>) => { try { await p } catch { return true } return false }
const como = async (u: string) => { await db.exec('reset role'); await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [u]); await db.exec('set role authenticated') }
const criar = (extra = '', valores = '') => db.exec(`insert into public.anuncios_publicados (produto, canal, publicado_em, titulo${extra}) values ('Ovo', 'Shopee', '2026-12-27', 'Porta cascas'${valores})`)
const quantos = async () => (await db.query('select id from public.anuncios_publicados')).rows.length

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

describe('histórico de anúncios', () => {
  it('cada oficina só vê e muda o seu', async () => {
    await como(A); await criar(); await criar()
    await como(B)
    expect(await quantos()).toBe(0)
    await db.exec(`update public.anuncios_publicados set nota = 'x'; delete from public.anuncios_publicados`)
    expect(await rejects(criar(', user_id', `, '${A}'`))).toBe(true)
    await como(A)
    expect(await quantos()).toBe(2)
    expect((await db.query(`select id from public.anuncios_publicados where nota = 'x'`)).rows).toEqual([])
  })
  it('recusa avaliação e link inválidos, e quem não tem conta', async () => {
    await como(A)
    expect(await rejects(criar(', avaliacao', `, 'otimo'`))).toBe(true)
    expect(await rejects(criar(', link', `, 'javascript:alert(1)'`))).toBe(true)
    await db.exec('reset role; set role anon')
    expect(await rejects(quantos())).toBe(true)
  })
})
