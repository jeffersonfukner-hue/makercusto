import { describe, expect, it } from 'vitest'
import { restantes, situacaoFundador, type VagaFundador } from './fundadores'

const v = (x: Partial<VagaFundador>): VagaFundador => ({ vagas: 100, ocupadas: 40, fundador: false, naLista: false, posicao: 1, pode: true, precoMensal: 1990, precoAnual: 19900, ...x })
describe('fundadores', () => {
  it('vagas restantes', () => {
    expect(restantes(v({}))).toBe(60); expect(restantes(v({ ocupadas: 120 }))).toBe(0)
  })
  it('situação de cada pessoa', () => {
    expect(situacaoFundador(v({ fundador: true }))).toMatch(/^Você é Fundador/)
    expect(situacaoFundador(v({}))).toBe('Restam 60 vagas de Fundador.')
    expect(situacaoFundador(v({ ocupadas: 99 }))).toBe('Resta 1 vaga de Fundador.')
    expect(situacaoFundador(v({ ocupadas: 100, pode: false }))).toMatch(/lista de espera/)
    expect(situacaoFundador(v({ naLista: true, posicao: 3, pode: false }))).toMatch(/posição 3/)
    expect(situacaoFundador(v({ naLista: true, pode: true }))).toMatch(/liberada/)
  })
})
