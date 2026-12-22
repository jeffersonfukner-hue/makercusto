import { describe, expect, it } from 'vitest'
import { MODALIDADES, MOLDES, modalidadeDoEndereco, modalidadesDe, moldeDoEndereco } from './Personalizador'

describe('Personalizador: modalidades (14/12/2026)', () => {
  it('lê a modalidade do endereço e ignora o que não existe', () => {
    expect(modalidadeDoEndereco('#/personalizador')).toBeNull()
    expect(modalidadeDoEndereco('#/personalizador?m=imagem')).toBe('imagem')
    expect(modalidadeDoEndereco('#/personalizador?m=redondas')).toBe('redondas')
    expect(modalidadeDoEndereco('#/personalizador?m=ajustar')).toBe('ajustar')
    expect(modalidadeDoEndereco('#/personalizador?m=palavra')).toBe('palavra')
    expect(modalidadeDoEndereco('#/personalizador?m=foguete')).toBeNull()
  })
  it('cada modalidade aponta para o próprio endereço', () => {
    for (const m of MODALIDADES) expect(modalidadeDoEndereco(m.href)).toBe(m.chave)
  })
  it('a caneca só existe para o dono (22/12/2026)', () => {
    expect(modalidadeDoEndereco('#/personalizador?m=caneca')).toBeNull()
    expect(modalidadeDoEndereco('#/personalizador?m=caneca', true)).toBe('caneca')
    expect(modalidadesDe(false).some((m) => m.chave === 'caneca')).toBe(false)
  })
  it('os modelos do MakerMolde têm endereço próprio e não se confundem com as ferramentas antigas', () => {
    for (const m of MOLDES) { expect(moldeDoEndereco(m.href)).toBe(m.chave); expect(modalidadeDoEndereco(m.href, true)).toBeNull() }
    for (const m of modalidadesDe(true)) expect(moldeDoEndereco(m.href)).toBeNull()
  })
})
