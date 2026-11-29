import { describe, expect, it } from 'vitest'
import { CANAIS_SUGERIDOS, type Canal } from './canais'
import { acertoVencido, addConsig, aplicarAcerto, faltasConsig, parada, parseConsig, pedidoDoAcerto, previaAcerto, situacao, somaDias, type ConsignacaoDraft } from './consignacao'
import { totais } from './pedidos'

const loja: Canal = { id: 'l1', ...CANAIS_SUGERIDOS.find((c) => c.tipo === 'loja')!, nome: 'Loja Da Ana' } // 40% para a loja
const remessa = (o: Partial<ConsignacaoDraft> = {}): ConsignacaoDraft => ({
  numero: 1, canalId: 'l1', canalNome: 'Loja Da Ana', data: '2026-11-01', acertoEm: '2026-12-01', status: 'aberta', obs: '', acertos: [],
  itens: [{ nome: 'Chaveiro', qtd: 10, precoCents: 1500, custoCents: 400, vendidas: 0, devolvidas: 0 }, { nome: 'Vaso', qtd: 2, precoCents: 6000, custoCents: 2000, vendidas: 0, devolvidas: 0 }], ...o,
})

describe('consignação', () => {
  it('confere a remessa e aponta o campo', () => {
    expect(faltasConsig(remessa({ canalNome: '', acertoEm: '2026-10-01', itens: [{ nome: '', qtd: 0, precoCents: 100, custoCents: 0, vendidas: 0, devolvidas: 0 }] })).map((f) => f.campo))
      .toEqual(['loja', 'acerto', 'item-0-nome', 'item-0-qtd'])
  })
  it('situação: peças e valor na loja', () => {
    const c = { ...remessa(), id: 'a' }
    expect(situacao(c)).toEqual({ pecasNaLoja: 12, valorNaLoja: 27000, custoNaLoja: 8000, vendidas: 0, recebido: 0 })
  })
  it('acerto: recebe o preço menos a comissão, devolve ao estoque e marca o próximo acerto', () => {
    const c = { ...remessa(), id: 'a' }
    const lanc = [{ vendidas: 6, devolvidas: 1 }, { vendidas: 0, devolvidas: 0 }]
    const p = previaAcerto(c, loja, lanc)
    expect(p).toMatchObject({ erros: [], vendas: 9000, recebe: 5400, comissao: 3600, devolve: [{ nome: 'Chaveiro', qtd: 1 }], fica: 5 })
    const d = aplicarAcerto(c, lanc, '2026-12-01', p.recebe)
    expect(d.status).toBe('aberta'); expect(d.acertoEm).toBe('2026-12-31')
    expect(situacao(d)).toMatchObject({ pecasNaLoja: 5, vendidas: 6, recebido: 5400 })
    const fim = aplicarAcerto(d, [{ vendidas: 3, devolvidas: 0 }, { vendidas: 1, devolvidas: 1 }], '2026-12-31', 0)
    expect(fim.status).toBe('encerrada'); expect(fim.acertos.length).toBe(2)
  })
  it('acerto recusa mais do que há na loja', () => {
    expect(previaAcerto({ ...remessa(), id: 'a' }, loja, [{ vendidas: 9, devolvidas: 2 }, { vendidas: 0, devolvidas: 0 }]).erros).toEqual(['Chaveiro: só há 10 na loja.'])
  })
  it('o acerto vira pedido entregue com a comissão como taxa', () => {
    const p = pedidoDoAcerto({ ...remessa(), id: 'a' }, loja, [{ vendidas: 6, devolvidas: 0 }, { vendidas: 0, devolvidas: 0 }], 7, '2026-12-01')!
    expect(p).toMatchObject({ numero: 7, status: 'entregue', canalNome: 'Loja Da Ana', taxaCents: 3600, recebidoCents: 9000 })
    expect(totais(p).lucro).toBe(9000 - 2400 - 3600)
    expect(pedidoDoAcerto({ ...remessa(), id: 'a' }, loja, [{ vendidas: 0, devolvidas: 3 }], 8, '2026-12-01')).toBeNull()
  })
  it('avisos: acerto vencido e peça parada', () => {
    const c = { ...remessa(), id: 'a' }
    expect(acertoVencido(c, '2026-12-02')).toBe(true); expect(acertoVencido(c, '2026-11-30')).toBe(false)
    expect(parada(c, '2027-01-15')).toBe(true); expect(parada(c, '2026-12-15')).toBe(false)
    expect(somaDias('2026-11-29', 30)).toBe('2026-12-29')
  })
  it('adiciona e lê de volta', () => {
    const l = addConsig([], remessa({ itens: [{ nome: 'chaveiro azul', qtd: 2, precoCents: 1000, custoCents: 300, vendidas: 0, devolvidas: 0 }] }), 'x')
    expect(l[0].itens[0].nome).toBe('Chaveiro Azul')
    expect(parseConsig(JSON.stringify(l))).toEqual(l)
  })
})
