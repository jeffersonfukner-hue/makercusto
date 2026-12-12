// Notas rápidas: cada pessoa vê e muda só as suas (nem o sócio da equipe vê), no máximo 20. Postgres local (PGlite).
import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const A = '00000000-0000-0000-0000-00000000000a'
const B = '00000000-0000-0000-0000-00000000000b'
let db: PGlite
const rejects = async (p: Promise<unknown>) => { try { await p } catch { return true } return false }
const como = async (u: string) => { await db.exec('reset role'); await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [u]); await db.exec('set role authenticated') }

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

describe('notas rápidas no banco', () => {
  it('cada um vê e muda só as suas', async () => {
    await como(A)
    await db.exec(`insert into public.notas (id, texto) values ('11111111-1111-1111-1111-111111111111', 'ligar para o Jean')`)
    await como(B)
    expect((await db.query('select * from public.notas')).rows).toHaveLength(0)
    await db.exec(`update public.notas set texto = 'invadi'`)
    await db.exec(`delete from public.notas`)
    expect(await rejects(db.exec(`insert into public.notas (user_id, texto) values ('${A}', 'x')`))).toBe(true)
    await como(A)
    expect((await db.query('select texto from public.notas')).rows).toEqual([{ texto: 'ligar para o Jean' }])
  })
  it('recusa texto acima de 5.000 caracteres', async () => {
    await como(A)
    expect(await rejects(db.exec(`update public.notas set texto = repeat('a', 5001)`))).toBe(true)
  })
  it('no máximo 20 por pessoa', async () => {
    await como(A)
    for (let i = 0; i < 19; i++) await db.exec(`insert into public.notas (texto) values ('nota ${i}')`)
    expect(await rejects(db.exec(`insert into public.notas (texto) values ('21ª')`))).toBe(true)
    await como(B)
    await db.exec(`insert into public.notas (texto) values ('do B')`)
  })
})
