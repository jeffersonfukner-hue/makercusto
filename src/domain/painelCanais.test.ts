import { describe, expect, it } from 'vitest'
import { canaisDoPainel, pedidosDoCanal, resumoCanal, ultimosMeses, lucroPorProduto } from './analises'
import type { Pedido } from './pedidos'

const ped = (x: Partial<Pedido>): Pedido => ({ id: 'p', numero: 1, clienteId: '', clienteNome: 'Ana', data: '2026-12-05', entrega: '', status: 'entregue',
  itens: [{ nome: 'Vaso', qtd: 2, precoCents: 5000, custoCents: 2000 }], descontoCents: 0, freteCents: 0, recebidoCents: 0, freteGratis: false,
  moeda: '', valorMoedaCents: 0, cotacao: 0, valorFinalCents: 0, contaFinId: '', obs: '', baixas: [], canalId: '', canalNome: 'Mercado Livre', origem: '', taxaCents: 1200, impostoCents: 0, ...x })

describe('painel de canais', () => {
  const l = [ped({}), ped({ canalNome: 'Shopee', itens: [{ nome: 'Chaveiro', qtd: 5, precoCents: 1500, custoCents: 300 }], taxaCents: 2000 }),
    ped({ canalNome: '', data: '2026-11-10' }), ped({ status: 'cancelado' }), ped({ canalNome: 'mercado livre', data: '2026-10-02' })]
  it('botões: cadastrados primeiro, depois os que só aparecem em pedidos, sem repetir', () => {
    expect(canaisDoPainel(['Venda Direta', 'Mercado Livre'], l)).toEqual(['Venda Direta', 'Mercado Livre', 'Shopee', 'Sem canal'])
  })
  it('filtra o canal sem diferença de maiúscula e junta pedido sem canal', () => {
    expect(pedidosDoCanal(l, 'Mercado Livre').length).toBe(3)
    expect(pedidosDoCanal(l, 'Sem canal').length).toBe(1)
  })
  it('resumo usa as mesmas contas das Análises', () => {
    const ml = pedidosDoCanal(l, 'Mercado Livre')
    const r = resumoCanal(ml, '2026-10-01')
    expect(r.pedidos).toBe(2) // o cancelado não conta
    expect(r.vendido).toBe(20000)
    expect(r.taxas).toBe(2400)
    expect(r.ticket).toBe(10000)
    expect(r.margem).toBeCloseTo(r.lucro / r.vendido)
    expect(resumoCanal([], '2026-10-01')).toEqual({ pedidos: 0, vendido: 0, taxas: 0, lucro: 0, margem: 0, ticket: 0 })
    expect(ultimosMeses(ml, '2026-12-07', 6).map((m) => m.pedidos)).toEqual([0, 0, 0, 1, 0, 1])
    expect(lucroPorProduto(pedidosDoCanal(l, 'Shopee'), '2026-10-01', [])[0].nome).toBe('Chaveiro')
  })
})
