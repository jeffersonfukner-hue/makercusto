import { describe, expect, it } from 'vitest'
import { MODALIDADES, modalidadeDoEndereco } from './Personalizador'

describe('Personalizador: modalidades (14/12/2026)', () => {
  it('lê a modalidade do endereço e ignora o que não existe', () => {
    expect(modalidadeDoEndereco('#/personalizador')).toBeNull()
    expect(modalidadeDoEndereco('#/personalizador?m=chaveiro')).toBe('chaveiro')
    expect(modalidadeDoEndereco('#/personalizador?m=redondas')).toBe('redondas')
    expect(modalidadeDoEndereco('#/personalizador?m=ajustar')).toBe('ajustar')
    expect(modalidadeDoEndereco('#/personalizador?m=palavra')).toBe('palavra')
    expect(modalidadeDoEndereco('#/personalizador?m=foguete')).toBeNull()
  })
  it('cada modalidade aponta para o próprio endereço', () => {
    for (const m of MODALIDADES) expect(modalidadeDoEndereco(m.href)).toBe(m.chave)
  })
})
