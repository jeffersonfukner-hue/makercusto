import { describe, expect, it } from 'vitest'
import { diasAte, dataEmDias, planoProducao, validarPlano } from './producao'
import type { Linha } from './trabalhos'

const l = { id: 'a', name: 'Brasão', savedAt: '', kind: 'produto', origem: 'produto', unit: 1000, total: 1000, price: 2500, suggested: 2500, priceIsSuggested: true,
  profitPerUnit: 1500, profitPerHour: 0, revenue: 2500, gross: 1500, grossPct: 0.6, hours: 2, pieces: 1, comp: { material: 0, energy: 0, machine: 0, labor: 0, failure: 0 } } as Linha

describe('planoProducao', () => {
  it('1000 peças de 2 h em 1 impressora, 20 h por dia', () => {
    const p = planoProducao(l, 1000, 20, 1)
    expect(p.horasMaquina).toBe(2000)
    expect(p.pecasPorDia).toBe(10)
    expect(p.dias).toBe(100)
    expect(p.custo).toBe(1_000_000)
    expect(p.receita).toBe(2_500_000)
    expect(p.lucro).toBe(1_500_000)
    expect(p.lucroPorDia).toBe(15_000)
    expect(p.margem).toBeCloseTo(0.6)
  })
  it('duas impressoras dividem o prazo', () => expect(planoProducao(l, 1000, 20, 2).dias).toBe(50))
  it('arredonda dias para cima', () => expect(planoProducao(l, 25, 20, 1).dias).toBe(3))
  it('lote com várias peças usa horas por peça', () => {
    const lote = { ...l, hours: 4, pieces: 4 } as Linha
    expect(planoProducao(lote, 40, 20, 1).horasMaquina).toBe(40)
  })
  it('valida entradas', () => {
    expect(validarPlano(0, 20, 1)).toHaveLength(1)
    expect(validarPlano(10, 30, 1)).toHaveLength(1)
    expect(validarPlano(10, 20, 0)).toHaveLength(1)
    expect(() => planoProducao(l, 0, 20, 1)).toThrow()
  })
})

import { filamentoParaProduzir, impressorasNecessarias, pecasNoPrazo, validarPrazo } from './producao'
describe('respostas rápidas', () => {
  const lg = { ...l, grams: 50 } as Linha // 2 h e 50 g por peça
  it('peças em 30 dias', () => {
    expect(pecasNoPrazo(lg, 30, 20, 1)).toBe(300)
    expect(pecasNoPrazo(lg, 30, 20, 3)).toBe(900)
  })
  it('impressoras para 1000 peças em 30 dias', () => expect(impressorasNecessarias(lg, 1000, 30, 20)).toBe(4))
  it('no mínimo 1 impressora', () => expect(impressorasNecessarias(lg, 1, 30, 20)).toBe(1))
  it('filamento em kg e rolos', () => {
    const f = filamentoParaProduzir(lg, 1000)
    expect(f.gramas).toBe(50000); expect(f.kg).toBe(50); expect(f.rolos).toBe(50)
    expect(filamentoParaProduzir(lg, 21).rolos).toBe(2)
  })
  it('valida o prazo', () => { expect(validarPrazo(0)).toHaveLength(1); expect(validarPrazo(30)).toEqual([]) })
})

import { energiaKwh, pontoEquilibrio } from './producao'
describe('energia e ponto de equilíbrio', () => {
  const lg = { ...l, watts: 150, printerPrice: 350000, comp: { ...l.comp, machine: 100 } } as Linha // 2 h/peça, lucro 1500
  it('kWh', () => expect(energiaKwh(lg, 1000)).toBeCloseTo(300))
  it('equilíbrio da impressora', () => {
    const e = pontoEquilibrio(lg, 1, 20)!
    expect(e.porPeca).toBe(1600)
    expect(e.pecas).toBe(219) // 350000 / 1600 = 218,75
    expect(e.dias).toBe(22) // 219 × 2 h ÷ 20 h
  })
  it('sem lucro, sem equilíbrio', () => expect(pontoEquilibrio({ ...lg, profitPerUnit: -500 } as Linha, 1, 20)).toBeNull())
})

describe('data de entrega', () => {
  const hoje = new Date(2026, 10, 29, 15, 0)
  it('converte data em dias e dias em data', () => {
    expect(diasAte('2026-12-29', hoje)).toBe(30)
    expect(dataEmDias(30, hoje)).toBe('2026-12-29')
  })
  it('data de hoje, passada ou inválida dá 0', () => {
    expect(diasAte('2026-11-29', hoje)).toBe(0); expect(diasAte('2026-11-01', hoje)).toBe(0); expect(diasAte('', hoje)).toBe(0)
  })
})
