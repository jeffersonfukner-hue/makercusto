import { describe, expect, it } from 'vitest'
import { escolherNotas, lerCopiaLocal } from './notas'

describe('notas rápidas: aparelho e conta', () => {
  it('lê o formato novo e o antigo', () => {
    expect(lerCopiaLocal(null)).toEqual({ texto: '', em: '' })
    expect(lerCopiaLocal('ligar para o Jean')).toEqual({ texto: 'ligar para o Jean', em: '' })
    expect(lerCopiaLocal(JSON.stringify({ texto: 'a', em: '2026-12-12T02:00:00Z' }))).toEqual({ texto: 'a', em: '2026-12-12T02:00:00Z' })
  })
  it('a conta vale, salvo mudança mais nova no aparelho', () => {
    const conta = { texto: 'da conta', atualizadoEm: '2026-12-12T02:00:00Z' }
    expect(escolherNotas({ texto: 'antiga', em: '2026-12-12T01:00:00Z' }, conta)).toEqual({ texto: 'da conta', enviar: false })
    expect(escolherNotas({ texto: 'nova', em: '2026-12-12T03:00:00Z' }, conta)).toEqual({ texto: 'nova', enviar: true })
    expect(escolherNotas({ texto: 'sem data', em: '' }, conta)).toEqual({ texto: 'da conta', enviar: false })
  })
  it('primeira vez na conta: leva o que já estava no aparelho', () => {
    expect(escolherNotas({ texto: 'sem data', em: '' }, null)).toEqual({ texto: 'sem data', enviar: true })
    expect(escolherNotas({ texto: 'sem data', em: '' }, { texto: '', atualizadoEm: '2026-12-12T02:00:00Z' })).toEqual({ texto: 'sem data', enviar: true })
    expect(escolherNotas({ texto: '', em: '' }, null)).toEqual({ texto: '', enviar: false })
  })
})
