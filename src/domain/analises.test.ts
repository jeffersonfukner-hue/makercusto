import { describe, expect, it } from 'vitest'
import { destaques, inicioPeriodo, lucroPorCanal, lucroPorProduto, ultimosMeses } from './analises'
import type { Pedido } from './pedidos'
import type { Linha } from './trabalhos'

const ped = (x: Partial<Pedido>): Pedido => ({ id: 'p', numero: 1, clienteId: '', clienteNome: 'Ana', data: '2026-12-02', entrega: '', status: 'entregue',
  itens: [{ nome: 'Caneca', qtd: 2, precoCents: 5000, custoCents: 2000 }], descontoCents: 0, freteCents: 0, recebidoCents: 0, freteGratis: false,
  moeda: '', valorMoedaCents: 0, cotacao: 0, valorFinalCents: 0, contaFinId: '', obs: '', baixas: [], canalId: '', canalNome: 'Direta', origem: '', taxaCents: 0, impostoCents: 0, ...x })
const linha = (name: string, hours: number, pieces = 1) => ({ id: name, name, savedAt: '2026-12-01T10:00:00Z', hours, pieces }) as unknown as Linha

describe('análises', () => {
  it('período e últimos 12 meses (sem orçamento e cancelado)', () => {
    expect(inicioPeriodo('mes', '2026-12-05')).toBe('2026-12-01')
    expect(inicioPeriodo('3m', '2026-02-10')).toBe('2025-12-01')
    expect(inicioPeriodo('12m', '2026-12-05')).toBe('2026-01-01')
    const m = ultimosMeses([ped({}), ped({ data: '2026-11-20' }), ped({ status: 'orcamento' }), ped({ status: 'cancelado' }), ped({ data: '2025-11-30' })], '2026-12-05')
    expect(m).toHaveLength(12)
    expect(m[0].mes).toBe('2026-01')
    expect(m.slice(-2).map((x) => [x.mes, x.pedidos, x.vendido, x.lucro])).toEqual([['2026-11', 1, 10000, 6000], ['2026-12', 1, 10000, 6000]])
  })
  it('lucro por produto divide o lucro do pedido pelo valor do item e calcula lucro por hora', () => {
    const p = ped({ descontoCents: 2000, taxaCents: 1000, itens: [{ nome: 'Caneca', qtd: 2, precoCents: 5000, custoCents: 2000 }, { nome: 'Chaveiro', qtd: 10, precoCents: 1000, custoCents: 300 }] })
    const r = lucroPorProduto([p], '2026-12-01', [linha('Caneca', 4), linha('Chaveiro', 5, 10)])
    // pedido: vendas 20000 - 2000 = 18000; custo 4000 + 3000; taxas 1000 -> lucro 10000, metade para cada item
    expect(r.map((x) => [x.nome, x.pecas, x.vendido, x.lucro, x.horas, x.lucroHora])).toEqual([['Caneca', 2, 9000, 5000, 8, 625], ['Chaveiro', 10, 9000, 5000, 5, 1000]])
  })
  it('produto sem cálculo fica sem lucro por hora; canal e destaques', () => {
    const l = [ped({}), ped({ id: 'b', canalNome: 'Mercado Livre', taxaCents: 3000, itens: [{ nome: 'Troféu', qtd: 1, precoCents: 9000, custoCents: 9500 }] })]
    const prod = lucroPorProduto(l, '2026-12-01', [linha('Caneca', 2)])
    expect(prod.find((x) => x.nome === 'Troféu')?.lucroHora).toBeNull()
    const can = lucroPorCanal(l, '2026-12-01')
    expect(can.map((x) => [x.canal, x.lucro])).toEqual([['Direta', 6000], ['Mercado Livre', -3500]])
    expect(destaques(prod, can)).toEqual(['Mais lucro: Caneca', 'Caneca também é o melhor por hora de máquina', 'Canal que mais rendeu: Direta', 'Troféu deu prejuízo no período: confira o preço'])
  })
})
