import { describe, expect, it } from 'vitest'
import { avisoValorComprovante, contaDoComprovante, lerComprovante, ligadoACompra, sugestoesVinculo } from './comprovante'

// Texto de um comprovante Pix do Nubank (como sai do PDF ou da leitura da foto), com dados fictícios.
const nubank = `Comprovante de pagamento
03 DEZ 2026 - 20:01:07
Valor R$ 78,90
Tipo de transferência Pix
Destino
Nome MAREE INSTITUICAO DE PAGAMENTO LTDA
CNPJ 38372267000182
Instituição BCO SANTANDER (BRASIL) S.A.
Origem
Nome 12.345.678 FULANO DE TAL
Instituição NU PAGAMENTOS - IP
CNPJ 12345678000199
ID da transação:
E18236120202612032300s1383502e80`

describe('comprovante de pagamento', () => {
  const c = lerComprovante(nubank)!
  it('lê valor, data, tipo, destino, origem e o ID do Pix', () => {
    expect(c).toMatchObject({ valorCents: 7890, data: '2026-12-03', hora: '20:01', tipo: 'pix', destino: 'MAREE INSTITUICAO DE PAGAMENTO LTDA',
      origem: 'FULANO DE TAL', instituicaoOrigem: 'NU PAGAMENTOS - IP', docOrigem: '12345678000199', idTransacao: 'E18236120202612032300s1383502e80' })
  })
  it('acha a conta cadastrada pelo banco de origem', () => {
    const contas = [{ id: 'a', tipo: 'conta', banco: 'Inter', ativa: true }, { id: 'b', tipo: 'conta', banco: 'Nubank', ativa: true }, { id: 'c', tipo: 'cartao', banco: 'Nubank', ativa: true }]
    expect(contaDoComprovante(c, contas)?.id).toBe('b')
  })
  it('sugere o lançamento de mesmo valor e data próxima, a pagar primeiro', () => {
    const l = (id: string, valorCents: number, data: string, aPagar = false, vence = '') => ({ id, valorCents, data, aPagar, vence, tipo: 'despesa' })
    const s = sugestoesVinculo(c, [l('1', 7890, '2026-11-01'), l('2', 7890, '2026-12-02'), l('3', 7890, '2026-11-20', true, '2026-12-05'), l('4', 5000, '2026-12-03')], new Set())
    expect(s.map((x) => x.id)).toEqual(['3', '2'])
  })
  it('foto lida por OCR: nome quebrado em 2 linhas e ID do Pix com letras trocadas', () => {
    const ocr = 'Comprovante de pagamento\n03 DEZ 2026 - 20:01:07\nValor R$78,90\nTipo de transferência Pix\nDestino\nLOJA EXEMPLO DE PAGAMENTO\nNome LTDA\nCNPJ 11111111000111\nOrigem\nNome FULANO\nInstituição NU PAGAMENTOS - IP\nIdentificador 261203A31161\nID da transação:\nE182361202026120323005138350280'
    expect(lerComprovante(ocr)).toMatchObject({ destino: 'LOJA EXEMPLO DE PAGAMENTO LTDA', idTransacao: 'E182361202026120323005138350280' })
  })
  it('data no formato 03/12/2026 e texto que não é comprovante', () => {
    expect(lerComprovante('Comprovante de transferência\nValor: R$ 1.250,00\nData: 03/12/2026 às 10:15\nTED')).toMatchObject({ valorCents: 125000, data: '2026-12-03', tipo: 'ted' })
    expect(lerComprovante('Lista de compras\nleite')).toBeNull()
  })
})

describe('comprovante anexado na compra', () => {
  it('liga pela referência da compra, dentro do limite do banco', () => {
    expect(ligadoACompra('abc')).toBe('compra:abc')
    expect(ligadoACompra('x'.repeat(80)).length).toBe(60)
  })
  it('avisa só quando o valor não bate', () => {
    expect(avisoValorComprovante({ valorCents: 7890 }, 7890)).toBe('')
    expect(avisoValorComprovante({ valorCents: 7890 }, NaN)).toBe('')
    expect(avisoValorComprovante({ valorCents: 8890 }, 7890)).toContain('10,00 a mais')
    expect(avisoValorComprovante({ valorCents: 6890 }, 7890)).toContain('10,00 a menos')
  })
})
