import { describe, expect, it } from 'vitest'
import { CANAIS_SUGERIDOS, batemMeta, matrizProdutos, recebeItem, sinalMargem, type Canal } from './canais'

const canais: Canal[] = CANAIS_SUGERIDOS.map((c, i) => ({ id: `c${i}`, ...c }))
const ml = canais.find((c) => c.nome === 'Mercado Livre')!
const direta = canais.find((c) => c.nome === 'Venda Direta')!

describe('matriz produtos × canais', () => {
  it('semáforo pela meta', () => {
    expect(sinalMargem(0.31, 30)).toBe('bom'); expect(sinalMargem(0.3, 30)).toBe('bom')
    expect(sinalMargem(0.1, 30)).toBe('atencao'); expect(sinalMargem(-0.01, 30)).toBe('ruim')
  })
  it('usa as mesmas contas do canal e acha o melhor', () => {
    const m = matrizProdutos([{ id: 'a', nome: 'Suporte Alexa', custo: 1400, preco: 5490 }, { id: 'b', nome: 'Sem preço', custo: 100, preco: 0 }], canais, 30)
    expect(m.length).toBe(1)
    const c = m[0].canais.find((x) => x.canalId === ml.id)!
    expect(c.recebe).toBe(recebeItem(ml, 5490))
    expect(c.lucro).toBe(c.recebe - 1400)
    expect(m[0].melhor).toBe(direta.id) // venda direta não tem taxa
    expect(batemMeta(m, direta.id)).toBe(1)
  })
  it('produto barato vira prejuízo no marketplace e o preço da meta aparece', () => {
    const m = matrizProdutos([{ id: 'x', nome: 'Chaveiro', custo: 600, preco: 1000 }], canais, 30)
    const c = m[0].canais.find((x) => x.canalId === ml.id)!
    expect(c.sinal).toBe('ruim')
    expect(c.precoMeta).toBeGreaterThan(1000)
  })
})
