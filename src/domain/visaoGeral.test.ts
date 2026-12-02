import { describe, expect, it } from 'vitest'
import { corAproximada, margensProdutos, numerosDoMes, rolosEmUso } from './visaoGeral'
import type { Linha } from './trabalhos'
import type { Filament } from './filament'
import type { Pedido } from './pedidos'

const linha = (x: Partial<Linha>): Linha => ({ id: 'l', name: 'P', savedAt: '', kind: 'produto', origem: 'produto', unit: 300, total: 300, price: 1500, suggested: 1500, priceIsSuggested: false,
  profitPerUnit: 1200, profitPerHour: 400, revenue: 1500, gross: 1200, grossPct: 0.8, hours: 1, grams: 10, watts: 100, printerPrice: 0, pieces: 1,
  comp: {} as Linha['comp'], cores: [], itens: [], ...x } as Linha)
const rolo = (x: Partial<Filament>): Filament => ({ id: 'r', name: 'PLA Preto', supplier: '', brand: '', material: 'PLA', color: 'Preto', priceCents: 10000, weightG: 1000, boughtAt: '2026-11-01', ...x })
const pedido = (x: Partial<Pedido>): Pedido => ({ id: 'p', numero: 1, clienteId: '', clienteNome: 'Ana', data: '2026-11-10', entrega: '2026-11-20', status: 'entregue',
  itens: [{ nome: 'Chaveiro', qtd: 10, precoCents: 1500, custoCents: 300 } as Pedido['itens'][number]], descontoCents: 0, freteCents: 0, freteGratis: false, moeda: '', valorMoedaCents: 0, cotacao: 0, valorFinalCents: 0, contaFinId: '', recebidoCents: 15000,
  obs: '', baixas: [], canalId: '', canalNome: '', origem: '', taxaCents: 0, impostoCents: 0, ...x })

describe('visão geral do painel', () => {
  it('números do mês: vendido, lucro, a receber, atrasados e lucro por hora médio', () => {
    const n = numerosDoMes([pedido({}), pedido({ id: 'q', status: 'pronto', entrega: '2026-11-28', recebidoCents: 5000 })],
      [linha({ profitPerHour: 400 }), linha({ id: 'b', profitPerHour: 600 }), linha({ id: 'c', hours: 0, profitPerHour: 0 })], '2026-11-30')
    expect(n).toEqual({ vendido: 15000, lucro: 12000, aReceber: 10000, atrasados: 1, entregues: 1, lucroHora: 500 })
    expect(numerosDoMes([], [], '2026-11-30').lucroHora).toBeNull()
  })
  it('margem dos produtos: só produtos com preço, da maior para a menor', () => {
    const m = margensProdutos([linha({ id: 'a', name: 'Caneca', unit: 2380, price: 8900 }), linha({ id: 'b', name: 'Chaveiro', unit: 310, price: 1500 }),
      linha({ id: 'c', name: 'Base', kind: 'parte' }), linha({ id: 'd', name: 'Sem preço', price: 0 })])
    expect(m.map((x) => x.nome)).toEqual(['Chaveiro', 'Caneca'])
    expect(m[0].margem).toBeCloseTo(0.793, 3)
  })
  it('rolos em uso: em uso primeiro, sem os que acabaram, com aviso de acabando', () => {
    const r = rolosEmUso([rolo({ id: 'a', name: 'PLA Branco', color: 'Branco', usedG: 910 }), rolo({ id: 'b', status: 'em_uso', usedG: 180 }),
      rolo({ id: 'c', status: 'acabou' }), rolo({ id: 'd', name: 'PETG Azul Petróleo', color: 'Azul petróleo', usedG: 590 })])
    expect(r.map((x) => x.nome)).toEqual(['PLA Preto', 'PLA Branco', 'PETG Azul Petróleo'])
    expect(r[1]).toMatchObject({ restante: 90, acabando: true, cor: '#f2f2ee' })
    expect(r[0].acabando).toBe(false)
    expect(corAproximada('Azul petróleo')).toBe('#2f6fd6'); expect(corAproximada('Silk mágico')).toBe('#9aa3a9')
  })
})
