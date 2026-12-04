import { describe, expect, it } from 'vitest'
import { calcular, formatarConta } from './contaRapida'

describe('calculadora rápida', () => {
  it('as 4 contas com vírgula e precedência', () => {
    expect(calcular('12,50 + 7,5')).toBe(20)
    expect(calcular('2 + 3 × 4')).toBe(14)
    expect(calcular('(2 + 3) * 4')).toBe(20)
    expect(calcular('10 ÷ 4')).toBe(2.5)
    expect(calcular('-3 - -2')).toBe(-1)
  })
  it('porcentagem como no celular', () => {
    expect(calcular('100 + 10%')).toBe(110)
    expect(calcular('200 - 25%')).toBe(150)
    expect(calcular('50%')).toBe(0.5)
    expect(calcular('80 × 10%')).toBe(8)
  })
  it('milhar com ponto e sem erro de centavo', () => {
    expect(calcular('1.234,56 + 0,44')).toBe(1235)
    expect(calcular('0,1 + 0,2')).toBe(0.3)
  })
  it('conta inválida ou divisão por zero não dá resultado', () => {
    expect(calcular('2 +')).toBeNull()
    expect(calcular('5 ÷ 0')).toBeNull()
    expect(calcular('abc')).toBeNull()
    expect(calcular('')).toBeNull()
  })
  it('mostra no jeito brasileiro', () => expect(formatarConta(1234.5)).toBe('1.234,5'))
})
