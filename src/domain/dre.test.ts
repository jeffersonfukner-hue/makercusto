import { describe, expect, it } from 'vitest'
import { ajustarGrupo, grupoPadrao, montarDre, parsePlano, planilhaRelatorios, porContraparte, porForma } from './dre'
import type { Lancamento } from './financeiro'
import type { Pedido } from './pedidos'

const L = (o: Partial<Lancamento>) => ({ id: Math.random().toString(), data: '2026-12-05', descricao: '', categoria: '', valorCents: 0, tipo: 'despesa', contaId: '', referente: '', socioId: '',
  devolver: false, vence: '', aPagar: false, compraId: '', contaFinId: '', pagoComId: '', ...o }) as Lancamento
const P = (o: Partial<Pedido>) => ({ id: 'p', numero: 1, clienteId: '', clienteNome: 'Ana', data: '2026-12-02', entrega: '2026-12-04', status: 'entregue', descontoCents: 0, freteCents: 0, recebidoCents: 10000,
  freteGratis: false, moeda: '', valorFinalCents: 0, cotacao: 0, contaFinId: '', obs: '', baixas: [], canalId: '', canalNome: '', origem: '', taxaCents: 1000, impostoCents: 600,
  itens: [{ nome: 'Caneca', qtd: 2, precoCents: 5000, custoCents: 1500 }], ...o }) as Pedido

const lancs = [
  L({ tipo: 'receita', categoria: 'Venda avulsa', valorCents: 2000, forma: 'pix', contraparte: 'New Company LTDA' }),
  L({ tipo: 'receita', categoria: 'Rendimento', valorCents: 300 }),
  L({ categoria: 'Filamento', valorCents: 8900, forma: 'cartao_credito', contraparte: 'Loja do Filamento' }),
  L({ categoria: 'Energia', valorCents: 18000, forma: 'boleto' }),
  L({ categoria: 'Taxas bancárias', valorCents: 1290, forma: 'tarifa' }),
  L({ categoria: 'Impostos (DAS)', valorCents: 7600 }),
  L({ categoria: 'Equipamentos', valorCents: 300000 }),
  L({ tipo: 'retirada', categoria: 'Pró-labore', valorCents: 50000 }),
  L({ tipo: 'retirada', categoria: 'Divisão de lucro', valorCents: 20000 }),
  L({ categoria: 'Energia', valorCents: 99999, aPagar: true }),
  L({ categoria: 'Energia', valorCents: 77777, data: '2026-11-30' }),
]

describe('DRE', () => {
  it('sugere o grupo pela categoria', () => {
    expect(grupoPadrao('Impostos (DAS)', false)).toBe('deducao')
    expect(grupoPadrao('Embalagem', false)).toBe('custo')
    expect(grupoPadrao('Tarifa do banco', false)).toBe('financeiro')
    expect(grupoPadrao('Rendimento', true)).toBe('financeiro')
    expect(grupoPadrao('Equipamentos', false)).toBe('fora')
    expect(grupoPadrao('Energia', false)).toBe('custo')
    expect(grupoPadrao('Aluguel', false)).toBe('despesa')
  })
  it('caixa: vendas recebidas, compras de material como custo, a pagar e fora do período não entram', () => {
    const d = montarDre({ pedidos: [P({})], filamentos: [], lancs, plano: {}, de: '2026-12', ate: '2026-12', regime: 'caixa' })
    expect(d.receitaBruta).toBe(10000 + 2000)
    expect(d.receitaLiquida).toBe(12000 - 1000 - 7600) // taxa recebida (100% pago) + DAS
    expect(d.lucroBruto).toBe(3400 - 8900 - 18000) // caixa: material e conta de luz são custo
    expect(d.resultadoOperacional).toBe(-5500 - 18000 - 50000)
    expect(d.resultado).toBe(-73500 + 300 - 1290)
    expect(d.fora.map((x) => x.nome)).toEqual(expect.arrayContaining(['Equipamentos', 'Divisão de lucro e retiradas']))
  })
  it('competência: pedido entregue pelo valor cheio e custo das peças; compra de material vai para o estoque', () => {
    const d = montarDre({ pedidos: [P({ recebidoCents: 0 })], filamentos: [], lancs, plano: {}, de: '2026-12', ate: '2026-12', regime: 'competencia' })
    expect(d.receita.find((x) => x.nome.startsWith('Vendas'))?.valor).toBe(10000)
    expect(d.deducoes.reduce((t, x) => t + x.valor, 0)).toBe(1000 + 600 + 7600)
    expect(d.custos).toEqual([{ nome: 'Custo das peças vendidas', valor: 3000 }])
    expect(d.fora.find((x) => x.nome === 'Compras para o estoque')?.valor).toBe(-8900)
    expect(d.fora.find((x) => x.nome === 'Energia (já no custo das peças)')?.valor).toBe(-18000 - 99999) // competência conta também a pagar; não desconta duas vezes
    expect(d.despesas.find((x) => x.nome === 'Energia')).toBeUndefined()
  })
  it('o dono muda o grupo de uma categoria', () => {
    const plano = parsePlano(ajustarGrupo({}, 'Energia', 'despesa'))
    const d = montarDre({ pedidos: [], filamentos: [], lancs, plano, de: '2026-12', ate: '2026-12', regime: 'caixa' })
    expect(d.despesas.find((x) => x.nome === 'Energia')?.valor).toBe(18000)
    expect(parsePlano({ energia: 'xpto', x: 'custo' })).toEqual({ x: 'custo' })
  })
  it('relatórios por quem e por forma, e a planilha', () => {
    const quem = porContraparte(lancs, [P({})], '2026-12', '2026-12')
    expect(quem.find((x) => x.nome === 'New Company LTDA')).toMatchObject({ entrou: 2000, saiu: 0, vezes: 1 })
    expect(quem.find((x) => x.nome === 'Ana')).toMatchObject({ entrou: 10000 })
    expect(porForma(lancs, '2026-12', '2026-12').find((x) => x.nome === 'Pix')).toMatchObject({ entrou: 2000 })
    const d = montarDre({ pedidos: [], filamentos: [], lancs, plano: {}, de: '2026-12', ate: '2026-12', regime: 'caixa' })
    const csv = planilhaRelatorios(d, 'dezembro de 2026', quem, [], [])
    expect(csv).toContain('= Resultado do período;')
    expect(csv).toContain('New Company LTDA;20,00;0,00;1')
  })
})
