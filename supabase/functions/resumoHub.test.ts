import { describe, expect, it } from 'vitest'
import { chaveConfere, desdeQuando, montarResumo } from './_shared/resumoHub'

describe('resumo de visitas para o hub', () => {
  it('só abre com a chave certa', async () => {
    const certo = '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae' // SHA-256 de "foo"
    expect(await chaveConfere('Bearer foo', certo)).toBe(true)
    for (const errada of ['Bearer outra', 'Bearer ', null, `Bearer ${certo}`]) expect(await chaveConfere(errada, certo)).toBe(false)
    expect(await chaveConfere('Bearer foo')).toBe(false)
  })
  it('não passa de 190 dias', () => {
    const agora = Date.parse('2027-01-02T12:00:00Z')
    expect(desdeQuando('2026-12-30', agora)).toBe('2026-12-30')
    for (const ruim of ['2020-01-01', "2026-12-30'; drop", '', null]) expect(desdeQuando(ruim, agora)).toBe('2026-06-26')
  })
  it('separa as visitas do dono e leva só números', () => {
    expect(montarResumo([{ dia: '2027-01-01', area: 'visitante', visitas: 3 }, { dia: '2027-01-01', area: 'dono', visitas: 1 }]).visitas).toEqual([
      { dia: '2027-01-01', pagina: '/', origem: 'conta-visitante', publico: 3, minhas: 0 },
      { dia: '2027-01-01', pagina: '/', origem: 'conta-dono', publico: 0, minhas: 1 },
    ])
  })
})
