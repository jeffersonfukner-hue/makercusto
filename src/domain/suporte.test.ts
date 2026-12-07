import { describe, expect, it } from 'vitest'
import { aparelhoCurto, mensagemSuporte } from './suporte'

describe('suporte pelo WhatsApp com a versão', () => {
  it('mensagem traz versão, commit, tela e aparelho', () => {
    const m = mensagemSuporte({ versao: '2026.12.07-0045', commit: 'abc1234', tela: 'financeiro', aparelho: 'iPhone, Safari', email: 'x@y.com' })
    expect(m).toContain('Versão: 2026.12.07-0045 (abc1234)')
    expect(m).toContain('Tela: financeiro')
    expect(m).toContain('Conta: x@y.com')
  })
  it('aparelho curto', () => {
    expect(aparelhoCurto('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1', true)).toBe('iPhone, Safari, app na tela de início')
    expect(aparelhoCurto('Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 CriOS/131.0 Mobile/15E148 Safari/604.1', false)).toBe('iPad, Chrome')
  })
})
