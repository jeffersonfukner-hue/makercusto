import { describe, expect, it } from 'vitest'
import { lerDescricao } from './lerDescricao'

describe('lerDescricao', () => {
  it('Bradesco: Pix recebido com CNPJ e banco', () => {
    expect(lerDescricao('Transferência recebida pelo Pix - NEW COMPANY LTDA - 53.002.246/0001-69 - BCO BRADESCO S.A. (0237) Agência: 6697 Conta: 29955-3'))
      .toEqual({ forma: 'pix', contraparte: 'New Company LTDA', documento: '53002246000169' })
  })
  it('Nubank: CPF mascarado não vira documento; nome vem', () => {
    expect(lerDescricao('Transferência enviada pelo Pix - MARIA DA SILVA - •••.123.456-•• - NU PAGAMENTOS - IP (0260) Agência: 1 Conta: 12345-6'))
      .toEqual({ forma: 'pix', contraparte: 'Maria da Silva', documento: '' })
  })
  it('Itaú: PIX TRANSF com data no fim', () => {
    expect(lerDescricao('PIX TRANSF JOAO PEREIRA10/12')).toMatchObject({ forma: 'pix', contraparte: 'Joao Pereira' })
    expect(lerDescricao('PIX TRANSF JOAO PEREIRA 10/12')).toMatchObject({ forma: 'pix', contraparte: 'Joao Pereira' })
  })
  it('Inter: Cp com código antes do nome', () => {
    expect(lerDescricao('Pix recebido: "Cp :18236120-LOJA DO FILAMENTO"')).toMatchObject({ forma: 'pix', contraparte: 'Loja do Filamento' })
  })
  it('tarifa, rendimento, boleto e débito', () => {
    expect(lerDescricao('TAR PACOTE ITAU')).toMatchObject({ forma: 'tarifa', contraparte: '' })
    expect(lerDescricao('REND PAGO APLIC AUT MAIS')).toMatchObject({ forma: 'rendimento', contraparte: '' })
    expect(lerDescricao('Pagamento de boleto efetuado - COPEL DISTRIBUICAO S A')).toMatchObject({ forma: 'boleto', contraparte: 'Copel Distribuicao S A' })
    expect(lerDescricao('Compra no débito - PADARIA CENTRAL')).toMatchObject({ forma: 'cartao_debito', contraparte: 'Padaria Central' })
  })
  it('TED com CPF inteiro', () => {
    expect(lerDescricao('TED RECEBIDA - JOSE ALVES - 123.456.789-09')).toEqual({ forma: 'ted', contraparte: 'Jose Alves', documento: '12345678909' })
  })
})
