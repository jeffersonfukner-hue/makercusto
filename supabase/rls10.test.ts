// Cobrança: avisos do provedor, tolerância de 5 dias e cancelamento, em Postgres local (PGlite).
import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const A = '00000000-0000-0000-0000-00000000000a'
const B = '00000000-0000-0000-0000-00000000000b'
let db: PGlite
const rejects = async (p: Promise<unknown>) => { try { await p } catch { return true } return false }
const como = async (u: string) => { await db.exec('reset role'); await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [u]); await db.exec('set role authenticated') }
const admin = async () => { await db.exec('reset role') }
const fil = (n: number) => `insert into public.filamentos (nome, fornecedor, material, cor, preco_centavos, peso_g, comprado_em) values ('PLA ${n}', '', 'PLA', 'Preto', 8000, 1000, '2026-11-01')`
const prod = (nome: string) => `insert into public.produtos (nome, entrada) values ('${nome}', '{}')`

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
  // Estes testes são das regras depois do período de lançamento (13/12/2026): sem a data, vale a regra de sempre.
  await db.exec(`delete from public.config_sistema where chave = 'periodo_lancamento'`)
})

const evento = (id: string, acao: string, u: string, plano: string | null, valido: string | null, forma: string | null = 'pix') =>
  db.query<{ r: string }>('select public.aplicar_evento_cobranca($1, $2, $3, $4, $5, $6, $7) as r', [id, acao, u, plano, valido, forma, 'sub_1'])
const minha = async (u: string) => { await como(u); return (await db.query<{ plano: string; efetivo: string; situacao: string; forma: string | null }>('select plano, efetivo, situacao, forma from public.minha_assinatura()')).rows[0] }

describe('cobrança', () => {
  it('a pessoa não aplica aviso de pagamento nem lê os avisos', async () => {
    await como(A)
    expect(await rejects(evento('e0', 'pago', A, 'pro', '2027-01-01'))).toBe(true)
    expect(await rejects(db.query('select * from public.cobranca_eventos'))).toBe(true)
  })
  it('pago libera o plano; aviso repetido não vale duas vezes', async () => {
    await minha(A); await admin()
    expect((await evento('e1', 'pago', A, 'comunidade', new Date(Date.now() + 30 * 864e5).toISOString())).rows[0].r).toBe('ok')
    expect((await evento('e1', 'pago', A, 'comunidade', new Date(Date.now() + 30 * 864e5).toISOString())).rows[0].r).toBe('repetido')
    expect(await minha(A)).toEqual({ plano: 'comunidade', efetivo: 'comunidade', situacao: 'ativa', forma: 'pix' })
  })
  it('atrasado: segue liberado por 5 dias depois do vencimento; depois Grátis', async () => {
    await admin(); await db.exec(`update public.assinaturas set valido_ate = now() - interval '3 days', teste_ate = null where user_id = '${A}'`)
    await evento('e2', 'atrasado', A, null, null)
    expect(await minha(A)).toMatchObject({ efetivo: 'comunidade', situacao: 'atrasada' })
    await admin(); await db.exec(`update public.assinaturas set valido_ate = now() - interval '6 days' where user_id = '${A}'`)
    expect((await minha(A)).efetivo).toBe('gratis')
    await admin(); await evento('e3', 'pago', A, 'comunidade', new Date(Date.now() + 30 * 864e5).toISOString())
    expect(await minha(A)).toMatchObject({ efetivo: 'comunidade', situacao: 'ativa' }) // pagou, volta na hora
  })
  it('cancelado vale até a validade, sem tolerância; estorno acaba na hora', async () => {
    await admin(); await evento('e4', 'cancelado', A, null, null)
    expect(await minha(A)).toMatchObject({ efetivo: 'comunidade', situacao: 'cancelada' })
    await admin(); await db.exec(`update public.assinaturas set valido_ate = now() - interval '1 day' where user_id = '${A}'`)
    expect((await minha(A)).efetivo).toBe('gratis')
    await admin(); await evento('e5', 'pago', A, 'pro', new Date(Date.now() + 30 * 864e5).toISOString(), 'cartao')
    expect((await minha(A)).efetivo).toBe('pro')
    await admin(); await evento('e6', 'estornado', A, null, null)
    expect((await minha(A)).efetivo).toBe('gratis')
  })
  it('conta do dono não é mexida por aviso', async () => {
    await admin(); await db.exec(`insert into public.assinaturas (user_id, plano, origem) values ('${B}', 'pro', 'dono')`)
    expect((await evento('e7', 'estornado', B, null, null)).rows[0].r).toBe('dono')
    expect((await minha(B)).efetivo).toBe('pro')
  })
})
