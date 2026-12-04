import { describe, expect, it } from 'vitest'
import { comPartesAtuais } from './trabalhos'
import { calculateProduct, emptyPart, type ProductInput, type SavedProduct } from './product'

const base = (extra: Partial<ProductInput> = {}): ProductInput => ({
  parts: [{ ...emptyPart(), name: 'Peça', hours: 1, lines: [{ color: 'Preto', pricePerKg: 100, modelG: 50, flushedG: 0, towerG: 0 }] }],
  bought: [], watts: 150, tariff: 1, printerPrice: 3000, lifetimeHours: 3000, laborMinutes: 0, laborRate: 20, failurePct: 0, marginPct: 50, ...extra,
})
const sp = (id: string, name: string, savedAt: string, input: ProductInput, kind: 'parte' | 'produto'): SavedProduct => ({ id, name, savedAt, input, kind })

describe('parte reaproveitada atualiza o produto (opção A)', () => {
  const v1 = sp('p1', 'Suporte', '2026-11-01T00:00:00Z', base(), 'parte')
  const v2 = sp('p2', 'Suporte', '2026-12-01T00:00:00Z', base({ parts: [{ ...emptyPart(), name: 'Peça', hours: 1, lines: [{ color: 'Preto', pricePerKg: 200, modelG: 50, flushedG: 0, towerG: 0 }] }] }), 'parte')
  const custoV1 = calculateProduct(v1.input).total
  const trofeu = sp('t1', 'Troféu', '2026-11-15T00:00:00Z', base({ bought: [{ name: 'Parte: Suporte', price: custoV1 / 100, qty: 1 }], soldPrice: 40 }), 'produto')

  it('usa o custo da versão mais nova da parte e avisa a queda da margem no preço próprio', () => {
    const r = comPartesAtuais([], [v2, v1, trofeu])
    const t = r.linhas.find((l) => l.id === 't1')!
    expect(r.produtos.find((p) => p.id === 't1')!.input.bought[0].price).toBe(calculateProduct(v2.input).total / 100)
    expect(r.mudancas).toHaveLength(1)
    const m = r.mudancas[0]
    expect(m.produto).toBe('Troféu'); expect(m.partes).toEqual(['Suporte']); expect(m.precoProprio).toBe(true)
    expect(m.custoDepois).toBeGreaterThan(m.custoAntes); expect(m.margemDepois).toBeLessThan(m.margemAntes)
    expect(t.unit).toBe(m.custoDepois)
  })
  it('sem preço próprio, o sugerido acompanha; sem mudança, nada a avisar', () => {
    const semPreco = { ...trofeu, input: { ...trofeu.input, soldPrice: undefined } }
    const r = comPartesAtuais([], [v2, v1, semPreco])
    expect(r.mudancas[0].precoProprio).toBe(false); expect(r.mudancas[0].precoDepois).toBeGreaterThan(r.mudancas[0].precoAntes)
    expect(comPartesAtuais([], [v1, trofeu]).mudancas).toEqual([])
  })
})

describe('acabamento por parte e montagem separados', () => {
  it('acabamento = minutos × peças por produto na hora; montagem fica no produto', () => {
    const i = base({ laborMinutes: 6, laborRate: 30, parts: [{ ...emptyPart(), name: 'Microfone', hours: 1, perProduct: 2, finishMinutes: 3, lines: [{ color: 'Preto', pricePerKg: 100, modelG: 50, flushedG: 0, towerG: 0 }] }] })
    const r = calculateProduct(i)
    expect(r.parts[0].finish).toBe(300) // 3 min × 2 peças = 6 min × R$ 30/h = R$ 3,00
    expect(r.assembly).toBe(300) // 6 min × R$ 30/h
    expect(r.labor).toBe(600); expect(r.finishing).toBe(300)
  })
  it('produto antigo (sem acabamento) mantém o mesmo custo', () => {
    const i = base({ laborMinutes: 10 })
    const r = calculateProduct(i)
    expect(r.finishing).toBe(0); expect(r.labor).toBe(r.assembly)
  })
})
