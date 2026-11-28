// Migração de preferências e status do rolo, em Postgres local (PGlite).
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const A = '00000000-0000-0000-0000-00000000000a'
const B = '00000000-0000-0000-0000-00000000000b'
let db: PGlite
const mig = (f: string) => readFileSync(new URL(`./migrations/${f}`, import.meta.url), 'utf8')

async function as(user: string | null) {
  await db.exec('reset role')
  if (user) { await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [user]); await db.exec('set role authenticated') }
  else { await db.query(`select set_config('request.jwt.claim.sub', '', false)`); await db.exec('set role anon') }
}
const rejects = async (p: Promise<unknown>) => { try { await p } catch { return true } return false }
const count = async (t: string) => Number((await db.query<{ n: string }>(`select count(*) n from public.${t}`)).rows[0].n)

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated; grant usage on schema public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    insert into auth.users values ('${A}'), ('${B}');
  `)
  await db.exec(mig('20261127150000_filamentos_produtos_impressoras.sql'))
  await db.exec(mig('20261128140000_preferencias_status_rolo.sql'))
})

describe('preferências', () => {
  it('cada pessoa vê e altera só a sua; anônimo não lê', async () => {
    await as(A); await db.query(`insert into public.preferencias (user_id, tema) values ($1, 'neon')`, [A])
    await as(B); await db.query(`insert into public.preferencias (user_id, tema) values ($1, 'normal')`, [B])
    expect(await count('preferencias')).toBe(1)
    await db.query(`update public.preferencias set tema = 'corporativo'`)
    await as(A); expect((await db.query<{ tema: string }>('select tema from public.preferencias')).rows[0].tema).toBe('neon')
    expect(await rejects(db.query(`insert into public.preferencias (user_id, tema) values ($1, 'neon')`, [B]))).toBe(true)
    await as(null); expect(await rejects(db.query('select * from public.preferencias'))).toBe(true)
  })
  it('recusa tema desconhecido e segunda linha da mesma pessoa', async () => {
    await as(A)
    expect(await rejects(db.query(`update public.preferencias set tema = 'rosa'`))).toBe(true)
    expect(await rejects(db.query(`insert into public.preferencias (user_id, tema) values ($1, 'neon')`, [A]))).toBe(true)
  })
})

describe('status do rolo', () => {
  const rolo = (st?: string) => db.query(
    `insert into public.filamentos (user_id, nome, fornecedor, material, cor, preco_centavos, peso_g, comprado_em ${st ? ', status' : ''}) values ($1,'PLA 001','Loja','PLA','Preto',9000,1000,'2026-11-28' ${st ? `, '${st}'` : ''})`, [A])
  it('começa como novo e aceita só os status previstos', async () => {
    await as(A); await rolo()
    expect((await db.query<{ status: string }>('select status from public.filamentos')).rows[0].status).toBe('novo')
    await db.query(`update public.filamentos set status = 'em_uso'`)
    expect(await rejects(db.query(`update public.filamentos set status = 'quebrado'`))).toBe(true)
    expect(await rejects(rolo('sumiu'))).toBe(true)
  })
})
