import { describe, expect, it } from 'vitest'
import { entregasPerto, relatorioPedidos, type Pedido } from './pedidos'
import { docPedido, textoDoc } from './recibo'

const ped = (x: Partial<Pedido>): Pedido => ({ id: 'p', numero: 7, clienteId: 'c1', clienteNome: 'Ana Souza', data: '2026-12-01', entrega: '2026-12-10', status: 'confirmado',
  itens: [{ nome: 'Caneca do Flamengo · CRF', qtd: 2, precoCents: 5000, custoCents: 2000 }], descontoCents: 1000, freteCents: 2000, recebidoCents: 5000, freteGratis: false,
  moeda: '', valorMoedaCents: 0, cotacao: 0, valorFinalCents: 0, contaFinId: '', obs: '', baixas: [], canalId: '', canalNome: '', origem: '', taxaCents: 0, impostoCents: 0, ...x })
const n = (s: string) => s.replace(/\s/g, ' ')

describe('recibo e orçamento', () => {
  it('recibo com desconto, frete, recebido e falta pagar', () => {
    const d = docPedido(ped({}), 'Aurora One')
    expect(d.titulo).toBe('Recibo')
    expect(d.contas.map((c) => `${c.rotulo}=${n(c.valor)}`)).toEqual(['Subtotal=R$ 100,00', 'Desconto=- R$ 10,00', 'Frete=R$ 20,00', 'Total=R$ 110,00', 'Recebido=R$ 50,00', 'Falta pagar=R$ 60,00'])
    const t = n(textoDoc(d))
    expect(t).toContain('*Recibo #7* · Aurora One')
    expect(t).toContain('2 × Caneca do Flamengo · CRF: R$ 100,00 (R$ 50,00 cada)')
  })
  it('orçamento não mostra pagamento e avisa que pode mudar; frete grátis aparece', () => {
    const d = docPedido(ped({ status: 'orcamento', freteGratis: true, obs: 'Nome Pedro' }), '')
    expect(d.titulo).toBe('Orçamento')
    expect(d.contas.map((c) => c.rotulo)).toEqual(['Subtotal', 'Desconto', 'Frete', 'Total'])
    expect(d.rodape).toEqual(['Prazo de entrega: 10/12/2026', 'Observações: Nome Pedro', 'Orçamento sujeito a confirmação. Valores podem mudar se o pedido mudar.'])
  })
})

describe('relatório e entregas', () => {
  const l = [ped({}), ped({ id: 'b', numero: 8, data: '2026-12-03', recebidoCents: 11000 }), ped({ id: 'c', numero: 9, clienteId: 'c2', clienteNome: 'Bruno', data: '2026-12-04' }),
    ped({ id: 'd', numero: 10, status: 'cancelado' }), ped({ id: 'o', numero: 12, status: 'orcamento' }), ped({ id: 'e', numero: 11, data: '2026-11-20' })]
  it('por cliente no período, sem cancelados nem orçamentos', () => {
    const r = relatorioPedidos(l, '2026-12-01', '2026-12-31')
    expect(r.linhas.map((x) => [x.cliente, x.pedidos, x.vendido, x.aReceber])).toEqual([['Ana Souza', 2, 18000, 6000], ['Bruno', 1, 9000, 6000]])
    expect(r.total).toMatchObject({ pedidos: 3, pecas: 6, vendido: 27000, lucro: 27000 - 12000 })
  })
  it('entregas atrasadas e perto; orçamento e entregue ficam de fora', () => {
    const e = entregasPerto([ped({ entrega: '2026-12-08' }), ped({ id: 'x', numero: 2, entrega: '2026-12-02' }), ped({ id: 'y', numero: 3, entrega: '2026-12-20' }),
      ped({ id: 'z', numero: 4, entrega: '2026-12-06', status: 'orcamento' }), ped({ id: 'w', numero: 5, entrega: '2026-12-01', status: 'entregue' })], '2026-12-05')
    expect(e.map((x) => [x.pedido.numero, x.dias])).toEqual([[2, -3], [7, 3]])
  })
})
