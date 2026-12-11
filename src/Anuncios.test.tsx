import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { Anuncios, precoNoCanal } from './Anuncios'
import { CANAIS_SUGERIDOS, IMPOSTO_PADRAO, type Canal } from './domain/canais'
import type { Linha } from './domain/trabalhos'

const canais: Canal[] = CANAIS_SUGERIDOS.map((c, i) => ({ id: `s${i}`, ...c }))
const linha = { id: 'p1', name: 'Suporte de cabo', unit: 400, price: 2990, suggested: 2500, priceIsSuggested: false, grams: 30 } as Linha

describe('Anúncios', () => {
  it('sem produto aberto: explica e lista os produtos com a situação dos anúncios', () => {
    const html = renderToString(<Anuncios produtos={[linha]} list={[{ id: 'a', produto: 'suporte de cabo', canal: 'Shopee', dados: { titulo: 'Suporte', descricao: '', fotos: '' }, atualizadoEm: '' }]} canais={canais} imposto={IMPOSTO_PADRAO} plano="gratis" onSalvar={async () => {}} msg="" />)
    for (const t of ['Escolha um produto na lista', 'Suporte de cabo', 'Pronto: Shopee', 'Buscar produto']) expect(html).toContain(t)
  })
  it('preço no canal parte da margem do preço salvo e mostra quanto sobra', () => {
    const ml = canais.find((c) => c.nome === 'Mercado Livre')
    const r = precoNoCanal(linha, ml, IMPOSTO_PADRAO)
    expect(r.preco).not.toBeNull()
    expect(r.sobra).toBeGreaterThan(0)
    expect(precoNoCanal(linha, undefined, IMPOSTO_PADRAO)).toEqual({ preco: 2990, sobra: 2590 })
  })
})
