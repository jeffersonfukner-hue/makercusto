// Conferência de extrato: recebimentos com data, movimentos da conta, vínculo travado e justificativas. Postgres local (PGlite).
import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const A = '00000000-0000-0000-0000-00000000000a'
const B = '00000000-0000-0000-0000-00000000000b'
let db: PGlite
const erro = async (p: Promise<unknown>) => { try { await p } catch (e) { return (e as Error).message } return '' }
const como = async (u: string) => { await db.exec('reset role'); await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [u]); await db.exec('set role authenticated') }
let n = 0
const pagar = async (u: string, plano: string) => { await db.exec('reset role'); await db.query('select public.aplicar_evento_cobranca($1, $2, $3, $4, $5, $6, $7)', [`e${++n}`, 'pago', u, plano, new Date(Date.now() + 30 * 864e5).toISOString(), 'cartao', 'sub']) }
const um = async <T = Record<string, unknown>>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p)).rows[0]
const todos = async <T = Record<string, unknown>>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p)).rows
let conta = '', cartao = '', imp = ''
const lanc = async (x: Record<string, unknown>) => {
  const c = { data: '2026-12-02', tipo: 'despesa', categoria: 'Material', descricao: '', valor_centavos: 1000, conta_fin_id: conta, pago_com_id: '', a_pagar: false, vence: '', ...x }
  return (await um<{ id: string }>(`insert into public.lancamentos (data, tipo, categoria, descricao, valor_centavos, conta_fin_id, pago_com_id, a_pagar, vence)
    values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning id`, [c.data, c.tipo, c.categoria, c.descricao, c.valor_centavos, c.conta_fin_id, c.pago_com_id, c.a_pagar, c.vence])).id
}
const linha = async (data: string, valor: number, descricao = '', chave = `k${++n}`) =>
  (await um<{ id: string }>(`insert into public.extrato_linhas (importacao_id, conta_fin_id, data, valor_centavos, descricao, chave) values ($1, $2, $3, $4, $5, $6) returning id`, [imp, conta, data, valor, descricao, chave])).id
const statusDe = async (id: string) => (await um<{ status: string }>('select status from public.extrato_linhas where id = $1', [id])).status
const movs = async () => todos<{ origem: string; grupo: string | null; rotulo: string; data: string; valor_centavos: number }>(
  `select origem, grupo, rotulo, to_char(data, 'YYYY-MM-DD') as data, valor_centavos::int as valor_centavos from public.movimentos_da_conta($1, '2026-11-01', '2026-12-31') order by data, valor_centavos`, [conta])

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
  await pagar(A, 'pro'); await pagar(B, 'comunidade')
  await como(A)
  conta = (await um<{ id: string }>(`insert into public.contas_fin (tipo, banco, banco_codigo, agencia, numero) values ('conta', 'Nubank', '260', '0001', '1234567-8') returning id`)).id
  cartao = (await um<{ id: string }>(`insert into public.contas_fin (tipo, banco, final) values ('cartao', 'Inter', '4821') returning id`)).id
  imp = (await um<{ id: string }>(`insert into public.extrato_importacoes (conta_fin_id, arquivo) values ($1, 'extrato.ofx') returning id`, [conta])).id
})

describe('recebimentos de pedido com data', () => {
  it('o total do pedido vira recebimentos; diminuir tira do mais novo; trocar a conta acompanha', async () => {
    await como(A)
    const p = (await um<{ id: string }>(`insert into public.pedidos (numero, cliente_nome, data, itens, recebido_centavos, conta_fin_id)
      values (1, 'Ana', '2026-11-28', '[{"nome":"Caneca","qtd":1,"precoCents":9000,"custoCents":3000}]', 3000, $1) returning id`, [conta])).id
    await db.query('update public.pedidos set recebido_centavos = 9000 where id = $1', [p])
    let r = await todos<{ valor_centavos: number; data: string }>(`select valor_centavos, to_char(data, 'YYYY-MM-DD') as data from public.pedido_recebimentos where pedido_id = $1 order by criado_em`, [p])
    expect(r.map((x) => x.valor_centavos)).toEqual([3000, 6000])
    expect(r[0].data).toBe('2026-11-28') // no cadastro, a data do pedido
    await db.query('update public.pedidos set recebido_centavos = 2000 where id = $1', [p])
    r = await todos(`select valor_centavos from public.pedido_recebimentos where pedido_id = $1`, [p])
    expect(r).toEqual([{ valor_centavos: 2000 }])
    await db.query(`update public.pedidos set conta_fin_id = '' where id = $1`, [p])
    expect(await um(`select conta_fin_id from public.pedido_recebimentos where pedido_id = $1`, [p])).toEqual({ conta_fin_id: '' })
    await db.query(`update public.pedidos set conta_fin_id = $2 where id = $1`, [p, conta])
    expect(await erro(db.query(`insert into public.pedido_recebimentos (pedido_id, data, valor_centavos) values ($1, '2026-12-01', 10)`, [p]))).toMatch(/permission/)
  })
})

describe('movimentos da conta', () => {
  it('despesa, receita, aporte em dinheiro, parcela da fatura paga pela conta; material e compra no cartão ficam de fora', async () => {
    await como(A)
    await lanc({ descricao: 'Filamento', valor_centavos: 8990 })
    await lanc({ tipo: 'receita', categoria: 'Venda avulsa', valor_centavos: 5000, data: '2026-12-03' })
    await lanc({ tipo: 'aporte', categoria: 'Dinheiro', valor_centavos: 100000, data: '2026-12-01' })
    await lanc({ tipo: 'aporte', categoria: 'Material', valor_centavos: 7000, data: '2026-12-01' })
    await lanc({ conta_fin_id: cartao, valor_centavos: 4500, descricao: 'Compra no cartão' })
    await lanc({ conta_fin_id: cartao, pago_com_id: conta, vence: '2026-12-10', valor_centavos: 3000, data: '2026-12-10', descricao: 'Parcela 1' })
    await lanc({ conta_fin_id: cartao, pago_com_id: conta, vence: '2026-12-10', valor_centavos: 2000, data: '2026-12-10', descricao: 'Parcela 2' })
    await lanc({ a_pagar: true, valor_centavos: 999 })
    const m = await movs()
    expect(m.map((x) => [x.origem, x.valor_centavos, x.grupo])).toEqual([
      ['recebimento', 2000, null], ['lancamento', 100000, null], ['lancamento', -8990, null], ['lancamento', 5000, null],
      ['lancamento', -3000, `fatura:${cartao}:2026-12-10`], ['lancamento', -2000, `fatura:${cartao}:2026-12-10`]])
    expect(m[0].rotulo).toBe('Pedido #1 (Ana)')
    await como(B)
    expect(await todos('select * from public.movimentos_da_conta($1, $2, $3)', [conta, '2026-01-01', '2026-12-31'])).toEqual([])
  })
})

describe('vínculo travado', () => {
  it('soma diferente dá erro em reais; certo confere; o mesmo lançamento não confere duas linhas', async () => {
    await como(A)
    const l1 = await linha('2026-12-02', -8990, 'PIX LOJA FILAMENTO')
    const id = (await um<{ origem_id: string }>(`select origem_id from public.movimentos_da_conta($1, '2026-12-01', '2026-12-31') where valor_centavos = -8990`, [conta])).origem_id
    const ref = JSON.stringify([{ origem: 'lancamento', origem_id: id }])
    const l0 = await linha('2026-12-02', -9000)
    expect(await erro(db.query('select public.vincular_linha_extrato($1, $2)', [l0, ref]))).toBe('A soma dos lançamentos (R$ 89,90) é diferente do valor do extrato (R$ 90,00).')
    await db.query('select public.vincular_linha_extrato($1, $2)', [l1, ref])
    expect(await statusDe(l1)).toBe('conferida')
    const l2 = await linha('2026-12-02', -8990)
    expect(await erro(db.query('select public.vincular_linha_extrato($1, $2)', [l2, ref]))).toMatch(/já confere outra linha/)
    expect(await erro(db.query('select public.vincular_linha_extrato($1, $2)', [l1, ref]))).toMatch(/já foi conferida/)
  })
  it('fatura do cartão: a soma das parcelas confere um débito só', async () => {
    await como(A)
    const refs = (await todos<{ origem_id: string }>(`select origem_id from public.movimentos_da_conta($1, '2026-12-01', '2026-12-31') where grupo like 'fatura:%'`, [conta]))
      .map((x) => ({ origem: 'lancamento', origem_id: x.origem_id }))
    const l = await linha('2026-12-10', -5000, 'PAG FATURA INTER')
    await db.query('select public.vincular_linha_extrato($1, $2)', [l, JSON.stringify(refs)])
    expect(await statusDe(l)).toBe('conferida')
  })
  it('outra pessoa não vincula nem vê', async () => {
    await como(A)
    const l = await linha('2026-12-03', 5000)
    const rec = (await um<{ origem_id: string }>(`select origem_id from public.movimentos_da_conta($1, '2026-12-01', '2026-12-31') where valor_centavos = 5000`, [conta])).origem_id
    await como(B)
    expect(await erro(db.query('select public.vincular_linha_extrato($1, $2)', [l, JSON.stringify([{ origem: 'lancamento', origem_id: rec }])]))).toMatch(/não encontrada/)
    expect(await todos('select * from public.extrato_linhas')).toEqual([])
  })
  it('análise: vínculo em conflito vira sugestão sem erro; alerta abre', async () => {
    await como(A)
    const usado = (await um<{ origem_id: string }>(`select v.origem_id from public.extrato_vinculos v limit 1`)).origem_id
    const l = await linha('2026-12-02', -8990, 'PIX LOJA FILAMENTO')
    const s = await linha('2026-12-04', -100, 'APPSTORE BILL')
    const r = await um<{ r: unknown }>('select public.aplicar_analise_extrato($1) as r', [JSON.stringify([
      { linha_id: l, refs: [{ origem: 'lancamento', origem_id: usado }], confianca: 'alta' }, { linha_id: s, alertas: ['valor_teste'] }])])
    expect(r.r).toEqual({ vinculadas: 0, sugeridas: 1, alertas: 1 })
    expect(await um(`select status, jsonb_array_length(sugestoes) as n from public.extrato_linhas where id = $1`, [l])).toEqual({ status: 'pendente', n: 1 })
    expect(await um(`select alerta_status, alertas from public.extrato_linhas where id = $1`, [s])).toEqual({ alerta_status: 'aberto', alertas: ['valor_teste'] })
  })
})

describe('justificativas e desfazer', () => {
  it('ignorar e responder alerta exigem nota; não dá para marcar conferida sem vínculo', async () => {
    await como(A)
    const l = await linha('2026-12-05', -2990, 'TARIFA PACOTE')
    expect(await erro(db.query(`update public.extrato_linhas set status = 'ignorada' where id = $1`, [l]))).toMatch(/extrato_ignorada_tem_nota/)
    await db.query(`update public.extrato_linhas set status = 'ignorada', nota = 'Tarifa do pacote' where id = $1`, [l])
    expect(await erro(db.query(`update public.extrato_linhas set status = 'conferida' where id = $1`, [l]))).toMatch(/Use Conferir/)
    const s = (await um<{ id: string }>(`select id from public.extrato_linhas where alerta_status = 'aberto'`)).id
    expect(await erro(db.query(`update public.extrato_linhas set alerta_status = 'contestado' where id = $1`, [s]))).toMatch(/extrato_alerta_tem_nota/)
    await db.query(`update public.extrato_linhas set alerta_status = 'contestado', alerta_nota = 'Protocolo 123' where id = $1`, [s])
    expect(await erro(db.query(`update public.extrato_linhas set valor_centavos = 1 where id = $1`, [s]))).toMatch(/permission/)
  })
  it('apagar ou mudar o lançamento solta a linha; desfazer conferência volta a pendente; apagar a importação apaga as linhas', async () => {
    await como(A)
    const conferida = (await um<{ linha_id: string; origem_id: string }>(`select v.linha_id, v.origem_id from public.extrato_vinculos v join public.lancamentos l on l.id = v.origem_id where l.valor_centavos = 8990`))
    await db.query('update public.lancamentos set valor_centavos = 8900 where id = $1', [conferida.origem_id])
    expect(await statusDe(conferida.linha_id)).toBe('pendente')
    const fatura = (await um<{ linha_id: string }>(`select linha_id from public.extrato_vinculos group by linha_id having count(*) = 2`)).linha_id
    const parcela = (await um<{ origem_id: string }>(`select origem_id from public.extrato_vinculos where linha_id = $1 limit 1`, [fatura])).origem_id
    await db.query('delete from public.lancamentos where id = $1', [parcela])
    expect([await statusDe(fatura), (await todos('select * from public.extrato_vinculos where linha_id = $1', [fatura])).length]).toEqual(['pendente', 0])
    const rec = (await um<{ origem_id: string }>(`select origem_id from public.movimentos_da_conta($1, '2026-12-01', '2026-12-31') where valor_centavos = 5000`, [conta])).origem_id
    const l = (await um<{ id: string }>(`select id from public.extrato_linhas where valor_centavos = 5000`)).id
    await db.query('select public.vincular_linha_extrato($1, $2)', [l, JSON.stringify([{ origem: 'lancamento', origem_id: rec }])])
    await db.query('select public.desvincular_linha_extrato($1)', [l])
    expect(await statusDe(l)).toBe('pendente')
    await db.query('delete from public.extrato_importacoes where id = $1', [imp])
    expect(await todos('select * from public.extrato_linhas')).toEqual([])
  })
  it('Comunidade não importa extrato; a mesma linha não entra duas vezes', async () => {
    await como(A)
    const i = (await um<{ id: string }>(`insert into public.extrato_importacoes (conta_fin_id, arquivo) values ($1, 'b.ofx') returning id`, [conta])).id
    imp = i
    await linha('2026-12-01', -100, '', 'fit:X1:2026-12-01:-100')
    expect(await erro(linha('2026-12-01', -100, '', 'fit:X1:2026-12-01:-100'))).toMatch(/extrato_linhas_chave_uq/)
    await como(B)
    expect(await erro(db.query(`insert into public.extrato_importacoes (conta_fin_id, arquivo) values ($1, 'c.ofx')`, [conta]))).not.toBe('')
  })
})
