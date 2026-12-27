// Fotos dos anúncios (27/12/2026). Postgres local (PGlite) com um Storage de mentira, só com as colunas usadas nas regras.
import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const A = '00000000-0000-0000-0000-00000000000a'
const B = '00000000-0000-0000-0000-00000000000b'
let db: PGlite
const rejects = async (p: Promise<unknown>) => { try { await p } catch { return true } return false }
const como = async (u: string) => { await db.exec('reset role'); await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [u]); await db.exec('set role authenticated') }
const enviar = (nome: string, pasta = 'anuncios') => db.query('insert into storage.objects (bucket_id, name) values ($1, $2)', [pasta, nome])
const nomes = async () => (await db.query<{ name: string }>('select name from storage.objects order by name')).rows.map((r) => r.name)

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated; grant usage on schema public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    insert into auth.users values ('${A}'), ('${B}');
    create schema storage; grant usage on schema storage to anon, authenticated;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, unique (bucket_id, name));
    alter table storage.objects enable row level security;
    grant select, insert, update, delete on storage.objects to anon, authenticated;
  `)
  const dir = new URL('./migrations/', import.meta.url)
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'))
})

describe('fotos dos anúncios', () => {
  it('a pasta é privada e só aceita JPG pequeno', async () => {
    expect((await db.query('select public, file_size_limit::int as teto, allowed_mime_types as tipos from storage.buckets')).rows).toEqual([{ public: false, teto: 614400, tipos: ['image/jpeg'] }])
  })
  it('cada oficina só envia, vê e exclui as suas', async () => {
    await como(A); await enviar(`${A}/1.jpg`)
    expect(await rejects(enviar(`${B}/2.jpg`))).toBe(true)
    expect(await rejects(enviar(`${A}/3.jpg`, 'outra'))).toBe(true)
    await como(B)
    expect(await nomes()).toEqual([])
    await db.exec('delete from storage.objects')
    await como(A)
    expect(await nomes()).toEqual([`${A}/1.jpg`])
    await db.exec('delete from storage.objects')
    expect(await nomes()).toEqual([])
  })
  it('sem conta não envia nem vê', async () => {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '', false); set role anon`)
    expect(await rejects(enviar(`${A}/9.jpg`))).toBe(true)
    expect(await nomes()).toEqual([])
  })
  it('para em 200 fotos por oficina', async () => {
    await db.exec(`reset role; insert into storage.objects (bucket_id, name) select 'anuncios', '${A}/n' || i || '.jpg' from generate_series(1, 199) i`)
    await como(A); await enviar(`${A}/200.jpg`)
    expect(await rejects(enviar(`${A}/201.jpg`))).toBe(true)
    await como(B); await enviar(`${B}/1.jpg`)
  })
})
