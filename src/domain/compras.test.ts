import { describe, expect, it } from 'vitest'
import { addCompra, dividirParcelas, insumosDaCompra, itemVazio, lancamentosDaCompra, normalizarCompra, parseCompras, porCategoria, rolosDaCompra, somarMeses, totalCompra, ultimaCompra, validarCompra, type CompraDraft } from './compras'
import { parcelasAPagar, parseLancamentos, resultadoMes, type Lancamento } from './financeiro'
import { resumoSocios } from './socios'

const fil = (p = {}) => ({ ...itemVazio('filamento'), cor: 'Verde', marca: 'Voolt3D', qtd: 3, precoCents: 9990, ...p })
const base = (p: Partial<CompraDraft> = {}): CompraDraft => ({ ref: 'r1', data: '2026-12-02', tipoLocal: 'marketplace', local: 'mercado livre', loja: 'loja x', link: '', forma: 'pix', parcelas: 1, primeiroVenc: '',
  socioId: '', devolver: false, freteCents: 0, itens: [fil()], obs: '', jurosCents: 0, contaFinId: '', ...p })
const comId = (l: ReturnType<typeof lancamentosDaCompra>): Lancamento[] => l.map((x, i) => ({ id: `l${i}`, ...x }))

describe('compras: validação e totais', () => {
  it('pede loja, itens com preço e cor, e o vencimento quando é a prazo', () => {
    expect(validarCompra(base({ local: '', itens: [] }))).toEqual(['Escolha o marketplace.', 'Adicione pelo menos um item.'])
    expect(validarCompra(base({ itens: [fil({ cor: '', precoCents: 0 })] }))).toEqual(['Item 1: informe o preço de cada.', 'Item 1: informe a cor do filamento.'])
    expect(validarCompra(base({ forma: 'credito', parcelas: 3 }))).toEqual(['Informe o vencimento da fatura (1ª parcela).'])
  })
  it('soma itens e frete; normaliza; lê', () => {
    expect(totalCompra(base({ freteCents: 2500 }))).toBe(32470)
    const n = normalizarCompra(base({ forma: 'pix', parcelas: 5, primeiroVenc: '2027-01-10' }))
    expect(n).toMatchObject({ local: 'Mercado Livre', loja: 'Loja X', parcelas: 1, primeiroVenc: '' })
    const l = addCompra([], base(), 'a')
    expect(parseCompras(JSON.stringify([...l, { id: 'x' }]))).toHaveLength(1)
  })
  it('parcelas e meses', () => {
    expect(dividirParcelas(10000, 3)).toEqual([3334, 3333, 3333])
    expect(somarMeses('2027-01-31', 1)).toBe('2027-02-28')
    expect(somarMeses('2026-12-10', 2)).toBe('2027-02-10')
  })
})

describe('compras: o que cada compra gera', () => {
  it('rolos (um por unidade, com loja e marca), insumos e categorias', () => {
    const c = normalizarCompra(base({ itens: [fil(), { ...itemVazio('insumo'), nome: 'argola', qtd: 100, precoCents: 25 }], freteCents: 1500 }))
    const rolos = rolosDaCompra(c)
    expect(rolos).toHaveLength(3)
    expect(rolos[0]).toMatchObject({ name: 'PLA Verde', supplier: 'Mercado Livre - Loja X', brand: 'Voolt3D', priceCents: 9990, weightG: 1000, compraId: 'r1' })
    expect(insumosDaCompra(c)).toEqual([{ nome: 'Argola', qtd: 100, custoCents: 25, loja: 'Mercado Livre - Loja X' }])
    expect(porCategoria(c)).toEqual([{ categoria: 'Filamento', valor: 29970 }, { categoria: 'Insumos', valor: 2500 }, { categoria: 'Frete', valor: 1500 }])
  })
  it('à vista: pago na data, por categoria; o rolo da compra não conta de novo no resultado', () => {
    const c = normalizarCompra(base({ freteCents: 1000 }))
    const l = comId(lancamentosDaCompra(c))
    expect(l.map((x) => [x.data, x.categoria, x.valorCents, x.aPagar])).toEqual([['2026-12-02', 'Filamento', 29970, false], ['2026-12-02', 'Frete', 1000, false]])
    const rolos = rolosDaCompra(c).map((r, i) => ({ id: `f${i}`, ...r }))
    const r = resultadoMes({ pedidos: [], filamentos: rolos, lancs: l, contas: [], mes: '2026-12', hoje: '2026-12-02' })
    expect(r.saiu).toBe(30970)
  })
  it('cartão em 3x: três parcelas a pagar, que só entram no resultado depois do "Paguei"', () => {
    const c = normalizarCompra(base({ forma: 'credito', parcelas: 3, primeiroVenc: '2027-01-10' }))
    const l = comId(lancamentosDaCompra(c))
    expect(l.map((x) => [x.vence, x.valorCents, x.aPagar, x.descricao])).toEqual([
      ['2027-01-10', 9990, true, 'Compra Mercado Livre - Loja X (1/3)'], ['2027-02-10', 9990, true, 'Compra Mercado Livre - Loja X (2/3)'], ['2027-03-10', 9990, true, 'Compra Mercado Livre - Loja X (3/3)'],
    ])
    expect(resultadoMes({ pedidos: [], filamentos: [], lancs: l, contas: [], mes: '2027-01', hoje: '2027-01-05' }).saiu).toBe(0)
    expect(parcelasAPagar(l, '2027-01-15').map((p) => [p.vence, p.valor, p.atrasada])).toEqual([['2027-01-10', 9990, true], ['2027-02-10', 9990, false], ['2027-03-10', 9990, false]])
    const pagos = l.map((x, i) => (i === 0 ? { ...x, aPagar: false, data: '2027-01-09' } : x))
    expect(resultadoMes({ pedidos: [], filamentos: [], lancs: pagos, contas: [], mes: '2027-01', hoje: '2027-01-09' }).saiu).toBe(9990)
    expect(parseLancamentos(JSON.stringify(pagos))).toHaveLength(3)
  })
  it('paga por sócio no cartão dele: custo agora, devolver em cada vencimento', () => {
    const c = normalizarCompra(base({ forma: 'credito', parcelas: 2, primeiroVenc: '2027-01-10', socioId: 'z', devolver: true, itens: [fil({ qtd: 15, precoCents: 10000 })] }))
    const l = comId(lancamentosDaCompra(c))
    expect(resultadoMes({ pedidos: [], filamentos: [], lancs: l, contas: [], mes: '2026-12', hoje: '2026-12-02' }).saiu).toBe(150000)
    const [r] = resumoSocios([{ id: 'z', nome: 'Zé', participacao: 50, ativo: true }], l, '2026-12-02')
    expect(r.pendentes.map((p) => [p.lanc.vence, p.saldo])).toEqual([['2027-01-10', 75000], ['2027-02-10', 75000]])
  })
  it('loja só vale dentro de marketplace; compras antigas (sem local) leem a loja como local', () => {
    expect(normalizarCompra(base({ local: 'shopee', loja: 'filamentos sp' }))).toMatchObject({ local: 'Shopee', loja: 'Filamentos Sp' })
    expect(normalizarCompra(base({ tipoLocal: 'fisica', local: 'casa do maker', loja: 'x' }))).toMatchObject({ local: 'Casa do Maker', loja: '' })
    const { local: _l, tipoLocal: _t, ...velha } = { id: 'v', ...normalizarCompra(base()) }
    expect(parseCompras(JSON.stringify([{ ...velha, loja: 'Loja Antiga' }]))[0]).toMatchObject({ local: 'Loja Antiga', loja: '', tipoLocal: 'fisica' })
  })
  it('última compra do mesmo filamento (marca, material e cor), para comprar igual', () => {
    const l = [...addCompra([], base({ ref: 'a', data: '2026-11-01', itens: [fil({ link: 'https://x' })] }), '1'), ...addCompra([], base({ ref: 'b', data: '2026-11-20', tipoLocal: 'fisica', local: 'Loja Y', loja: '', itens: [fil({ precoCents: 8900 })] }), '2')]
    expect(ultimaCompra(l, { marca: 'voolt3d', material: 'PLA', cor: 'verde' })).toEqual({ loja: 'Loja Y', data: '2026-11-20', precoCents: 8900, link: '' })
    expect(ultimaCompra(l, { marca: 'Sunlu', material: 'PLA', cor: 'Verde' })).toBeNull()
  })
})

describe('kit e juros do parcelamento (compra real de 02/12)', () => {
  it('kit de 10 copos por R$ 119,99 em 12x de R$ 10,59: estoque +10 a R$ 12,00; parcelas de R$ 10,59; juros R$ 7,09', () => {
    const c = normalizarCompra(base({ local: 'Mercado Livre', loja: 'Utensilios Modernos', forma: 'credito', parcelas: 12, primeiroVenc: '2026-12-20', jurosCents: 709,
      itens: [{ ...itemVazio('insumo'), nome: 'copo de alumínio 500ml', qtd: 1, precoCents: 11999, porEmbalagem: 10 }] }))
    expect(insumosDaCompra(c)).toEqual([{ nome: 'Copo de Alumínio 500ml', qtd: 10, custoCents: 1200, loja: 'Mercado Livre - Utensilios Modernos' }])
    const l = lancamentosDaCompra(c)
    const porParcela = new Map<string, number>()
    for (const x of l) porParcela.set(x.vence, (porParcela.get(x.vence) ?? 0) + x.valorCents)
    expect([...porParcela.values()]).toEqual(Array(12).fill(1059))
    expect(l.filter((x) => x.categoria === 'Juros e tarifas').reduce((t, x) => t + x.valorCents, 0)).toBe(709)
  })
  it('total com juros menor que a compra é erro', () => {
    expect(validarCompra(base({ forma: 'credito', parcelas: 3, primeiroVenc: '2027-01-10', jurosCents: -100 }))).toEqual(['O total com juros não pode ser menor que o valor da compra.'])
  })
})
