import { describe, expect, it } from 'vitest'
import { contarVisita, diaBrasil, MIN_CALCULOS_PUBLICO, MIN_VISITAS_PUBLICO, mostrarPublico, tabelaAcessos } from './contadores'

describe('contadores', () => {
  it('acesso: 1 por dia por navegador', () => {
    expect(contarVisita(null, '2026-12-11')).toBe(true)
    expect(contarVisita('2026-12-11', '2026-12-11')).toBe(false)
    expect(contarVisita('2026-12-10', '2026-12-11')).toBe(true)
  })
  it('dia no fuso do Brasil (23h de Brasília ainda é o mesmo dia)', () => {
    expect(diaBrasil(new Date('2026-12-12T01:30:00Z'))).toBe('2026-12-11')
  })
  it('público só vê depois do mínimo', () => {
    expect(mostrarPublico(MIN_VISITAS_PUBLICO - 1, MIN_VISITAS_PUBLICO)).toBe(false)
    expect(mostrarPublico(MIN_VISITAS_PUBLICO, MIN_VISITAS_PUBLICO)).toBe(true)
    expect(mostrarPublico(null, MIN_CALCULOS_PUBLICO)).toBe(false)
  })
  it('tabela: todas as áreas na ordem, zero onde faltou, total sem o dono', () => {
    const t = tabelaAcessos({ areas: [{ area: 'dono', hoje: 5, d7: 5, d30: 5, total: 5 }, { area: 'visitante', hoje: 2, d7: 10, d30: 20, total: 30 }, { area: 'pro', hoje: 1, d7: 1, d30: 3, total: 4 }], calculos: { hoje: 0, d7: 0, d30: 0, total: 0 } })
    expect(t.linhas.map((l) => `${l.area}:${l.total}`)).toEqual(['visitante:30', 'gratis:0', 'comunidade:0', 'pro:4', 'dono:5'])
    expect(t.semDono).toEqual({ hoje: 3, d7: 11, d30: 23, total: 34 })
  })
})
