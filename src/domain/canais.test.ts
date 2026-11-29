import { describe, expect, it } from 'vitest'
import { CANAIS_SUGERIDOS, addCanal, faltasCanal, naZonaMorta, precoMinimo, precoParaMargem, recebeItem, taxaItem, taxasPedido, taxaVelha, zonasMortas, parseImposto, type Canal } from './canais'

const canal = (nome: string): Canal => ({ id: nome, ...CANAIS_SUGERIDOS.find((c) => c.nome === nome)! })
const shopee = canal('Shopee'); const tiktok = canal('TikTok Shop'); const ml = canal('Mercado Livre'); const direta = canal('Venda Direta'); const loja = canal('Loja (Consignação)')

describe('taxas por canal (exemplos de docs/PLANO_CANAIS.md)', () => {
  it('Shopee: R$ 79,99 recebe R$ 59,49 e R$ 80 recebe R$ 52,80', () => {
    expect(recebeItem(shopee, 7999)).toBe(5949)
    expect(recebeItem(shopee, 8000)).toBe(5280)
    expect(recebeItem(shopee, 12990)).toBe(9171)
  })
  it('Shopee: zonas mortas de R$ 80 a R$ 87,77, R$ 100 a R$ 104,63 e R$ 200 a R$ 206,95', () => {
    expect(zonasMortas(shopee)).toEqual([[8000, 8777], [10000, 10463], [20000, 20695]])
    expect(naZonaMorta(shopee, 8200)).toEqual([8000, 8777])
    expect(naZonaMorta(shopee, 8778)).toBeUndefined()
  })
  it('TikTok: degrau em R$ 50 sem zona morta; programa de frete com teto', () => {
    expect(recebeItem(tiktok, 4999)).toBe(4099)
    expect(recebeItem(tiktok, 5000)).toBe(4100)
    expect(zonasMortas(tiktok)).toEqual([])
    const comFrete = { ...tiktok, programaPct: 6, programaTetoCents: 5000 }
    expect(taxaItem(comFrete, 10000)).toBe(600 + 600 + 600)
    expect(taxaItem(comFrete, 100000)).toBe(6000 + 600 + 5000)
  })
  it('Mercado Livre: a partir de R$ 79 entra a parte do frete', () => {
    expect(taxaItem(ml, 7899)).toBe(948 + 650)
    expect(taxaItem(ml, 7900)).toBe(948 + 1385)
    expect(zonasMortas(ml)[0][0]).toBe(7900)
  })
  it('tarifa fixa nunca passa de metade do preço', () => {
    expect(taxaItem(shopee, 600)).toBe(120 + 300)
  })
  it('venda direta: só o pagamento; loja: a comissão da loja', () => {
    expect(taxaItem(direta, 5000)).toBe(0)
    expect(taxaItem({ ...direta, pagamentoPct: 4.99 }, 10000)).toBe(499)
    expect(recebeItem(loja, 5000)).toBe(3000)
  })
  it('imposto: MEI não cobra por venda; Simples cobra o percentual', () => {
    expect(recebeItem(direta, 10000, { regime: 'mei', pct: 6 })).toBe(10000)
    expect(recebeItem(direta, 10000, { regime: 'simples', pct: 6 })).toBe(9400)
    expect(parseImposto('lixo')).toEqual({ regime: 'mei', pct: 0 })
  })
})

describe('preço por canal', () => {
  it('preço para a margem cabe na faixa e dá a margem', () => {
    for (const c of [shopee, tiktok, ml, direta, loja]) {
      const p = precoParaMargem(c, 1500, 30)!
      expect(p).not.toBeNull()
      expect(recebeItem(c, p) - 1500).toBeGreaterThanOrEqual(Math.round(p * 0.3))
      expect(recebeItem(c, p - 1) - 1500 < Math.round((p - 1) * 0.3) || naZonaMorta(c, p - 1) !== undefined).toBe(true)
    }
  })
  it('Shopee: produto de custo alto pula a zona morta', () => {
    const p = precoParaMargem(shopee, 4500, 10)!
    expect(naZonaMorta(shopee, p)).toBeUndefined()
  })
  it('preço mínimo sem prejuízo e margem impossível', () => {
    expect(recebeItem(shopee, precoMinimo(shopee, 1000)!)).toBeGreaterThanOrEqual(1000)
    expect(precoParaMargem(loja, 1000, 60)).toBeNull()
  })
  it('taxas do pedido somam por item e imposto vai sobre as vendas', () => {
    expect(taxasPedido(shopee, [{ qtd: 3, precoCents: 3000 }], 9000)).toEqual({ taxa: 3 * (600 + 450), imposto: 0 })
    expect(taxasPedido(undefined, [{ qtd: 1, precoCents: 3000 }], 3000, { regime: 'simples', pct: 6 })).toEqual({ taxa: 0, imposto: 180 })
  })
})

describe('cadastro de canal', () => {
  it('confere faixas e aponta o campo', () => {
    const d = { ...CANAIS_SUGERIDOS[2], nome: '', faixas: [{ ateCents: 5000, pct: 20, fixaCents: 0, freteCents: 0 }, { ateCents: 4000, pct: 120, fixaCents: 0, freteCents: 0 }] }
    expect(faltasCanal(d).map((x) => x.campo)).toEqual(['nome', 'faixa-1-ate', 'faixa-1-pct'])
    expect(addCanal([], CANAIS_SUGERIDOS[0], 'a')[0].nome).toBe('Venda Direta')
  })
  it('aviso de taxa velha depois de 90 dias', () => {
    expect(taxaVelha({ conferidoEm: '2026-08-01' }, new Date('2026-11-29'))).toBe(true)
    expect(taxaVelha({ conferidoEm: '2026-11-01' }, new Date('2026-11-29'))).toBe(false)
  })
})
