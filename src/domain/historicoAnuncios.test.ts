import { describe, expect, it } from 'vitest'
import { fimDoAnuncio, historicoDoProduto, jaEstaNoAr, parsePublicados, validarPublicado, vendasDoAnuncio, vendasParaMostrar, type Publicado } from './historicoAnuncios'
import type { Pedido } from './pedidos'

const pub = (id: string, publicadoEm: string, m: Partial<Publicado> = {}): Publicado => ({ id, produto: 'Ovo Porta-Cascas', canal: 'Shopee', publicadoEm, titulo: 'Porta cascas', descricao: 'x', precoCents: 9592, sobraCents: 2878, capa: '', link: '', avaliacao: '', vendasInformadas: null, nota: '', criadoEm: `${publicadoEm}T10:00:00Z`, ...m })
const ped = (data: string, qtd: number, m: object = {}) => ({ data, status: 'entregue', canalNome: 'Shopee', itens: [{ nome: 'Ovo Porta-cascas', qtd, precoCents: 1, custoCents: 1 }, { nome: 'Outro', qtd: 9, precoCents: 1, custoCents: 1 }], ...m }) as unknown as Pedido

describe('histórico de anúncios', () => {
  const l = [pub('1', '2026-12-01'), pub('2', '2026-12-10'), pub('ml', '2026-12-05', { canal: 'Mercado Livre' }), pub('x', '2026-12-03', { produto: 'Vaso' })]
  it('cada anúncio vale até o próximo do mesmo produto e canal', () => {
    expect(historicoDoProduto(l, 'ovo porta-cascas').map((p) => p.id)).toEqual(['2', 'ml', '1'])
    expect(fimDoAnuncio(l, l[0])).toBe('2026-12-10')
    expect(fimDoAnuncio(l, l[1])).toBeNull()
    expect(fimDoAnuncio(l, l[2])).toBeNull()
  })
  it('conta só as vendas do produto, no canal e no período', () => {
    const pedidos = [ped('2026-11-30', 1), ped('2026-12-01', 2), ped('2026-12-09', 1), ped('2026-12-10', 5), ped('2026-12-02', 7, { canalNome: 'Mercado Livre' }), ped('2026-12-02', 7, { status: 'cancelado' })]
    expect(vendasDoAnuncio(l, l[0], pedidos)).toBe(3)
    expect(vendasDoAnuncio(l, l[1], pedidos)).toBe(5)
    expect(vendasParaMostrar(l, { ...l[0], vendasInformadas: 0 }, pedidos)).toBe(0)
  })
  it('não repete o que já está no ar', () => {
    expect(jaEstaNoAr(l, pub('n', '2026-12-20'))).toBe(true)
    expect(jaEstaNoAr(l, pub('n', '2026-12-20', { precoCents: 8000 }))).toBe(false)
    expect(jaEstaNoAr([], pub('n', '2026-12-20'))).toBe(false)
  })
  it('valida e lê o que foi guardado', () => {
    expect(validarPublicado(pub('1', '2026-12-01'))).toEqual([])
    expect(validarPublicado(pub('1', '', { titulo: ' ', link: 'shopee.com', vendasInformadas: 1.5 }))).toHaveLength(4)
    expect(parsePublicados(JSON.stringify([l[0], { ...l[1], avaliacao: 'otimo' }, { id: 'z' }]))).toEqual([l[0], l[1]])
    expect(parsePublicados('{')).toEqual([])
  })
})
