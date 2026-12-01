// Cadastros completos: colunas novas, formato e migração de dado antigo, em Postgres local (PGlite).
import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const A = '00000000-0000-0000-0000-00000000000a'
let db: PGlite
const rejects = async (p: Promise<unknown>) => { try { await p } catch { return true } return false }

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated; grant usage on schema public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    insert into auth.users values ('${A}');
  `)
  const dir = new URL('./migrations/', import.meta.url)
  const arquivos = readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()
  // Dado antigo antes da migração dos cadastros, para conferir a conversão.
  for (const f of arquivos) {
    if (f.startsWith('20261201100000')) {
      await db.exec(`set session_replication_role = replica; insert into public.clientes (user_id, nome, cidade) values ('${A}', 'Ana', 'Ourinhos');
        insert into public.fornecedores (user_id, nome, contato) values ('${A}', 'Voolt', 'João 43 9999');`)
    }
    await db.exec(readFileSync(new URL(f, dir), 'utf8'))
  }
  // Os limites de plano (gatilhos) já têm testes próprios; aqui só o formato das colunas.
  await db.exec('set session_replication_role = replica')
})

describe('cadastros completos', () => {
  it('dado antigo: cidade vai para o endereço e contato vira responsável', async () => {
    expect((await db.query<{ endereco: unknown }>(`select endereco from public.clientes where nome = 'Ana'`)).rows[0].endereco).toEqual({ cidade: 'Ourinhos' })
    expect((await db.query<{ dados: unknown }>(`select dados from public.fornecedores where nome = 'Voolt'`)).rows[0].dados).toEqual({ responsavel: 'João 43 9999' })
  })
  it('aceita objeto e recusa outro formato ou tamanho', async () => {
    await db.exec(`insert into public.clientes (user_id, nome, documento, endereco) values ('${A}', 'Bia', '529.982.247-25', '{"cep":"86400-000","uf":"PR"}')`)
    expect(await rejects(db.exec(`insert into public.clientes (user_id, nome, endereco) values ('${A}', 'C', '[]')`))).toBe(true)
    expect(await rejects(db.exec(`insert into public.clientes (user_id, nome, documento) values ('${A}', 'D', '${'1'.repeat(19)}')`))).toBe(true)
    expect(await rejects(db.exec(`insert into public.fornecedores (user_id, nome, dados) values ('${A}', 'E', '"x"')`))).toBe(true)
    expect(await rejects(db.exec(`insert into public.fornecedores (user_id, nome, dados) values ('${A}', 'F', jsonb_build_object('obs', repeat('x', 4000)))`))).toBe(true)
  })
  it('canais: dados opcionais (só loja usa)', async () => {
    const regra = `'{"faixas":[{"ateCents":null,"pct":40,"fixaCents":0,"freteCents":0}],"programaPct":0,"programaTetoCents":0,"pagamentoPct":0}'`
    await db.exec(`insert into public.canais (user_id, nome, tipo, regra, conferido_em) values ('${A}', 'Shopee', 'marketplace', ${regra}, '2026-12-01')`)
    await db.exec(`insert into public.canais (user_id, nome, tipo, regra, conferido_em, dados) values ('${A}', 'Loja X', 'loja', ${regra}, '2026-12-01', '{"documento":"11.222.333/0001-81"}')`)
    expect(await rejects(db.exec(`insert into public.canais (user_id, nome, tipo, regra, conferido_em, dados) values ('${A}', 'Y', 'loja', ${regra}, '2026-12-01', '1')`))).toBe(true)
  })
})
