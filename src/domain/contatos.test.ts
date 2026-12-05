import { describe, expect, it } from 'vitest'
import { clienteDe, clienteDoFornecedor, fornecedorDe, fornecedorDoCliente } from './contatos'
import { clienteVazio, faltasCliente, type Cliente } from './clientes'
import { faltasSupplier, supplierVazio, type Supplier } from './supplier'

const cli = (x: Partial<Cliente>): Cliente => ({ id: 'c', ...clienteVazio(), nome: 'Gráfica Norte', ...x })
const forn = (x: Partial<Supplier> & { doc?: string }): Supplier => ({ id: 's', ...supplierVazio(), name: 'Gráfica Norte', ...x, dados: { ...supplierVazio().dados, documento: x.doc ?? '' } })

describe('cliente que também é fornecedor', () => {
  it('acha pelo documento; documentos diferentes não batem mesmo com o nome igual', () => {
    expect(fornecedorDoCliente(cli({ documento: '11.222.333/0001-81' }), [forn({ name: 'Outro Nome', doc: '11222333000181' })])?.name).toBe('Outro Nome')
    expect(fornecedorDoCliente(cli({ documento: '11.222.333/0001-81' }), [forn({ doc: '45.723.174/0001-10' })])).toBeUndefined()
  })
  it('sem documento, acha pelo nome (sem acento e maiúscula)', () => {
    expect(clienteDoFornecedor(forn({ name: 'grafica norte' }), [cli({})])?.nome).toBe('Gráfica Norte')
  })
  it('copia os dados e o resultado passa na conferência dos dois lados', () => {
    const c = cli({ telefone: '(43) 99999-0000', email: 'a@b.com', documento: '529.982.247-25', obs: 'x'.repeat(300) })
    const f = fornecedorDe(c)
    expect(f).toMatchObject({ name: 'Gráfica Norte', dados: { telefone: '(43) 99999-0000', email: 'a@b.com', documento: '529.982.247-25' } })
    expect(f.notes).toHaveLength(200)
    expect(faltasSupplier(f)).toEqual([])
    expect(faltasCliente(clienteDe({ id: 's', ...f }))).toEqual([])
  })
})
