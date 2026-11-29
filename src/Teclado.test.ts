import { describe, expect, it } from 'vitest'
import { vizinho } from './Teclado'

describe('Tab entre campos', () => {
  const l = ['peso', 'preco', 'horas']
  it('vai ao próximo e volta ao anterior', () => {
    expect(vizinho(l, 'peso', false)).toBe('preco')
    expect(vizinho(l, 'horas', true)).toBe('preco')
  })
  it('no último (ou no primeiro, voltando) deixa o Tab normal', () => {
    expect(vizinho(l, 'horas', false)).toBeUndefined()
    expect(vizinho(l, 'peso', true)).toBeUndefined()
    expect(vizinho(l, 'outro', false)).toBeUndefined()
  })
})
