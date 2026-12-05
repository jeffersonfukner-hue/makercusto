// Equipe (fase 1): o sócio convidado entra com o e-mail e trabalha nos dados do dono; quem não é membro não vê nada.
import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const DONO = '00000000-0000-0000-0000-00000000000a'
const SOCIO = '00000000-0000-0000-0000-00000000000b'
const OUTRO = '00000000-0000-0000-0000-00000000000c'
let db: PGlite
const erro = async (p: Promise<unknown>) => { try { await p } catch (e) { return (e as Error).message } return '' }
const como = async (u: string, email = '') => {
  await db.exec('reset role')
  await db.query(`select set_config('request.jwt.claim.sub', $1, false), set_config('request.jwt.claim.email', $2, false)`, [u, email])
  await db.exec('set role authenticated')
}
let n = 0
const pagar = async (u: string, plano: string) => { await db.exec('reset role'); await db.query('select public.aplicar_evento_cobranca($1, $2, $3, $4, $5, $6, $7)', [`e${++n}`, 'pago', u, plano, new Date(Date.now() + 30 * 864e5).toISOString(), 'cartao', 'sub']) }
const todos = async (sql: string, p: unknown[] = []) => (await db.query<Record<string, unknown>>(sql, p)).rows

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create function auth.email() returns text language sql stable as $$ select nullif(current_setting('request.jwt.claim.email', true), '') $$;
    grant usage on schema auth to anon, authenticated; grant usage on schema public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated; grant execute on function auth.email() to anon, authenticated;
    insert into auth.users values ('${DONO}', 'dono@gmail.com'), ('${SOCIO}', 'socio@gmail.com'), ('${OUTRO}', 'outro@gmail.com');
  `)
  const dir = new URL('./migrations/', import.meta.url)
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'))
  await pagar(DONO, 'pro')
  await como(DONO, 'dono@gmail.com')
  await db.query(`insert into public.clientes (nome) values ('Ana')`)
})

describe('equipe', () => {
  it('sem convite, o sócio não vê nada e não vira membro', async () => {
    await como(SOCIO, 'socio@gmail.com')
    expect(await todos('select nome from public.clientes')).toEqual([])
    expect((await todos('select public.aceitar_convite() as r'))[0].r).toBeNull()
  })
  it('dono convida pelo e-mail; o sócio entra e passa a ver e gravar nos dados do dono', async () => {
    await como(DONO, 'dono@gmail.com')
    await db.query(`insert into public.oficina_membros (email, papel) values ('Socio@Gmail.com', 'admin')`)
    expect(await erro(db.query(`insert into public.oficina_membros (email) values ('socio@gmail.com')`))).toMatch(/oficina_membros_email_uq/)
    await como(SOCIO, 'socio@gmail.com')
    const r = (await todos('select public.aceitar_convite() as r'))[0].r as Record<string, unknown>
    expect(r).toMatchObject({ dono_id: DONO, dono_email: 'dono@gmail.com', papel: 'admin' })
    expect(await todos('select nome from public.clientes')).toEqual([{ nome: 'Ana' }])
    await db.query(`insert into public.clientes (nome) values ('Bruno')`)
    expect(await todos('select user_id::text as u from public.clientes where nome = $1', ['Bruno'])).toEqual([{ u: DONO }])
    await db.query(`update public.clientes set nome = 'Ana Souza' where nome = 'Ana'`)
    expect((await todos('select plano, efetivo from public.minha_assinatura()'))[0]).toMatchObject({ efetivo: 'pro' })
    // Membro não convida ninguém (fase 1) e não vê os outros convites do dono
    expect(await erro(db.query(`insert into public.oficina_membros (email) values ('x@gmail.com')`))).not.toBe('')
  })
  it('dono vê o que o sócio gravou; outra pessoa não vê nada', async () => {
    await como(DONO, 'dono@gmail.com')
    expect((await todos('select nome from public.clientes order by nome')).map((x) => x.nome)).toEqual(['Ana Souza', 'Bruno'])
    await como(OUTRO, 'outro@gmail.com')
    expect(await todos('select nome from public.clientes')).toEqual([])
    expect(await todos('select * from public.oficina_membros')).toEqual([])
    expect(await erro(db.query(`update public.oficina_membros set membro_id = $1`, [OUTRO]))).not.toBe('')
  })
  it('dono remove o sócio: ele perde o acesso', async () => {
    await como(DONO, 'dono@gmail.com')
    await db.query(`delete from public.oficina_membros`)
    await como(SOCIO, 'socio@gmail.com')
    expect(await todos('select nome from public.clientes')).toEqual([])
  })
})
