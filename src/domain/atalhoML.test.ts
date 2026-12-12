import { describe, expect, it } from 'vitest'
import { codigoAtalho, lerAtalho, precoDoAtalho } from './atalhoML'

const hashDe = (d: object) => `#/achados?novo=${encodeURIComponent(JSON.stringify(d))}`

describe('atalho do navegador para os Achados', () => {
  it('gera um favorito javascript: com o endereço do app', () => {
    const c = codigoAtalho('https://makercusto.com.br/')
    expect(c.startsWith('javascript:')).toBe(true)
    const js = decodeURIComponent(c.slice('javascript:'.length))
    expect(js).toContain("var A='https://makercusto.com.br'")
    expect(js).not.toContain('\n')
    expect(js).toContain("'makercusto-achados'")
    expect(js).not.toContain('_blank')
    expect(() => new Function(js)).not.toThrow()
  })
  it('converte o preço da página', () => {
    expect(precoDoAtalho('89.9')).toBe('89,90')
    expect(precoDoAtalho('1234.5')).toBe('1234,50')
    expect(precoDoAtalho('120')).toBe('120,00')
    expect(precoDoAtalho('1.234,56')).toBe('1.234,56')
    expect(precoDoAtalho('abc')).toBe('')
    expect(precoDoAtalho(undefined)).toBe('')
  })
  it('lê o que o atalho mandou', () => {
    expect(lerAtalho(hashDe({ l: 'https://www.mercadolivre.com.br/escultura/up/MLBU3900118464', t: 'Escultura Abraço Eterno', p: '89.9', f: 'https://http2.mlstatic.com/x.webp', v: '+100' })))
      .toEqual({ link: 'https://www.mercadolivre.com.br/escultura/up/MLBU3900118464', titulo: 'Escultura Abraço Eterno', preco: '89,90', vendidos: '+100', foto: 'https://http2.mlstatic.com/x.webp' })
  })
  it('recusa o que não é esperado', () => {
    expect(lerAtalho('#/achados')).toBeNull()
    expect(lerAtalho('#/achados?novo=nao-e-json')).toBeNull()
    expect(lerAtalho(hashDe({ l: 'javascript:alert(1)', t: 'x' }))).toBeNull()
    expect(lerAtalho(hashDe({ l: 'https://mercadolivre.com.br/a', t: 7, f: 'http://foto' }))).toEqual({ link: 'https://mercadolivre.com.br/a', titulo: '', preco: '', vendidos: '', foto: '' })
  })
})
