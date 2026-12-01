import { describe, expect, it } from 'vitest'
import { addCliente, clienteVazio, parseClientes, validarCliente } from './clientes'

describe('clientes: cadastro completo', () => {
  it('CPF ou CNPJ conferido; endereço normalizado; dado antigo com cidade', () => {
    const base = { ...clienteVazio(), nome: 'ana souza' }
    expect(validarCliente({ ...base, documento: '529.982.247-24' })).toEqual(['CPF inválido: confira os números.'])
    const [c] = addCliente([], { ...base, documento: '52998224725', endereco: { ...base.endereco, cep: '86400000', uf: 'pr', cidade: 'jacarezinho' } }, 'a')
    expect(c).toMatchObject({ nome: 'Ana Souza', documento: '529.982.247-25', endereco: { cep: '86400-000', uf: 'PR', cidade: 'Jacarezinho' } })
    const [v] = parseClientes(JSON.stringify([{ id: 'x', nome: 'Bia', telefone: '', email: '', cidade: 'Ourinhos', obs: '' }]))
    expect(v.endereco.cidade).toBe('Ourinhos'); expect(v.documento).toBe('')
  })
})
