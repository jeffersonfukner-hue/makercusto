import { describe, expect, it } from 'vitest'
import { dataML, lerVendasML, palpiteProduto, pedidoDaVenda, resumoImportacao } from './mercadoLivre'
import { faltasPedido, totais } from './pedidos'
import { lerPlanilha } from './xlsxLer'
import { planilha } from './xlsx'

// Mesmo formato do relatório "Vendas BR" do ML (colunas reduzidas às que o app usa; nomes fictícios).
const CAB = ['N.º de venda', 'Data de venda', 'Estado', 'Descrição do status', 'Pacote de diversos produtos', 'Pertence a um kit', 'Unidades', 'Receita por produtos (BRL)',
  'Receita por acréscimo no preço (pago pelo comprador)', 'Taxa de parcelamento equivalente ao acréscimo', 'Tarifa de venda e impostos (BRL)', 'Receita por envio (BRL)', 'Tarifas de envio (BRL)',
  'Custo de envio com base nas medidas e peso declarados', 'Custo por diferenças nas medidas e no peso do pacote', 'Descontos e bônus', 'Cancelamentos e reembolsos (BRL)', 'Total (BRL)',
  'Mês de faturamento das suas tarifas', 'Pedido de compra', 'Venda por publicidade', 'SKU', '# de anúncio', 'Título do anúncio', 'Variação', 'Preço unitário de venda do anúncio (BRL)',
  'Tipo de anúncio', 'NF-e em anexo', 'Dados pessoais ou da empresa', 'Tipo e número do documento', 'Endereço', 'Tipo de contribuinte', 'Inscrição estadual', 'Comprador', 'Negócio', 'CPF', 'Endereço', 'Cidade']
const lin = (o: Record<number, string | number>) => Array.from({ length: CAB.length }, (_, i) => o[i] ?? '')
const LINHAS = [[], ['Neste relatório...'], [], ['Vendas  Status...'], ['Vendas'], CAB,
  lin({ 0: '2000000000000001', 1: '3 de dezembro de 2026 18:35 hs.', 2: 'Está atrasado 1 dia', 6: 1, 7: 89.62, 8: 9.96, 9: -9.96, 10: -10.31, 12: -13.85, 17: 65.46, 22: 'MLB1', 23: 'Caneca Bebidas Flamengo C/ Copo Aluminio Nome Personalizado Preto', 24: 'Cor : Preto | Nome do desenho : ESCUDO REMO', 25: 89.62, 33: 'Ana Teste', 37: 'Niterói' }),
  lin({ 0: '2000000000000002', 1: '30 de novembro de 2026 13:32 hs.', 2: 'Pacote de 2 produtos', 7: 179.24, 10: -20.62, 12: -28.9, 17: 129.72, 33: 'Bruno Teste' }),
  lin({ 0: '2000000000000003', 1: '30 de novembro de 2026 13:32 hs.', 2: 'Está atrasado 4 dias', 6: 1, 22: 'MLB1', 23: 'Caneca Bebidas Flamengo C/ Copo Aluminio Nome Personalizado Preto', 24: 'Cor : Branco | Nome do desenho : CRF', 25: 89.62 }),
  lin({ 0: '2000000000000004', 1: '30 de novembro de 2026 13:32 hs.', 2: 'Está atrasado 4 dias', 6: 1, 22: 'MLB1', 23: 'Caneca Bebidas Flamengo C/ Copo Aluminio Nome Personalizado Preto', 24: 'Cor : Preto | Nome do desenho : ESCUDO REMO', 25: 89.62 }),
  lin({ 0: '2000000000000005', 1: '21 de novembro de 2026 15:53 hs.', 2: 'Entregue', 6: 1, 7: 19.9, 10: -2.29, 11: 5.99, 12: -13.14, 17: 10.46, 22: 'MLB2', 23: 'Suporte Urso Garrafa Vinho Adega', 24: 'Cor : Preto', 25: 19.9, 33: 'Carla Teste' }),
  lin({ 0: '2000000000000006', 1: '22 de outubro de 2026 12:34 hs.', 2: 'Reclamação encerrada com reembolso para o comprador', 6: 1, 7: 23.92, 10: -9.4, 16: -14.52, 17: 0, 22: 'MLB3', 23: 'Boneco Gnomo De Natal', 24: 'Cor : Verde', 25: 23.92, 33: 'Davi Teste' }),
  lin({ 0: '2000000000000007', 1: '13 de novembro de 2026 11:55 hs.', 2: 'Entregue', 6: 2, 7: 59.8, 10: -8.38, 12: -25.9, 17: 25.52, 22: 'MLB4', 23: '10 Chaveiros Nossa Senhora Aparecida', 24: '', 25: 29.9, 33: 'Eva Teste' }),
]

describe('vendas do Mercado Livre', () => {
  it('data por extenso', () => expect(dataML('5 de dezembro de 2026 01:48 hs.')).toBe('2026-12-05'))
  it('lê vendas, pacote com os itens de baixo e status', () => {
    const v = lerVendasML(LINHAS)
    expect(v.map((x) => [x.numero.slice(-1), x.status, x.itens.length])).toEqual([['1', 'producao', 1], ['2', 'producao', 2], ['5', 'entregue', 1], ['6', 'cancelado', 1], ['7', 'entregue', 1]])
    expect(v[0]).toMatchObject({ data: '2026-12-03', taxaCents: 1031, freteOficinaCents: 1385, totalCents: 6546, comprador: 'Ana Teste' })
    expect(v[1].itens.map((i) => i.variacao)).toEqual(['Cor : Branco | Nome do desenho : CRF', 'Cor : Preto | Nome do desenho : ESCUDO REMO'])
    expect(v[2].freteOficinaCents).toBe(715) // pagou 13,14 de envio e o comprador 5,99
  })
  it('pedido: lucro sem custo bate com o líquido do ML; passa na conferência', () => {
    for (const v of lerVendasML(LINHAS).filter((x) => !x.cancelada)) {
      const d = pedidoDaVenda(v, 10, (i) => ({ nome: i.titulo, custoCents: 0 }), { id: 'c1', nome: 'Mercado Livre' }, '2026-12-05')
      expect(faltasPedido(d)).toEqual([])
      expect(totais(d).lucro).toBe(v.totalCents)
    }
  })
  it('já importada não entra de novo; anúncios distintos para ligar', () => {
    const v = lerVendasML(LINHAS)
    const r = resumoImportacao(v, [{ origem: 'ml:2000000000000001' }, { origem: '' }])
    expect([r.novas.length, r.jaImportadas, r.canceladas, r.anuncios.length]).toEqual([4, 1, 1, 5])
  })
  it('palpite de produto pelas palavras em comum', () => {
    expect(palpiteProduto({ titulo: 'Caneca Bebidas Flamengo C/ Copo Aluminio', variacao: 'Cor : Preto' }, ['Porta Chave Arco', 'Caneca Flamengo', 'Caneca Vasco'])).toBe('Caneca Flamengo')
    expect(palpiteProduto({ titulo: 'Boneco Gnomo De Natal', variacao: '' }, ['Caneca Flamengo'])).toBe('')
  })
  it('lê a planilha .xlsx (zip) e acha as linhas', async () => {
    const b = planilha('Vendas BR', LINHAS.map((l) => l.map((c) => (c === '' ? null : typeof c === 'number' ? { n: c } : { t: String(c) }))), [10])
    const rows = await lerPlanilha(b)
    expect(lerVendasML(rows).length).toBe(5)
  })
  it('planilha errada avisa', () => expect(() => lerVendasML([['Nome', 'Valor']])).toThrow(/relatório de vendas do Mercado Livre/))
})
