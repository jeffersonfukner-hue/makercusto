// Fundadores do Pro (vagas, lista de espera, reabrir no 1º ano) e QA só do dono, em Postgres local (PGlite).
import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const A = '00000000-0000-0000-0000-00000000000a'
const B = '00000000-0000-0000-0000-00000000000b'
const C = '00000000-0000-0000-0000-00000000000c'
const D = '00000000-0000-0000-0000-00000000000d'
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
    insert into auth.users values ('${A}'), ('${B}'), ('${C}'), ('${D}');
  `)
  const dir = new URL('./migrations/', import.meta.url)
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'))
})

let n = 0
const pagar = async (u: string, plano = 'pro') => { await admin(); await db.query('select public.aplicar_evento_cobranca($1, $2, $3, $4, $5, $6, $7)', [`e${++n}`, 'pago', u, plano, new Date(Date.now() + 30 * 864e5).toISOString(), 'cartao', 'sub']) }
const cancelar = async (u: string) => { await admin(); await db.query('select public.aplicar_evento_cobranca($1, $2, $3, $4, $5, $6, $7)', [`e${++n}`, 'cancelado', u, null, null, null, null]) }
type Vaga = { vagas: number; ocupadas: number; fundador: boolean; na_lista: boolean; posicao: number; pode: boolean; preco_mensal: number }
const vaga = async (u: string) => { await como(u); return (await db.query<Vaga>('select * from public.minha_vaga_fundador()')).rows[0] }
const vagas = async (k: number, reabrir: string | null = null) => { await admin(); await db.query('update public.fundadores_config set vagas = $1, reabrir_ate = $2', [k, reabrir]) }

describe('fundadores', () => {
  it('preço de fundador e vagas; a pessoa não se marca fundadora', async () => {
    await vagas(2)
    expect(await vaga(A)).toMatchObject({ vagas: 2, ocupadas: 0, fundador: false, pode: true, preco_mensal: 1990 })
    expect(await rejects(db.exec(`insert into public.fundadores (user_id) values ('${A}')`))).toBe(true)
    expect(await rejects(db.exec(`update public.fundadores_config set vagas = 1000`))).toBe(true)
  })
  it('Pro pago vira fundador; Comunidade não; vagas acabam', async () => {
    await pagar(A); await pagar(B, 'comunidade')
    expect((await vaga(A)).fundador).toBe(true); expect((await vaga(B)).fundador).toBe(false)
    await pagar(C)
    expect(await vaga(D)).toMatchObject({ ocupadas: 2, pode: false })
  })
  it('lista de espera: entra e sai sozinho, não vê os outros; tem a vez quando abre vaga', async () => {
    await como(D); await db.exec(`insert into public.fundadores_espera default values`)
    await como(B); await db.exec(`insert into public.fundadores_espera default values`)
    expect(await vaga(D)).toMatchObject({ na_lista: true, posicao: 1, pode: false })
    expect(await vaga(B)).toMatchObject({ posicao: 2 })
    await como(B); expect((await db.query('select * from public.fundadores_espera')).rows.length).toBe(1)
    await cancelar(A) // abre 1 vaga: vai para o 1º da lista
    expect((await vaga(A)).fundador).toBe(false)
    expect((await vaga(D)).pode).toBe(true); expect((await vaga(B)).pode).toBe(false)
    await pagar(B); expect((await vaga(B)).fundador).toBe(false) // B pagou o Pro, mas a vaga era de D
    await pagar(D); expect(await vaga(D)).toMatchObject({ fundador: true, na_lista: false })
    expect((await vaga(A)).pode).toBe(false) // quem cancelou perdeu a vaga
  })
  it('campanha abre mais vagas; depois do 1º ano, cancelamento não reabre', async () => {
    await vagas(3); await admin(); await db.exec(`update public.fundadores_config set reabrir_ate = clock_timestamp()`) // 1º ano acabou agora
    expect((await vaga(B)).pode).toBe(true) // B na lista, 1 vaga nova
    await pagar(B); expect((await vaga(B)).fundador).toBe(true) // 3 de 3
    await cancelar(C) // depois de reabrir_ate: a vaga de C não volta
    expect(await vaga(C)).toMatchObject({ fundador: false, ocupadas: 3, pode: false })
  })
})

describe('QA só do dono', () => {
  it('conta comum não grava nem lê; dono sim', async () => {
    await como(B)
    expect((await db.query<{ d: boolean }>('select public.sou_dono() as d')).rows[0].d).toBe(false)
    expect(await rejects(db.exec(`insert into public.qa_respostas (item_id) values ('x')`))).toBe(true)
    await admin(); await db.exec(`insert into public.assinaturas (user_id, plano, origem) values ('${A}', 'pro', 'dono') on conflict (user_id) do update set origem = 'dono'`)
    await como(A)
    expect((await db.query<{ d: boolean }>('select public.sou_dono() as d')).rows[0].d).toBe(true)
    await db.exec(`insert into public.qa_respostas (item_id, status) values ('x', 'ok')`)
    expect((await db.query('select * from public.qa_respostas')).rows.length).toBe(1)
  })
})
