import { describe, expect, it } from 'vitest'
import { CANAIS_SUGERIDOS, IMPOSTO_PADRAO, recebeItem, type Canal } from './canais'
import { cascata, faixasDoCanal, precoCheio } from './precoCanal'

const canal = (nome: string): Canal => ({ id: nome, ...CANAIS_SUGERIDOS.find((c) => c.nome === nome)! })
const shopee = canal('Shopee')
const simples = { regime: 'simples' as const, pct: 4 }

describe('cascata do preço num canal', () => {
  it('Shopee até R$ 79,99: 20% + R$ 4,50, e o lucro bate com recebeItem', () => {
    const k = cascata(shopee, 2000, 500, simples)
    expect(k.comissao).toBe(400)
    expect(k.fixa).toBe(450)
    expect(k.imposto).toBe(80)
    expect(k.lucro).toBe(recebeItem(shopee, 2000, simples) - 500)
  })
  it('tarifa fixa limitada a metade do preço em item muito barato', () => {
    expect(cascata(shopee, 600, 100, IMPOSTO_PADRAO).fixa).toBe(300)
  })
  it('troca de faixa: R$ 120 na Shopee usa 14% + R$ 20', () => {
    const k = cascata(shopee, 12000, 3000, IMPOSTO_PADRAO)
    expect([k.comissao, k.fixa]).toEqual([1680, 2000])
  })
})

describe('preço "de" para promoção', () => {
  it('20% de desconto sobre R$ 13,13 dá R$ 16,41 (paga R$ 13,13)', () => {
    expect(precoCheio(1313, 20)).toBe(1641)
  })
  it('sem desconto não há preço "de"', () => {
    expect(precoCheio(1313, 0)).toBeNull()
  })
})

describe('piso e alvo', () => {
  it('piso tem lucro zero ou mais, alvo bate a margem', () => {
    const { piso, alvo } = faixasDoCanal(shopee, 500, 20, simples)
    expect(recebeItem(shopee, piso!, simples) - 500).toBeGreaterThanOrEqual(0)
    expect(cascata(shopee, alvo!, 500, simples).margem).toBeGreaterThanOrEqual(0.2)
    expect(alvo!).toBeGreaterThan(piso!)
  })
})
