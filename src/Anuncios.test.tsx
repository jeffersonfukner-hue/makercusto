import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { Anuncios, MontarAnuncio, margemSalva, precoNoCanal } from './Anuncios'
import type { HistoricoApi } from './HistoricoAnuncios'
import { fotosLocais } from './fotosAnuncio'
import { CANAIS_SUGERIDOS, IMPOSTO_PADRAO, type Canal } from './domain/canais'
import type { Linha } from './domain/trabalhos'

const canais: Canal[] = CANAIS_SUGERIDOS.map((c, i) => ({ id: `s${i}`, ...c }))
const linha = { id: 'p1', name: 'Suporte de cabo', unit: 400, price: 2990, suggested: 2500, priceIsSuggested: false, grams: 30 } as Linha

const historico: HistoricoApi = { itens: [{ id: 'h1', produto: 'Gancho', canal: 'Shopee', publicadoEm: '2026-12-01', titulo: 'Gancho de parede', descricao: '', precoCents: 3000, sobraCents: 900, capa: '', link: '', avaliacao: 'certo', vendasInformadas: 4, nota: '', criadoEm: '' }], pedidos: [], msg: '', onAdd: async () => {}, onUpdate: async () => {}, onRemove: async () => {} }

describe('Anúncios', () => {
  it('sem produto aberto: explica e lista os produtos com a situação dos anúncios', () => {
    const html = renderToString(<Anuncios produtos={[linha]} list={[{ id: 'a', produto: 'suporte de cabo', canal: 'Shopee', dados: { titulo: 'Suporte', descricao: '', fotos: '' }, atualizadoEm: '' }]} canais={canais} imposto={IMPOSTO_PADRAO} plano="gratis" meta={30} fotos={fotosLocais} historico={historico} onSalvar={async () => {}} msg="" />)
    for (const t of ['Escolha um produto na lista', 'Suporte de cabo', 'Pronto: Shopee', 'Buscar produto']) expect(html).toContain(t)
  })
  it('preço no canal parte da margem do preço salvo e mostra quanto sobra', () => {
    const ml = canais.find((c) => c.nome === 'Mercado Livre')
    const r = precoNoCanal(linha, ml, IMPOSTO_PADRAO)
    expect(r.preco).not.toBeNull()
    expect(r.sobra).toBeGreaterThan(0)
    expect(precoNoCanal(linha, undefined, IMPOSTO_PADRAO)).toEqual({ preco: 2990, sobra: 2590 })
  })
  it('com produto aberto: prévia do canal, margem salva como partida e o que falta', () => {
    const html = renderToString(<MontarAnuncio l={linha} list={[]} canais={canais} imposto={IMPOSTO_PADRAO} plano={null} meta={30} fotos={fotosLocais} historico={historico} onSalvar={async () => {}} msg="" onTrocar={() => {}} />)
    for (const t of ['O anúncio aberto no celular', 'Na lista de busca', 'Sua foto entra aqui', 'Colocar as fotos da peça impressa', 'Meta 30%', `${margemSalva(linha)}%`]) expect(html.replace(/<!-- -->/g, '')).toContain(t)
  })
  it('margem do canal: a meta menor dá um preço menor', () => {
    const ml = canais.find((c) => c.nome === 'Mercado Livre')
    expect(precoNoCanal(linha, ml, IMPOSTO_PADRAO, 30).preco!).toBeLessThan(precoNoCanal(linha, ml, IMPOSTO_PADRAO).preco!)
  })
  it('avisa que é sugestão, na lista e no produto, e mostra o histórico', () => {
    const lista = renderToString(<Anuncios produtos={[linha]} list={[]} canais={canais} imposto={IMPOSTO_PADRAO} plano={null} meta={30} fotos={fotosLocais} historico={historico} onSalvar={async () => {}} msg="" />)
    const produto = renderToString(<MontarAnuncio l={linha} list={[]} canais={canais} imposto={IMPOSTO_PADRAO} plano={null} meta={30} fotos={fotosLocais} historico={historico} onSalvar={async () => {}} msg="" onTrocar={() => {}} />)
    for (const h of [lista, produto]) expect(h).toContain('não garantia de venda')
    for (const t of ['Deu certo', '4 vendas']) expect(lista).toContain(t)
    expect(produto).toContain('Publiquei este anúncio')
  })
})
