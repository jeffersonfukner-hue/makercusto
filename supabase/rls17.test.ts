// Área administrativa: configurações (todos leem, só o dono grava), tickets (cada um os seus; o dono vê e responde todos),
// eventos (cada um grava os seus; ninguém lê direto) e resumos só para o dono.
import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const DONO = '00000000-0000-0000-0000-00000000000a'
const ANA = '00000000-0000-0000-0000-00000000000b'
const BIA = '00000000-0000-0000-0000-00000000000c'
let db: PGlite
const erro = async (p: Promise<unknown>) => { try { await p } catch (e) { return (e as Error).message } return '' }
const como = async (u: string | null) => {
  await db.exec('reset role')
  if (!u) { await db.query(`select set_config('request.jwt.claim.sub', '', false)`); await db.exec('set role anon'); return }
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [u])
  await db.exec('set role authenticated')
}
const todos = async (sql: string, p: unknown[] = []) => (await db.query<Record<string, unknown>>(sql, p)).rows

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; create table auth.users (id uuid primary key, email text, created_at timestamptz not null default now());
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create function auth.email() returns text language sql stable as $$ select null::text $$;
    grant usage on schema auth to anon, authenticated; grant usage on schema public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated; grant execute on function auth.email() to anon, authenticated;
    insert into auth.users (id, email) values ('${DONO}', 'dono@gmail.com'), ('${ANA}', 'ana@gmail.com'), ('${BIA}', 'bia@gmail.com');
  `)
  const dir = new URL('./migrations/', import.meta.url)
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'))
  await db.exec(`insert into public.assinaturas (user_id, plano, origem) values ('${DONO}', 'pro', 'dono') on conflict (user_id) do update set origem = 'dono'`)
})

describe('área administrativa', () => {
  it('configurações: sem conta lê; usuário comum não grava; dono grava', async () => {
    await como(null)
    expect((await todos(`select valor from public.config_sistema where chave = 'whatsapp_suporte'`))[0].valor).toBe('5543998650196')
    await como(ANA)
    expect(await erro(db.query(`update public.config_sistema set valor = '"1"' where chave = 'whatsapp_suporte' returning chave`).then((r) => { if (!r.rows.length) throw new Error('nada') }))).not.toBe('')
    await como(DONO)
    expect((await todos(`update public.config_sistema set valor = '"5543000000000"' where chave = 'whatsapp_suporte' returning chave`)).length).toBe(1)
  })
  it('tickets: cada um vê os seus, não escolhe status; dono vê e resolve', async () => {
    await como(ANA)
    await db.query(`insert into public.tickets (texto, tela) values ('erro ao salvar', 'pedidos')`)
    expect(await erro(db.query(`insert into public.tickets (texto, status) values ('xxx', 'resolvido')`))).not.toBe('')
    await como(BIA)
    expect(await todos('select id from public.tickets')).toEqual([])
    expect(await erro(db.query(`update public.tickets set status = 'resolvido'`))).toBe('') // não acha nada para mudar
    await como(DONO)
    const t = await todos('select id, status from public.tickets')
    expect(t.length).toBe(1)
    await db.query(`update public.tickets set status = 'resolvido', nota = 'ok' where id = $1`, [t[0].id])
    await como(ANA)
    expect((await todos('select status from public.tickets'))[0].status).toBe('resolvido')
  })
  it('eventos: grava o próprio, não o de outro, e ninguém lê direto', async () => {
    await como(ANA)
    await db.query(`insert into public.eventos (evento, tela) values ('tela', 'pedidos'), ('produto_salvo', null)`)
    expect(await erro(db.query(`insert into public.eventos (user_id, evento) values ('${BIA}', 'tela')`))).not.toBe('')
    expect(await erro(db.query(`insert into public.eventos (evento) values ('qualquer')`))).not.toBe('')
    expect(await erro(db.query('select * from public.eventos'))).not.toBe('')
  })
  it('resumo e usuários: só o dono', async () => {
    await como(ANA)
    expect(await erro(db.query('select public.admin_resumo(4)'))).toMatch(/administrador/)
    await como(DONO)
    const r = (await todos('select public.admin_resumo(4) as r'))[0].r as { total_usuarios: number; ativos_7d: number; areas: { tela: string }[]; tickets_abertos: number }
    expect([r.total_usuarios, r.ativos_7d, r.areas[0]?.tela, r.tickets_abertos]).toEqual([3, 1, 'pedidos', 0])
    const u = await todos('select email, plano, origem from public.admin_usuarios() order by email')
    expect(u.map((x) => x.email)).toEqual(['ana@gmail.com', 'bia@gmail.com', 'dono@gmail.com'])
  })
  it('lista de espera: só o dono lê as duas listas e tira alguém', async () => {
    await como(null)
    await db.query(`insert into public.lista_espera (email) values ('zeca@gmail.com')`)
    await como(BIA)
    await db.query('insert into public.fundadores_espera default values')
    expect(await erro(db.query('select * from public.admin_lista_espera()'))).toMatch(/administrador/)
    expect(await erro(db.query(`select public.admin_remover_espera('fundador', '${BIA}')`))).toMatch(/administrador/)
    await como(DONO)
    const l = await todos('select origem, chave, email from public.admin_lista_espera() order by email')
    expect(l.map((x) => `${x.origem}:${x.email}`)).toEqual(['fundador:bia@gmail.com', 'site:zeca@gmail.com'])
    for (const x of l) await db.query('select public.admin_remover_espera($1, $2)', [x.origem, x.chave])
    expect(await todos('select * from public.admin_lista_espera()')).toEqual([])
  })
  it('contadores: qualquer um conta e lê o total; ninguém lê as tabelas; detalhe só o dono', async () => {
    await como(null)
    await db.query('select public.registrar_visita()'); await db.query('select public.registrar_visita()'); await db.query('select public.registrar_calculo()')
    expect(await erro(db.query('select * from public.visitas_dia'))).not.toBe('')
    expect(await erro(db.query('insert into public.calculos_dia (dia, calculos) values (current_date, 999)'))).not.toBe('')
    await db.exec('reset role')
    await db.query(`insert into public.assinaturas (user_id, plano) values ($1, 'pro') on conflict (user_id) do update set plano = 'pro', valido_ate = null`, [ANA])
    await como(ANA)
    await db.query('select public.registrar_visita()')
    expect(await erro(db.query('select public.admin_acessos()'))).toMatch(/administrador/)
    expect(await erro(db.query('select * from public.admin_areas(30)'))).toMatch(/administrador/)
    await como(DONO)
    await db.query('select public.registrar_visita()')
    const p = (await todos('select public.contador_publico() as p'))[0].p as { visitas: number; calculos: number }
    expect([Number(p.visitas), Number(p.calculos)]).toEqual([3, 1]) // o dono não entra no total público
    const a = (await todos('select public.admin_acessos() as a'))[0].a as { areas: { area: string; total: number }[]; calculos: { total: number } }
    expect(Object.fromEntries(a.areas.map((x) => [x.area, Number(x.total)]))).toEqual({ visitante: 2, pro: 1, dono: 1 })
    expect(Number(a.calculos.total)).toBe(1)
    expect((await todos('select tela, pessoas from public.admin_areas(30)')).map((x) => x.tela)).toContain('pedidos')
  })
})

