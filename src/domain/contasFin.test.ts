import { describe, expect, it } from 'vitest'
import { addContaFin, contaFinVazia, faltasContaFin, movimentosConta, nomeContaFin, parseContasFin, saldoConta, vencimentoFatura, type ContaFin } from './contasFin'
import { parcelasAPagar, type Lancamento } from './financeiro'
import { lancamentosDaCompra, itemVazio, type CompraDraft } from './compras'
import type { Pedido } from './pedidos'

const lanc = (p: Partial<Lancamento>): Lancamento => ({ id: 'l', data: '2026-12-10', descricao: '', categoria: 'Energia', valorCents: 10000, tipo: 'despesa',
  contaId: '', referente: '', socioId: '', devolver: false, vence: '', aPagar: false, compraId: '', contaFinId: '', pagoComId: '', ...p })
const conta: ContaFin = { id: 'nu', ...contaFinVazia('conta'), banco: 'Nubank', saldoInicialCents: 150000, saldoDesde: '2026-12-01' }
const cartao: ContaFin = { id: 'inter', ...contaFinVazia('cartao'), banco: 'Inter', bandeira: 'Mastercard', final: '4821', fechamento: 13, vencimento: 20 }
const pedido = (p: Partial<Pedido>) => ({ id: 'p', numero: 1, clienteNome: 'Ana', data: '2026-12-05', status: 'entregue', recebidoCents: 30000, contaFinId: 'nu', ...p }) as Pedido

describe('contas e cartões: cadastro', () => {
  it('cartão pede os 4 últimos números e os dois dias juntos; conta pede saldo e data', () => {
    expect(faltasContaFin({ ...contaFinVazia('cartao'), banco: 'Inter', final: '48210000' }).map((f) => f.campo)).toEqual(['final'])
    expect(faltasContaFin({ ...contaFinVazia('cartao'), banco: 'Inter', final: '4821', fechamento: 13 }).map((f) => f.campo)).toEqual(['vencimento'])
    expect(faltasContaFin({ ...contaFinVazia('conta'), banco: '' }).map((f) => f.campo)).toEqual(['banco', 'saldoDesde'])
  })
  it('normaliza, nomeia e lê (número inteiro do cartão nunca passa)', () => {
    const l = addContaFin([], { ...contaFinVazia('cartao'), banco: 'inter', bandeira: 'mastercard', final: '4821', saldoInicialCents: 999 }, 'a')
    expect(l[0]).toMatchObject({ banco: 'Inter', bandeira: 'Mastercard', saldoInicialCents: 0 })
    expect(nomeContaFin(l[0])).toBe('Inter Mastercard final 4821')
    expect(nomeContaFin(conta)).toBe('Conta Nubank')
    expect(parseContasFin(JSON.stringify([...l, { ...l[0], id: 'b', final: '5555444433332222' }]))).toHaveLength(1)
  })
})

describe('fatura do cartão', () => {
  it('compra antes do fechamento cai na fatura do mês; no dia ou depois, na seguinte', () => {
    expect(vencimentoFatura('2026-12-12', 13, 20)).toBe('2026-12-20')
    expect(vencimentoFatura('2026-12-13', 13, 20)).toBe('2027-01-20')
    expect(vencimentoFatura('2026-11-30', 13, 20)).toBe('2026-12-20')
  })
  it('vencimento antes do fechamento vence no mês seguinte; dia 31 vira o último do mês', () => {
    expect(vencimentoFatura('2026-12-02', 25, 5)).toBe('2027-01-05')
    expect(vencimentoFatura('2026-01-10', 20, 31)).toBe('2026-01-31')
    expect(vencimentoFatura('2026-01-25', 20, 31)).toBe('2026-02-28')
  })
  it('parcelas de compras diferentes no mesmo cartão viram uma fatura só', () => {
    const base: CompraDraft = { ref: 'c1', data: '2026-12-02', tipoLocal: 'marketplace', local: 'Shopee', loja: '', link: '', contaFinId: 'inter', forma: 'credito', parcelas: 2, primeiroVenc: '2026-12-20',
      socioId: '', devolver: false, freteCents: 0, itens: [{ ...itemVazio('outro'), nome: 'Bicos', categoria: 'Peças', precoCents: 10000 }], obs: '', jurosCents: 0 }
    const ls = [...lancamentosDaCompra(base), ...lancamentosDaCompra({ ...base, ref: 'c2', parcelas: 1, itens: [{ ...base.itens[0], precoCents: 2500 }] })]
      .map((l, i) => ({ ...l, id: `l${i}` }))
    const p = parcelasAPagar(ls, '2026-12-02', { inter: 'Inter Mastercard final 4821' })
    expect(p.map((x) => [x.descricao, x.vence, x.valor])).toEqual([['Fatura Inter Mastercard final 4821', '2026-12-20', 7500], ['Fatura Inter Mastercard final 4821', '2027-01-20', 5000]])
  })
})

describe('saldo da conta', () => {
  it('saldo inicial + recebimentos + aporte em dinheiro − despesas e faturas pagas pela conta', () => {
    const ls = [
      lanc({ id: '1', data: '2026-12-03', valorCents: 5000, contaFinId: 'nu' }), // despesa paga pela conta
      lanc({ id: '2', data: '2026-12-04', tipo: 'aporte', categoria: 'Dinheiro', valorCents: 20000, contaFinId: 'nu' }),
      lanc({ id: '3', data: '2026-12-04', tipo: 'aporte', categoria: 'Material', valorCents: 99999, contaFinId: 'nu' }), // não passa pela conta
      lanc({ id: '4', data: '2026-12-20', valorCents: 7500, contaFinId: 'inter', pagoComId: 'nu' }), // fatura paga
      lanc({ id: '5', data: '2027-01-20', valorCents: 5000, contaFinId: 'inter', aPagar: true }), // ainda a pagar
      lanc({ id: '6', data: '2026-11-30', valorCents: 1000, contaFinId: 'nu' }), // antes do saldo inicial
    ]
    const peds = [pedido({}), pedido({ id: 'q', status: 'cancelado' }), pedido({ id: 'r', contaFinId: 'outra' })]
    expect(movimentosConta(conta, ls, peds).map((m) => m.valor)).toEqual([-5000, 20000, 30000, -7500])
    expect(saldoConta(conta, ls, peds)).toBe(150000 - 5000 + 20000 + 30000 - 7500)
  })
})

describe('entrada avulsa no saldo da conta (07/12/2026)', () => {
  it('receita soma no saldo', () => {
    const conta = { id: 'c', ...contaFinVazia('conta'), banco: 'Nubank', saldoDesde: '2026-12-01', saldoInicialCents: 1000 }
    const l = { id: 'l', data: '2026-12-05', descricao: '', categoria: 'Venda avulsa', valorCents: 500, tipo: 'receita' as const, contaId: '', referente: '', socioId: '', devolver: false, vence: '', aPagar: false, compraId: '', contaFinId: 'c', pagoComId: '' }
    expect(saldoConta(conta, [l], [])).toBe(1500)
  })
})
