import { describe, expect, it } from 'vitest'
import { APP_PADRAO, destinoRetorno, enderecoVolta, montarEstado, voltaDoEstado } from './_shared/mlVolta'

describe('volta do login do Mercado Livre', () => {
  it('aceita só endereços do app', () => {
    expect(enderecoVolta('https://makercusto.com.br')).toBe('https://makercusto.com.br')
    expect(enderecoVolta('https://makercusto-preview.pages.dev/x')).toBe('https://makercusto-preview.pages.dev')
    expect(enderecoVolta('https://abc.makercusto-preview.pages.dev')).toBe('https://abc.makercusto-preview.pages.dev')
    expect(enderecoVolta('http://localhost:5173')).toBe('http://localhost:5173')
    expect(enderecoVolta('https://makercusto.com.br.golpe.com')).toBe(APP_PADRAO)
    expect(enderecoVolta('http://makercusto.com.br')).toBe(APP_PADRAO)
    expect(enderecoVolta('javascript:alert(1)')).toBe(APP_PADRAO)
    expect(enderecoVolta(undefined)).toBe(APP_PADRAO)
  })
  it('guarda e lê a volta no state', () => {
    const e = montarEstado('u-1', 'https://makercusto-preview.pages.dev')
    expect(voltaDoEstado(e)).toBe('https://makercusto-preview.pages.dev')
    expect(voltaDoEstado('so-uuid')).toBe(APP_PADRAO)
    expect(voltaDoEstado(montarEstado('u', 'https://golpe.com'))).toBe(APP_PADRAO)
  })
  it('monta o endereço da Área do dono com o resultado', () => {
    expect(destinoRetorno('https://makercusto.com.br', { ok: true, conta: 'LOJA X' })).toBe('https://makercusto.com.br/?ml=conectado&conta=LOJA+X#/qa')
    expect(destinoRetorno('https://golpe.com', { ok: false, motivo: 'expirou' })).toBe(`${APP_PADRAO}/?ml=erro&motivo=expirou#/qa`)
  })
})
