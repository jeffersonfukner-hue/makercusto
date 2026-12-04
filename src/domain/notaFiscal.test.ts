import { describe, expect, it } from 'vitest'
import { acharNaLista, lerNota, lerNotaXml, marketplaceDaNota, sugerirItem } from './notaFiscal'
import { BRANDS, COLORS } from './catalogo'
import { MATERIALS } from './filament'

// Linhas no formato do PDF do DANFE (como o pdf.js entrega), com dados fictícios.
const danfe = [
  'RECEBEMOS DE 12.345.678 Loja Exemplo OS PRODUTOS CONSTANTES DA NOTA FISCAL INDICADA AO LADO', 'NF-e', 'Nº | 000.000.057', 'DANFE',
  'Nº | 000.000.057 | 3526 1160 8083 5100 0155 5500 1000 0000 5712 6381 5627',
  'NOME/RAZÃO SOCIAL | C.N.P.J / C.P.F. | DATA DA EMISSÃO', 'Fulano de Tal | 000.000.000-00 | 26/11/2026',
  'VALOR TOTAL DOS PRODUTOS | VALOR DO FRETE | VALOR DO SEGURO | DESCONTO | OUTRAS DESPESAS', '285,00 | 12,50 | 0,00 | 0,00 | 0,00',
  'VALOR TOTAL DA NOTA', '297,50',
  'RAZÃO SOCIAL | FRETE POR CONTA | CODIGO ANTT', 'EBAZAR.COM.BR LTDA | 2 - Terceiros | 03.007.331/0122-39',
  'CÓD: 2609 | CST: 1102 | 1,00 | 95,00 | 95,00', 'Filamento PLA 1,75mm 1kg Para | CFOP:6108 | UNID', 'Impressora 3d Vermelho', 'xPed:2000019778890758 Total', 'NCM: 39169010',
  'CÓD: ONY-PLA-BASIC-MARMORE | CST: 200 | 2,00 | 95,00 | 190,00 | ICMS: 190,00', 'CFOP:6106 | UNID', 'Filamento Pla Plus Impressao 3d | IBS/CBS: 74,33', 'Speed 1kg Onyon3d 1.75mm',
  'RECEBEMOS DE 12.345.678 Loja Exemplo OS PRODUTOS', 'DANFE',
]
const listas = { cores: COLORS, materiais: MATERIALS, marcas: BRANDS }

describe('nota fiscal em PDF (DANFE)', () => {
  const n = lerNota(danfe)!
  it('lê chave, loja, data, totais e itens', () => {
    expect(n.chave).toBe('35261160808351000155550010000000571263815627')
    expect(n.emitente).toBe('Loja Exemplo')
    expect(n.data).toBe('2026-11-26')
    expect([n.produtosCents, n.freteCents, n.totalCents]).toEqual([28500, 1250, 29750])
    expect(n.itens.map((i) => [i.codigo, i.qtd, i.unitCents, i.totalCents])).toEqual([['2609', 1, 9500, 9500], ['ONY-PLA-BASIC-MARMORE', 2, 9500, 19000]])
    expect(n.itens[0].descricao).toBe('Filamento PLA 1,75mm 1kg Para Impressora 3d Vermelho')
    expect(n.itens[1].descricao).not.toContain('RECEBEMOS') // a quebra de página não entra na descrição
  })
  it('Mercado Livre pela transportadora EBAZAR ou pelo nº do pedido', () => {
    expect(marketplaceDaNota(n)).toBe('Mercado Livre')
    expect(marketplaceDaNota({ ...n, transportadora: '', pedidoMl: false }, 'nota.pdf')).toBe('')
    expect(marketplaceDaNota({ ...n, transportadora: '', pedidoMl: false }, 'MercadoPago.pdf')).toBe('Mercado Livre')
  })
  it('vira item de compra: filamento com material, cor (da descrição ou do código) e peso', () => {
    expect(sugerirItem(n.itens[0], listas)).toMatchObject({ tipo: 'filamento', material: 'PLA', cor: 'Vermelho', pesoG: 1000, qtd: 1, unitCents: 9500 })
    expect(sugerirItem(n.itens[1], listas)).toMatchObject({ tipo: 'filamento', material: 'PLA+', cor: 'Mármore', qtd: 2 })
    expect(sugerirItem({ codigo: '1', descricao: 'Impressora 3D Anycubic - Kobra X', qtd: 1, unitCents: 313000, totalCents: 313000 }, listas)).toMatchObject({ tipo: 'outro', categoria: 'Equipamentos' })
    expect(sugerirItem({ codigo: '9', descricao: 'Argola para chaveiro 100 unidades', qtd: 1, unitCents: 1500, totalCents: 1500 }, listas).tipo).toBe('insumo')
  })
  it('arquivo que não é nota não passa', () => expect(lerNota(['Comprovante de pagamento', 'Valor | R$ 78,90'])).toBeNull())
  it('cor mais específica ganha', () => expect(acharNaLista('PLA Cinza Escuro', COLORS)).toBe('Cinza Escuro'))
})

describe('nota fiscal em XML (NF-e)', () => {
  it('lê o XML oficial', async () => {
    const { JSDOM } = await import('jsdom')
    const xml = `<nfeProc><NFe><infNFe Id="NFe35261160808351000155550010000000571263815627"><ide><nNF>57</nNF><dhEmi>2026-11-26T10:00:00-03:00</dhEmi></ide>
      <emit><xNome>Loja Exemplo</xNome></emit><dest><xNome>Fulano</xNome></dest>
      <det nItem="1"><prod><cProd>2609</cProd><xProd>Filamento PLA 1kg Vermelho</xProd><qCom>2.0000</qCom><vUnCom>95.00</vUnCom><vProd>190.00</vProd></prod></det>
      <total><ICMSTot><vProd>190.00</vProd><vFrete>10.00</vFrete><vDesc>0.00</vDesc><vNF>200.00</vNF></ICMSTot></total><transp><transporta><xNome>EBAZAR.COM.BR LTDA</xNome></transporta></transp></infNFe></NFe></nfeProc>`
    const n = lerNotaXml(xml, (s) => new JSDOM(s, { contentType: 'text/xml' }).window.document)!
    expect(n).toMatchObject({ numero: '57', data: '2026-11-26', emitente: 'Loja Exemplo', freteCents: 1000, totalCents: 20000 })
    expect(n.itens[0]).toMatchObject({ qtd: 2, unitCents: 9500, totalCents: 19000 })
  })
})
