// Meus modelos do MakerMolde na conta (24/12/2026): cada um só vê os seus, com limite de quantidade e de peso.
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
const poe = (id: string, x: Record<string, unknown> = {}) => {
  const l: Record<string, unknown> = { id, modelo: 'chaveiro', nome: 'Ana', em: 1, mudou: 1, ...x }, c = Object.keys(l)
  return db.query(`insert into public.modelos_makermolde (${c}) values (${c.map((_, i) => '$' + (i + 1))}) on conflict (user_id, id) do update set ${c.map((n) => `${n} = excluded.${n}`)}`, Object.values(l))
}
const linha = async (id: string) => (await db.query<Record<string, unknown>>('select * from public.modelos_makermolde where id = $1', [id])).rows[0]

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
}, 60_000)

describe('Meus modelos na conta', () => {
  it('cada pessoa só vê e mexe nos seus; o mesmo id não se mistura; visitante não entra', async () => {
    await como(ANA); await poe('abc-001')
    await como(BIA); expect(await linha('abc-001')).toBeUndefined()
    await poe('abc-001', { nome: 'Bia' })
    expect((await db.query(`update public.modelos_makermolde set nome = 'x' where user_id = '${ANA}'`)).affectedRows).toBe(0)
    expect(await rejects(poe('abc-002', { user_id: ANA }))).toBe(true)
    await como(ANA); expect((await linha('abc-001')).nome).toBe('Ana')
    await como(null); expect(await rejects(db.query('select * from public.modelos_makermolde'))).toBe(true)
  })
  it('excluir esvazia a linha e deixa o aviso para o outro aparelho', async () => {
    await como(ANA); await poe('abc-003', { anexo: 'xx', tem_anexo: true, cfg: '{"a":1}' }); await poe('abc-003', { excluido: true, mudou: 2 })
    expect(await linha('abc-003')).toMatchObject({ excluido: true, nome: '', anexo: null, tem_anexo: false, cfg: {} })
  })
  it('recusa miniatura que não é imagem e anexo acima do tamanho', async () => {
    await como(ANA)
    expect(await rejects(poe('abc-004', { mini: 'https://exemplo.com/x.png' }))).toBe(true)
    expect(await rejects(poe('abc-004', { anexo: 'x'.repeat(200001) }))).toBe(true)
  })
  it('passou de 10 MB: entra sem o anexo e marcado; passou de 200: recusa o novo, mas deixa mudar e excluir', async () => {
    await como(BIA)
    for (let i = 0; i < 50; i++) await poe('peso-' + i, { anexo: 'x'.repeat(200000), tem_anexo: true })
    await poe('peso-50', { anexo: 'xy', tem_anexo: true })
    expect(await linha('peso-50')).toMatchObject({ anexo: null, fora: true, tem_anexo: true })
    for (let i = 0; i < 148; i++) await poe('mais-' + i) // 1 + 51 + 148 = 200
    expect(await rejects(poe('mais-999'))).toBe(true)
    await poe('mais-1', { nome: 'Novo' }); await poe('mais-2', { excluido: true, mudou: 2 }); await poe('mais-999')
    expect((await linha('mais-999')).nome).toBe('Ana')
  })
})
