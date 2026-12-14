// Contador público dos Fundadores do Pro (14/12/2026): números para qualquer visitante, fila por ordem de interesse, sem expor e-mails.
import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const ANA = '00000000-0000-0000-0000-00000000000a'
const BIA = '00000000-0000-0000-0000-00000000000b'
let db: PGlite
const rejects = async (p: Promise<unknown>) => { try { await p } catch { return true } return false }
const como = async (u: string | null) => {
  await db.exec('reset role')
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [u ?? ''])
  await db.exec(u ? 'set role authenticated' : 'set role anon')
}
const contador = async () => { await como(null); return (await db.query<{ vagas: number; interessados: number }>('select * from public.contador_fundadores()')).rows[0] }
const entrar = async (email: string) => { await como(null); return (await db.query<{ p: number | null }>('select public.entrar_interesse_fundador($1) as p', [email])).rows[0].p }

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; create table auth.users (id uuid primary key, email text, created_at timestamptz not null default now());
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated; grant usage on schema public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    insert into auth.users (id, email) values ('${ANA}', 'ana@gmail.com'), ('${BIA}', 'bia@gmail.com');
  `)
  const dir = new URL('./migrations/', import.meta.url)
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'))
  await db.exec('reset role'); await db.query('update public.fundadores_config set vagas = 2')
})

describe('contador dos Fundadores', () => {
  it('começa em 0 e conta quem entra pela página inicial, com a posição de quem acabou de entrar', async () => {
    expect(await contador()).toEqual({ vagas: 2, interessados: 0 })
    expect(await entrar('  Ze@Exemplo.com ')).toBe(1)
    expect(await contador()).toEqual({ vagas: 2, interessados: 1 })
  })
  it('e-mail repetido não conta de novo nem revela a posição', async () => {
    expect(await entrar('ze@exemplo.com')).toBeNull()
    expect((await contador()).interessados).toBe(1)
  })
  it('quem entra com a conta em Fundadores também conta, sem repetir o mesmo e-mail', async () => {
    await como(ANA); await db.query('insert into public.fundadores_espera default values')
    expect((await contador()).interessados).toBe(2)
    expect(await entrar('ana@gmail.com')).toBeNull() // já estava pela conta
    expect((await contador()).interessados).toBe(2)
  })
  it('passou das vagas: a posição segue a ordem de interesse (vira lista de espera)', async () => {
    expect(await entrar('leo@exemplo.com')).toBe(3)
    expect(await contador()).toEqual({ vagas: 2, interessados: 3 })
  })
  it('e-mail inválido é recusado; visitante não lê as listas nem a fila', async () => {
    expect(await rejects(entrar('nao-e-email'))).toBe(true)
    await como(null)
    expect(await rejects(db.query('select * from public.lista_espera'))).toBe(true)
    expect(await rejects(db.query('select * from public.interessados_fundador()'))).toBe(true)
    await como(BIA)
    expect(await rejects(db.query('select * from public.interessados_fundador()'))).toBe(true)
  })
})
