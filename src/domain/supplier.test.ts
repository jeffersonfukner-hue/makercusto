import { describe, expect, it } from 'vitest'
import { addSupplier, MAX_SUPPLIERS, parseSuppliers, supplierVazio, validateSupplier } from './supplier'

const d = { ...supplierVazio(), name: 'Masterprint', site: 'https://exemplo.com' }

describe('fornecedores', () => {
  it('cadastra em ordem alfabética e recusa nome repetido', () => {
    const l = addSupplier(addSupplier([], { ...d, name: 'Voolt3D' }, 'b'), d, 'a')
    expect(l.map((s) => s.name)).toEqual(['Masterprint', 'Voolt3D'])
    expect(() => addSupplier(l, { ...d, name: ' masterprint ' }, 'c')).toThrow(/já existe/i)
  })
  it('valida e limita', () => {
    expect(validateSupplier({ ...d, name: '' })).toHaveLength(1)
    expect(validateSupplier({ ...d, notes: 'x'.repeat(201) })).toHaveLength(1)
    let l = [] as ReturnType<typeof addSupplier>
    for (let i = 0; i < MAX_SUPPLIERS; i++) l = addSupplier(l, { ...d, name: `f${i}` }, String(i))
    expect(() => addSupplier(l, { ...d, name: 'extra' }, 'x')).toThrow(/Limite/)
  })
  it('lê do armazenamento ignorando lixo', () => {
    expect(parseSuppliers(JSON.stringify([...addSupplier([], d, 'a'), { id: 1 }]))).toHaveLength(1)
    expect(parseSuppliers('x')).toEqual([])
  })
  it('dado antigo: o contato em texto livre vira o responsável', () => {
    const [s] = parseSuppliers(JSON.stringify([{ id: 'a', name: 'Voolt', contact: 'João', site: '', notes: '' }]))
    expect(s.dados.responsavel).toBe('João'); expect(s.dados.endereco.cep).toBe('')
  })
  it('CPF ou CNPJ conferido e normalizado', () => {
    expect(validateSupplier({ ...d, dados: { ...d.dados, documento: '11222333000182' } })).toEqual(['CNPJ inválido: confira os números.'])
    const [s] = addSupplier([], { ...d, dados: { ...d.dados, documento: '11222333000181', email: 'VENDAS@X.COM ' } }, 'a')
    expect(s.dados).toMatchObject({ documento: '11.222.333/0001-81', email: 'vendas@x.com' })
    expect(validateSupplier({ ...d, dados: { ...d.dados, documento: '52998224725' } })).toEqual([])
  })
})
