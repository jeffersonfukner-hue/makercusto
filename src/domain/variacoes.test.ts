import { describe, expect, it } from 'vitest'
import { familiaDe, frasesComparacao, nomeVariacao, variacaoDe, variacoesDe } from './variacoes'
import { emptyPart, type ProductInput, type SavedProduct } from './product'
import { todasAsLinhas } from './trabalhos'

const base = (parts: ProductInput['parts'], laborMinutes = 5): ProductInput => ({ parts, bought: [], watts: 150, tariff: 1, printerPrice: 3000, lifetimeHours: 3000, laborMinutes, laborRate: 30, failurePct: 0, marginPct: 50, soldPrice: 60 })
const parte = (name: string, hours: number, modelG: number, waste: number, finishMinutes = 0) =>
  ({ ...emptyPart(), name, hours, finishMinutes, lines: [{ color: 'Branco', pricePerKg: 100, modelG, flushedG: waste, towerG: 0 }] })
const sp = (id: string, name: string, input: ProductInput, savedAt = '2026-12-01T00:00:00Z'): SavedProduct => ({ id, name, savedAt, input, kind: 'produto' })

describe('variações', () => {
  it('família e variação pelo nome', () => {
    expect(familiaDe('Presépio · Em partes')).toBe('Presépio'); expect(variacaoDe('Presépio · Em partes')).toBe('Em partes')
    expect(variacaoDe('Presépio')).toBe('Original'); expect(nomeVariacao('Presépio · Inteiro', 'Multicor')).toBe('Presépio · Multicor')
  })
  const inteiro = sp('a', 'Presépio · Inteiro', base([parte('Presépio', 10, 300, 80)]))
  const partes = sp('b', 'Presépio · Em partes', base([parte('Base', 4, 150, 10, 2), parte('Figuras', 5, 150, 10, 3)], 15))
  const outro = sp('c', 'Caneca', base([parte('Corpo', 2, 80, 5)]))
  const ps = [inteiro, partes, outro]
  const l = variacoesDe('presépio · inteiro', todasAsLinhas([], ps), ps)
  it('junta só a mesma família, com desperdício em gramas e reais e o seu tempo', () => {
    expect(l.map((x) => x.variacao)).toEqual(['Em partes', 'Inteiro'])
    const [emPartes, int] = l
    expect(int.desperdicioG).toBe(80); expect(emPartes.desperdicioG).toBe(20)
    expect(emPartes.minutosSeus).toBe(15 + 2 + 3); expect(int.minutosSeus).toBe(5)
    expect(int.desperdicio).toBeGreaterThan(emPartes.desperdicio)
  })
  it('resumo em frases aponta lucro, desperdício e tempo', () => {
    const f = frasesComparacao(l)
    expect(f.some((x) => /mais lucro por produto/.test(x))).toBe(true)
    expect(f.some((x) => /Em partes joga 60 g a menos/.test(x))).toBe(true)
    expect(f.some((x) => /Inteiro leva 1 h a mais de máquina/.test(x))).toBe(true)
    expect(f.some((x) => /Em partes pede 15 min a mais/.test(x))).toBe(true)
  })
})
