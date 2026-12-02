import { describe, expect, it } from 'vitest'
import { deViaCep, enderecoVazio, faltasEndereco, formatarCep, linkMapa, lerEndereco, normalizarEndereco, resumoEndereco } from './endereco'
import { cnpjValido, cpfValido, erroDocumento, formatarDocumento } from './documento'

describe('endereço', () => {
  const e = { ...enderecoVazio(), cep: '86400000', rua: 'rua paraná', numero: '123', complemento: 'sala 2', bairro: 'centro', cidade: 'jacarezinho', uf: 'pr' }
  it('normaliza e resume numa linha', () => {
    const n = normalizarEndereco(e)
    expect(n).toMatchObject({ cep: '86400-000', rua: 'Rua Paraná', cidade: 'Jacarezinho', uf: 'PR', bairro: 'Centro' })
    expect(resumoEndereco(n)).toBe('Rua Paraná, 123, sala 2 · Centro · Jacarezinho/PR · 86400-000')
    expect(resumoEndereco(enderecoVazio())).toBe('')
  })
  it('confere CEP e UF; tudo opcional', () => {
    expect(faltasEndereco(enderecoVazio())).toEqual([])
    expect(faltasEndereco({ ...enderecoVazio(), cep: '8640' }).map((f) => f.campo)).toEqual(['end-cep'])
    expect(faltasEndereco({ ...enderecoVazio(), uf: 'XX' }, 'loja').map((f) => f.campo)).toEqual(['loja-uf'])
    expect(formatarCep('86400-0001')).toBe('86400-000')
  })
  it('lê dado antigo ou incompleto, ViaCEP e link do mapa', () => {
    expect(lerEndereco({ cidade: 'Ourinhos', lixo: 1 })).toMatchObject({ cidade: 'Ourinhos', rua: '' })
    expect(lerEndereco(null)).toEqual(enderecoVazio())
    expect(deViaCep({ logradouro: 'Rua A', bairro: 'Centro', localidade: 'Jacarezinho', uf: 'PR' })).toEqual({ rua: 'Rua A', bairro: 'Centro', cidade: 'Jacarezinho', uf: 'PR' })
    expect(deViaCep({ erro: true })).toBeNull()
    expect(linkMapa(enderecoVazio())).toBeNull()
    expect(linkMapa(normalizarEndereco(e))).toContain('google.com/maps')
  })
})

describe('CPF e CNPJ', () => {
  it('confere os dígitos', () => {
    expect(cpfValido('529.982.247-25')).toBe(true); expect(cpfValido('529.982.247-24')).toBe(false); expect(cpfValido('111.111.111-11')).toBe(false)
    expect(cnpjValido('11.222.333/0001-81')).toBe(true); expect(cnpjValido('11.222.333/0001-82')).toBe(false)
  })
  it('máscara e mensagens', () => {
    expect(formatarDocumento('52998224725')).toBe('529.982.247-25')
    expect(formatarDocumento('11222333000181')).toBe('11.222.333/0001-81')
    expect(erroDocumento('', 'cnpj')).toBeNull()
    expect(erroDocumento('52998224725', 'cnpj')).toMatch(/CNPJ inválido/)
    expect(erroDocumento('52998224725', 'cpf-cnpj')).toBeNull()
    expect(erroDocumento('123', 'cpf-cnpj')).toMatch(/11 números/)
  })
})

describe('endereço no exterior', () => {
  it('não exige CEP nem UF brasileiros, guarda o país e aparece no resumo e no mapa', async () => {
    const { faltasEndereco, normalizarEndereco, resumoEndereco, noBrasil } = await import('./endereco')
    const e = { ...enderecoVazio(), pais: 'estados unidos', rua: '123 Main Street', complemento: 'Apt 4B', cidade: 'miami', uf: 'FL', cep: '33101' }
    expect(faltasEndereco(e)).toEqual([])
    const n = normalizarEndereco(e)
    expect(n).toMatchObject({ pais: 'Estados Unidos', rua: '123 Main Street', uf: 'FL', cep: '33101', cidade: 'Miami' })
    expect(resumoEndereco(n)).toBe('123 Main Street, Apt 4B · Miami/FL · 33101 · Estados Unidos')
    expect(noBrasil({ pais: 'Brasil' })).toBe(true)
    expect(normalizarEndereco({ ...e, pais: 'Brasil', uf: 'pr', cep: '86400000' })).toMatchObject({ pais: '', uf: 'PR', cep: '86400-000' })
  })
})
