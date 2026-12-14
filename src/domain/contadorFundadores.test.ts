import { describe, expect, it } from 'vitest'
import { FUNDADOR_PRAZO_DIAS, textoContador, textoReserva } from './fundadores'

describe('contador dos Fundadores', () => {
  it('conta as vagas reservadas e quantas restam', () => {
    expect(textoContador({ vagas: 100, interessados: 0 })).toEqual({ principal: '0/100 vagas reservadas', detalhe: 'Restam 100 vagas' })
    expect(textoContador({ vagas: 100, interessados: 99 }).detalhe).toBe('Resta 1 vaga')
  })
  it('passou das vagas: trava em 100/100 e mostra a lista de espera', () => {
    expect(textoContador({ vagas: 100, interessados: 101 })).toEqual({ principal: '100/100 vagas reservadas', detalhe: '1 pessoa na lista de espera' })
    expect(textoContador({ vagas: 100, interessados: 130 }).detalhe).toBe('30 pessoas na lista de espera')
  })
  it('mensagem depois de reservar: vaga, lista de espera ou só "está na lista"', () => {
    expect(textoReserva(38, 100)).toContain(`vaga nº 38 de 100`)
    expect(textoReserva(38, 100)).toContain(`${FUNDADOR_PRAZO_DIAS} dias para assinar`)
    expect(textoReserva(103, 100)).toContain('nº 3 da lista de espera')
    expect(textoReserva(null, 100)).toBe('Pronto. Seu e-mail está na lista. Avisamos por e-mail quando a venda abrir.')
  })
})
