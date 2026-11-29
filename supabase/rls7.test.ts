// Migrações das respostas do QA e do histórico de produções, em Postgres local (PGlite).
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const A = '00000000-0000-0000-0000-00000000000a'
const B = '00000000-0000-0000-0000-00000000000b'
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
    insert into auth.users values ('${A}'), ('${B}');
  `)
  await db.exec(mig('20261127150000_filamentos_produtos_impressoras.sql'))
  await db.exec(mig('20261129180000_qa_respostas.sql'))
  await db.exec(mig('20261129200000_producoes.sql'))
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [A]); await db.exec('set role authenticated')
})

const como = async (u: string) => { await db.exec('reset role'); await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [u]); await db.exec('set role authenticated') }

describe('respostas do QA', () => {
  it('grava, atualiza pelo item (upsert) e cada pessoa só vê as suas', async () => {
    await como(A)
    await db.exec(`insert into public.qa_respostas (item_id, secao, pergunta, status, nota) values ('x', '1. Sem conta', 'Abre?', 'falhou', 'não abriu')`)
    await db.exec(`insert into public.qa_respostas (item_id, status, nota) values ('x', 'ok', '') on conflict (user_id, item_id) do update set status = excluded.status, nota = excluded.nota`)
    expect((await db.query<{ status: string }>('select status from public.qa_respostas')).rows).toEqual([{ status: 'ok' }])
    await como(B)
    expect((await db.query('select * from public.qa_respostas')).rows.length).toBe(0)
    expect(await rejects(db.exec(`insert into public.qa_respostas (user_id, item_id) values ('${A}', 'y')`))).toBe(true)
  })
  it('recusa situação inválida e observação longa', async () => {
    await como(A)
    expect(await rejects(db.exec(`insert into public.qa_respostas (item_id, status) values ('z', 'talvez')`))).toBe(true)
    expect(await rejects(db.exec(`insert into public.qa_respostas (item_id, nota) values ('z', repeat('a', 2001))`))).toBe(true)
  })
})


describe('histórico de produções', () => {
  it('grava, cada pessoa só vê o seu, e recusa quantidade zero ou descontos que não são lista', async () => {
    await como(A)
    await db.exec(`insert into public.producoes (nome, qtd, descontos) values ('Chaveiro', 10, '[{"id":"r1","g":30}]')`)
    expect((await db.query('select * from public.producoes')).rows.length).toBe(1)
    expect(await rejects(db.exec(`insert into public.producoes (nome, qtd) values ('X', 0)`))).toBe(true)
    expect(await rejects(db.exec(`insert into public.producoes (nome, qtd, descontos) values ('X', 1, '{}')`))).toBe(true)
    await como(B)
    expect((await db.query('select * from public.producoes')).rows.length).toBe(0)
    expect(await rejects(db.exec(`insert into public.producoes (user_id, nome, qtd) values ('${A}', 'X', 1)`))).toBe(true)
  })
})
