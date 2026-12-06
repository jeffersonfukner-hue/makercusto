// Achados: o membro da equipe guarda links nos dados do dono; outra pessoa não vê nada; pelo menos um link.
import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const DONO = '00000000-0000-0000-0000-00000000000a'
const MEMBRO = '00000000-0000-0000-0000-00000000000b'
const OUTRO = '00000000-0000-0000-0000-00000000000c'
let db: PGlite
const erro = async (p: Promise<unknown>) => { try { await p } catch (e) { return (e as Error).message } return '' }
const como = async (u: string, email: string) => {
  await db.exec('reset role')
  await db.query(`select set_config('request.jwt.claim.sub', $1, false), set_config('request.jwt.claim.email', $2, false)`, [u, email])
  await db.exec('set role authenticated')
}
const todos = async (sql: string) => (await db.query<Record<string, unknown>>(sql)).rows

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create function auth.email() returns text language sql stable as $$ select nullif(current_setting('request.jwt.claim.email', true), '') $$;
    grant usage on schema auth to anon, authenticated; grant usage on schema public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated; grant execute on function auth.email() to anon, authenticated;
    insert into auth.users values ('${DONO}', 'dono@gmail.com'), ('${MEMBRO}', 'esposa@gmail.com'), ('${OUTRO}', 'outro@gmail.com');
  `)
  const dir = new URL('./migrations/', import.meta.url)
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'))
  await como(DONO, 'dono@gmail.com')
  await db.query(`insert into public.oficina_membros (email, papel) values ('esposa@gmail.com', 'usuario')`)
  await como(MEMBRO, 'esposa@gmail.com')
  await db.query('select public.aceitar_convite()')
})

describe('achados', () => {
  it('membro guarda o link nos dados do dono', async () => {
    await como(MEMBRO, 'esposa@gmail.com')
    await db.query(`insert into public.achados (link_anuncio, link_stl) values ('https://produto.mercadolivre.com.br/MLB-123456789-x', 'https://makerworld.com/x')`)
    await como(DONO, 'dono@gmail.com')
    expect(await todos('select user_id::text as u, situacao from public.achados')).toEqual([{ u: DONO, situacao: 'nova' }])
  })
  it('sem nenhum link, ou situação fora da lista, não grava', async () => {
    await como(DONO, 'dono@gmail.com')
    expect(await erro(db.query(`insert into public.achados (nome) values ('sem link')`))).not.toBe('')
    expect(await erro(db.query(`insert into public.achados (link_stl, situacao) values ('https://x.com', 'talvez')`))).not.toBe('')
  })
  it('outra pessoa não vê nem altera', async () => {
    await como(OUTRO, 'outro@gmail.com')
    expect(await todos('select id from public.achados')).toEqual([])
    await db.query(`update public.achados set situacao = 'descartada'`)
    await como(DONO, 'dono@gmail.com')
    expect(await todos('select situacao from public.achados')).toEqual([{ situacao: 'nova' }])
  })
})
