import { describe, expect, it } from 'vitest'
import { classificarLinha, completarPeloBanco } from './classificar'
import type { Cliente } from '../clientes'
import type { Lancamento } from '../financeiro'
import type { Supplier } from '../supplier'

const desc = 'Transferência recebida pelo Pix - NEW COMPANY LTDA - 53.002.246/0001-69 - BCO BRADESCO S.A. (0237) Agência: 6697 Conta: 29955-3'
const cli = { id: 'c1', nome: 'Outro Nome', documento: '53.002.246/0001-69' } as Cliente
const lanc = (o: Partial<Lancamento>) => ({ id: 'l', data: '2026-11-01', tipo: 'receita', categoria: 'Venda de peças', descricao: '', valorCents: 1, ...o }) as Lancamento

describe('classificarLinha', () => {
  it('lê o banco, liga ao cliente pelo CNPJ e repete a categoria da última vez com o mesmo CNPJ', () => {
    const r = classificarLinha(desc, true, [lanc({ documento: '53002246000169', categoria: 'Rendimento', data: '2026-10-01' }), lanc({ documento: '53002246000169', data: '2026-11-20' })], [cli], [])
    expect(r).toMatchObject({ forma: 'pix', contraparte: 'New Company LTDA', documento: '53002246000169', clienteId: 'c1', fornecedorId: '', categoria: 'Venda de peças' })
    expect(r.deOnde).toContain('New Company')
  })
  it('saída liga ao fornecedor pelo nome; sem histórico, categoria vazia', () => {
    const forn = { id: 'f1', name: 'Padaria Central', dados: { documento: '' } } as unknown as Supplier
    const r = classificarLinha('Compra no débito - PADARIA CENTRAL', false, [], [], [forn])
    expect(r).toMatchObject({ forma: 'cartao_debito', fornecedorId: 'f1', clienteId: '', categoria: '' })
  })
})

describe('completarPeloBanco', () => {
  it('completa só o que está vazio e dá para ler; não mexe em categoria', () => {
    const l = (o: Partial<Lancamento>) => ({ id: 'x', data: '2026-11-01', tipo: 'receita', categoria: 'Venda', descricao: '', valorCents: 1, ...o }) as Lancamento
    const r = completarPeloBanco([
      l({ id: 'a', descricao: desc }),
      l({ id: 'b', descricao: desc, forma: 'ted' }),
      l({ id: 'c', descricao: 'ajuste manual' }),
      l({ id: 'd', tipo: 'aporte', descricao: desc }),
    ], [cli], [])
    expect(r.map((x) => x.antes.id)).toEqual(['a'])
    expect(r[0].depois).toMatchObject({ forma: 'pix', contraparte: 'New Company LTDA', documento: '53002246000169', clienteId: 'c1', categoria: 'Venda' })
  })
})
