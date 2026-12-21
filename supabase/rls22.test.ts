// Laboratório (21/12/2026): só o dono e quem ele liberar entram; a liberação não dá a Área administrativa.
import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const DONO = '00000000-0000-0000-0000-00000000000a'
const SOCIO = '00000000-0000-0000-0000-00000000000b'
const OUTRO = '00000000-0000-0000-0000-00000000000c'
let db: PGlite
const rejects = async (p: Promise<unknown>) => { try { await p } catch { return true } return false }
const como = async (u: string | null) => {
  await db.exec('reset role')
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [u ?? ''])
  await db.exec(u ? 'set role authenticated' : 'set role anon')
}
const sim = async (f: string) => (await db.query<{ r: boolean }>(`select public.${f}() as r`)).rows[0].r

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; create table auth.users (id uuid primary key, email text, created_at timestamptz not null default now());
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated; grant usage on schema public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    insert into auth.users (id, email) values ('${DONO}', 'dono@x.com'), ('${SOCIO}', 'socio@x.com'), ('${OUTRO}', 'outro@x.com');
  `)
  const dir = new URL('./migrations/', import.meta.url)
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'))
  await db.exec('reset role')
  await db.exec(`insert into public.assinaturas (user_id, plano, origem) values ('${DONO}', 'pro', 'dono')
    on conflict (user_id) do update set plano = 'pro', origem = 'dono'; insert into public.lab_acesso (user_id) values ('${SOCIO}');`)
})

describe('Laboratório', () => {
  it('dono e liberado entram; os outros não', async () => {
    await como(DONO); expect(await sim('acesso_lab')).toBe(true)
    await como(SOCIO); expect(await sim('acesso_lab')).toBe(true)
    await como(OUTRO); expect(await sim('acesso_lab')).toBe(false)
  })
  it('liberado não vira administrador', async () => {
    await como(SOCIO)
    expect(await sim('sou_dono')).toBe(false)
    expect(await rejects(db.query('select * from public.admin_usuarios()'))).toBe(true)
  })
  it('ninguém lê a lista, se libera sozinho nem consulta sem conta', async () => {
    await como(OUTRO)
    expect(await rejects(db.query('select * from public.lab_acesso'))).toBe(true)
    expect(await rejects(db.query(`insert into public.lab_acesso (user_id) values ('${OUTRO}')`))).toBe(true)
    await como(null)
    expect(await rejects(db.query('select public.acesso_lab()'))).toBe(true)
  })
})
