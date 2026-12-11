import { describe, expect, it } from 'vitest'
import { addCliente, faltasCliente, linkWhatsApp, parseClientes, clienteVazio } from './clientes'
import { addPronto, baixo, comQtd, valorCusto, valorVenda, faltasPronto, type Pronto } from './prontos'
import { resumoPorCanal, addPedido, aplicarBaixa, atrasado, devolverBaixa, diasParaEntrega, faltasPedido, historicoCliente, pedidosDoCliente, ordenarPedidos, parsePedidos, previaBaixa, proximoNumero, proximoStatus, resumoPedidos, totais, type Pedido, type PedidoDraft } from './pedidos'
import { previaInsumos, type Supply } from './supply'

const rascunho = (o: Partial<PedidoDraft> = {}): PedidoDraft => ({
  numero: 1, clienteId: 'c1', clienteNome: 'Ana', data: '2026-11-20', entrega: '2026-11-30', status: 'confirmado',
  itens: [{ nome: 'Chaveiro', qtd: 10, precoCents: 1500, custoCents: 400 }, { nome: 'Caneca', qtd: 1, precoCents: 6000, custoCents: 2500 }],
  descontoCents: 1000, freteCents: 2000, freteGratis: false, moeda: '', valorMoedaCents: 0, cotacao: 0, valorFinalCents: 0, contaFinId: '', recebidoCents: 5000, obs: '', baixas: [], canalId: '', canalNome: '', origem: '', taxaCents: 0, impostoCents: 0, ...o,
})

describe('clientes', () => {
  it('nome obrigatório, telefone e e-mail conferidos', () => {
    expect(faltasCliente(clienteVazio()).map((f) => f.campo)).toEqual(['nome'])
    expect(faltasCliente({ ...clienteVazio(), nome: 'Ana', telefone: '123', email: 'ana@' }).map((f) => f.campo)).toEqual(['telefone', 'email'])
  })
  it('padroniza, não duplica e ordena', () => {
    let l = addCliente([], { ...clienteVazio(), nome: 'joão silva', telefone: '(43) 99999-0000', email: 'JOAO@X.COM' }, 'a')
    expect(l[0]).toMatchObject({ nome: 'João Silva', email: 'joao@x.com' })
    expect(() => addCliente(l, { ...clienteVazio(), nome: 'JOÃO SILVA', telefone: '43999990000' }, 'b')).toThrow('já está')
    l = addCliente(l, { ...clienteVazio(), nome: 'ana' }, 'c')
    expect(l.map((c) => c.nome)).toEqual(['Ana', 'João Silva'])
    expect(parseClientes(JSON.stringify(l))).toEqual(l)
  })
  it('link do WhatsApp com 55', () => {
    expect(linkWhatsApp('(43) 99999-0000')).toBe('https://wa.me/5543999990000')
    expect(linkWhatsApp('+55 43 99999-0000')).toBe('https://wa.me/5543999990000')
    expect(linkWhatsApp('1234')).toBeNull()
  })
})

describe('pedidos', () => {
  it('totais: frete entra no total mas não no lucro', () => {
    const t = totais(rascunho())
    expect(t.subtotal).toBe(21000)
    expect(t.total).toBe(21000 - 1000 + 2000)
    expect(t.custo).toBe(6500)
    expect(t.lucro).toBe(20000 - 6500)
    expect(t.aReceber).toBe(22000 - 5000)
    expect(t.pagamento).toBe('parcial')
    expect(t.pecas).toBe(11)
    expect(totais(rascunho({ recebidoCents: 22000 })).pagamento).toBe('pago')
  })
  it('o que falta aponta o campo', () => {
    const f = faltasPedido(rascunho({ clienteNome: '', itens: [{ nome: '', qtd: 0, precoCents: 100, custoCents: 0 }], entrega: '2026-11-01', descontoCents: 500, recebidoCents: 0 }))
    expect(f.map((x) => x.campo)).toEqual(['cliente', 'entrega', 'item-0-nome', 'item-0-qtd', 'desconto'])
    expect(faltasPedido(rascunho({ itens: [] })).some((x) => x.campo === 'itens')).toBe(true)
    expect(faltasPedido(rascunho({ recebidoCents: 999999 })).some((x) => x.campo === 'recebido')).toBe(true)
  })
  it('etapas, atraso, prazo e número', () => {
    expect(proximoStatus('orcamento')).toBe('confirmado')
    expect(proximoStatus('pronto')).toBe('entregue')
    expect(proximoStatus('entregue')).toBeNull(); expect(proximoStatus('cancelado')).toBeNull()
    expect(atrasado({ status: 'producao', entrega: '2026-11-28' }, '2026-11-29')).toBe(true)
    expect(atrasado({ status: 'entregue', entrega: '2026-11-28' }, '2026-11-29')).toBe(false)
    expect(diasParaEntrega({ entrega: '2026-12-02' }, '2026-11-29')).toBe(3)
    expect(proximoNumero([{ numero: 3 }, { numero: 7 }])).toBe(8)
  })
  it('ordem: abertos pela entrega, depois fechados do mais novo', () => {
    const p = (numero: number, status: Pedido['status'], entrega: string) => ({ ...rascunho({ numero, status, entrega }), id: String(numero) })
    const l = ordenarPedidos([p(1, 'entregue', '2026-11-01'), p(2, 'confirmado', ''), p(3, 'producao', '2026-12-05'), p(4, 'pronto', '2026-12-01'), p(5, 'cancelado', '')])
    expect(l.map((x) => x.numero)).toEqual([4, 3, 2, 5, 1])
  })
  it('resumo do topo e histórico do cliente', () => {
    const l = [
      { ...rascunho({ numero: 1, status: 'producao', entrega: '2026-11-28' }), id: 'a' },
      { ...rascunho({ numero: 2, status: 'entregue', entrega: '2026-11-25', recebidoCents: 22000 }), id: 'b' },
      { ...rascunho({ numero: 3, status: 'cancelado' }), id: 'c' },
      { ...rascunho({ numero: 4, status: 'confirmado', entrega: '2026-12-03', clienteId: 'c2', clienteNome: 'Bia' }), id: 'd' },
    ]
    const r = resumoPedidos(l, '2026-11-29')
    expect(r).toMatchObject({ abertos: 2, atrasados: 1, semana: 1, aReceber: 17000 * 2, vendidoMes: 20000, lucroMes: 13500 })
    expect(historicoCliente(l, 'c1', 'Ana')).toEqual({ pedidos: 3, comprado: 44000, ultimo: '2026-11-20', aReceber: 17000 }) // falta receber: sem cancelados nem orçamentos
    expect(pedidosDoCliente(l, 'c2', 'Bia').map((x) => x.id)).toEqual(['d'])
  })
  it('baixa do estoque de prontos: tira o que tem, avisa o que falta e devolve', () => {
    const prontos: Pronto[] = [{ id: 'p1', nome: 'Chaveiro', qtd: 6, minimo: 0, custoCents: 400, precoCents: 1500 }]
    const { sai, falta } = previaBaixa(rascunho(), prontos)
    expect(sai).toEqual([{ prontoId: 'p1', nome: 'Chaveiro', qtd: 6 }])
    expect(falta).toEqual([{ nome: 'Chaveiro', qtd: 4 }, { nome: 'Caneca', qtd: 1 }])
    const depois = aplicarBaixa(prontos, sai)
    expect(depois[0].qtd).toBe(0)
    expect(devolverBaixa(depois, sai)[0].qtd).toBe(6)
  })
  it('adiciona padronizado e lê de volta', () => {
    const l = addPedido([], rascunho({ clienteNome: 'ana souza', itens: [{ nome: 'chaveiro azul', qtd: 2, precoCents: 1000, custoCents: 300 }], recebidoCents: 0 }), 'x')
    expect(l[0]).toMatchObject({ clienteNome: 'Ana Souza', itens: [{ nome: 'Chaveiro Azul' }] })
    expect(parsePedidos(JSON.stringify(l))).toEqual(l)
    expect(parsePedidos('[{"id":"y"}]')).toEqual([])
  })
})

describe('produtos prontos e insumos', () => {
  it('cadastro, aviso de baixo e valores', () => {
    const l = addPronto([], { nome: 'nossa senhora', qtd: 40, minimo: 5, custoCents: 300, precoCents: 1200 }, 'a')
    expect(l[0].nome).toBe('Nossa Senhora')
    expect(() => addPronto(l, { nome: 'Nossa Senhora', qtd: 1, minimo: 0, custoCents: 0, precoCents: 0 }, 'b')).toThrow('já está')
    expect(valorCusto(l)).toBe(12000); expect(valorVenda(l)).toBe(48000)
    expect(baixo(comQtd(l[0], 5))).toBe(true); expect(comQtd(l[0], -3).qtd).toBe(0)
    expect(faltasPronto({ nome: '', qtd: 1.5, minimo: 0, custoCents: 0, precoCents: 0 }).map((f) => f.campo)).toEqual(['nome', 'qtd'])
  })
  it('baixa de insumos pela produção: por peça × peças, avisa o que falta', () => {
    const est: Supply[] = [{ id: 's1', name: 'Argola', category: '', supplier: '', qty: 15, min: 0, costCents: 50 }]
    const r = previaInsumos(est, [{ nome: 'argola', qtd: 1 }, { nome: 'Corrente', qtd: 1 }], 20)
    expect(r.sai).toEqual([{ id: 's1', nome: 'Argola', qtd: 15, sobra: 0 }])
    expect(r.falta).toEqual([{ nome: 'Argola', qtd: 5 }, { nome: 'Corrente', qtd: 20 }])
  })
})

describe('pedidos com canal', () => {
  it('taxas e imposto saem do lucro; resumo por canal no mês', () => {
    const p = { ...rascunho({ canalNome: 'Shopee', taxaCents: 3000, impostoCents: 500 }), id: 'a' }
    expect(totais(p).lucro).toBe(20000 - 6500 - 3500)
    const q = { ...rascunho({ numero: 2, canalNome: 'Venda Direta', data: '2026-11-02' }), id: 'b' }
    const velho = { ...rascunho({ numero: 3, data: '2026-10-30' }), id: 'c' }
    expect(resumoPorCanal([p, q, velho], '2026-11')).toEqual([
      { canal: 'Shopee', pedidos: 1, vendido: 20000, taxas: 3500, lucro: 10000 },
      { canal: 'Venda Direta', pedidos: 1, vendido: 20000, taxas: 0, lucro: 13500 },
    ])
  })
  it('pedido antigo, sem canal, continua válido', () => {
    const { canalId: _a, canalNome: _b, origem: _c, taxaCents: _d, impostoCents: _e, ...antigo } = { ...rascunho(), id: 'x' }
    expect(parsePedidos(JSON.stringify([antigo]))[0]).toMatchObject({ canalNome: '', taxaCents: 0 })
  })
})

describe('frete grátis para o cliente', () => {
  it('não entra no total, sai do lucro e vai para o Financeiro como despesa', async () => {
    const { totais } = await import('./pedidos')
    const base = { itens: [{ nome: 'Vaso', qtd: 1, precoCents: 10000, custoCents: 4000 }], descontoCents: 0, freteCents: 2500, recebidoCents: 0 }
    expect(totais({ ...base, freteGratis: false })).toMatchObject({ total: 12500, lucro: 6000, freteCobrado: 2500, freteOficina: 0 })
    expect(totais({ ...base, freteGratis: true })).toMatchObject({ total: 10000, lucro: 3500, freteCobrado: 0, freteOficina: 2500 })
  })
})

describe('venda em moeda estrangeira', () => {
  it('pede valor e cotação; o valor final em reais vira o total e a diferença do câmbio entra no lucro', async () => {
    const { totais, validarPedido } = await import('./pedidos')
    const itens = [{ nome: 'Escultura', qtd: 1, precoCents: 27000, custoCents: 8000 }] // US$ 50 × 5,40 estimado
    expect(totais({ itens, descontoCents: 0, freteCents: 0, recebidoCents: 0, moeda: 'USD', valorFinalCents: 0 })).toMatchObject({ total: 27000, cambio: 0 })
    expect(totais({ itens, descontoCents: 0, freteCents: 0, recebidoCents: 26100, moeda: 'USD', valorFinalCents: 26100 })).toMatchObject({ total: 26100, cambio: -900, lucro: 18100, pagamento: 'pago' })
    const d = { numero: 1, clienteId: '', clienteNome: 'John', data: '2026-12-02', entrega: '', status: 'confirmado' as const, itens, descontoCents: 0, freteCents: 0, freteGratis: false,
      moeda: 'USD' as const, valorMoedaCents: 0, cotacao: 0, valorFinalCents: 0, contaFinId: '', recebidoCents: 0, obs: '', baixas: [], canalId: '', canalNome: '', origem: '', taxaCents: 0, impostoCents: 0 }
    expect(validarPedido(d)).toEqual(['Informe o valor combinado na moeda da venda.', 'Informe a cotação (quantos reais vale 1 unidade da moeda).'])
  })
})

describe('personalização do item (07/12/2026)', () => {
  it('texto ganha etapa "a montar"; sem texto não guarda etapa; pendentes saem dos abertos', async () => {
    const { normalizarPedido, personalizacoesPendentes, proximaEtapa } = await import('./pedidos')
    const base = { nome: 'caneca', qtd: 1, precoCents: 5000, custoCents: 1000 }
    const d = normalizarPedido({ ...rascunho(), itens: [{ ...base, personalizacao: '  Ana Clara ' }, { ...base, personalizacao: '', etapa: 'montado' }] } as never)
    expect(d.itens[0]).toMatchObject({ personalizacao: 'Ana Clara', etapa: 'montar' })
    expect('etapa' in d.itens[1]).toBe(false)
    expect([proximaEtapa('montar'), proximaEtapa('montado'), proximaEtapa('impresso')]).toEqual(['montado', 'impresso', null])
    const p = { ...(d as object), id: 'p', status: 'confirmado' } as never
    expect(personalizacoesPendentes([p])).toHaveLength(1)
  })
})
