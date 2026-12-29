import { describe, expect, it } from 'vitest'
import { limparNomePerfil, nomeSugeridoAro, validarPerfil } from './perfisPersonalizador'

describe('perfis do Personalizador', () => {
  it('sugere o nome com tipo, boca e altura', () => {
    expect(nomeSugeridoAro({ boca: 80.1, altura: 26, extTopo: 90.5 })).toBe('aro-conico-boca80-1-alt26')
    expect(nomeSugeridoAro({ boca: 82.6, altura: 22, extTopo: 93.9 })).toBe('aro-reto-boca82-6-alt22')
    expect(nomeSugeridoAro({ boca: 82.6, altura: 22, extTopo: 93.9, foraD: 93.4 })).toBe('aro-reto-boca82-6-alt22-fora93-4')
  })
  it('limpa o nome no padrão (minúsculas, sem acento, hífen)', () => {
    expect(limparNomePerfil('Aro Cônico  Copo Grande!')).toBe('aro-conico-copo-grande')
  })
  it('recusa nome vazio e dados que não são objeto', () => {
    expect(validarPerfil('aro', '  ', {})).toHaveLength(1)
    expect(validarPerfil('aro', 'x', [])).toHaveLength(1)
    expect(validarPerfil('aro', 'aro-reto', { boca: 82.6 })).toHaveLength(0)
  })
})
