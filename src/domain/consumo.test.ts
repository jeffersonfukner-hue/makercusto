import { describe, expect, it } from 'vitest'
import { consumir, desfazer, parseRegistros, restanteG } from './consumo'
import type { Filament } from './filament'

const r = (id: string, color: string, boughtAt: string, extra: Partial<Filament> = {}): Filament =>
  ({ id, name: id, supplier: '', brand: '', material: 'PLA', color, priceCents: 8000, weightG: 1000, boughtAt, ...extra })

describe('consumir', () => {
  it('desconta do rolo em uso da cor e marca como em uso', () => {
    const x = consumir([r('a', 'Preto', '2026-01-01')], [{ cor: 'Preto', g: 120.2 }])
    expect(x.rolos[0].usedG).toBe(121); expect(x.rolos[0].status).toBe('em_uso'); expect(restanteG(x.rolos[0])).toBe(879)
    expect(x.faltou).toEqual([])
  })
  it('rolo em uso vem antes de reserva e novo', () => {
    const x = consumir([r('novo', 'Preto', '2026-01-01'), r('uso', 'Preto', '2026-03-01', { status: 'em_uso' })], [{ cor: 'Preto', g: 10 }])
    expect(x.descontos.map((d) => d.id)).toEqual(['uso'])
  })
  it('quando zera vira acabou e o próximo (reserva, depois mais antigo) assume', () => {
    const lista = [r('a', 'Preto', '2026-01-01', { status: 'em_uso', usedG: 950 }), r('novo', 'Preto', '2026-02-01'), r('res', 'Preto', '2026-03-01', { status: 'reserva' })]
    const x = consumir(lista, [{ cor: 'Preto', g: 80 }])
    expect(x.rolos.find((f) => f.id === 'a')).toMatchObject({ usedG: 1000, status: 'acabou' })
    expect(x.rolos.find((f) => f.id === 'res')).toMatchObject({ usedG: 30, status: 'em_uso' })
    expect(x.rolos.find((f) => f.id === 'novo')?.usedG).toBeUndefined()
    expect(x.descontos[0]).toMatchObject({ id: 'a', g: 50, acabou: true })
  })
  it('avisa a cor sem rolo e não desconta nada dela', () => {
    const x = consumir([r('a', 'Preto', '2026-01-01')], [{ cor: 'Vermelho', g: 40 }])
    expect(x.faltou).toEqual([{ cor: 'Vermelho', g: 40 }]); expect(x.rolos[0].usedG).toBeUndefined()
  })
  it('falta parcial quando o filamento da cor não basta', () => {
    const x = consumir([r('a', 'Preto', '2026-01-01', { usedG: 900 })], [{ cor: 'Preto', g: 150 }])
    expect(x.faltou).toEqual([{ cor: 'Preto', g: 50 }]); expect(x.rolos[0].status).toBe('acabou')
  })
  it('cor vazia (calculadora) usa qualquer rolo, em uso primeiro', () => {
    const x = consumir([r('a', 'Preto', '2026-01-01'), r('b', 'Azul', '2026-02-01', { status: 'em_uso' })], [{ cor: '', g: 5 }])
    expect(x.descontos[0].id).toBe('b')
  })
  it('desfazer devolve os gramas e o status de antes', () => {
    const lista = [r('a', 'Preto', '2026-01-01', { status: 'em_uso', usedG: 950 }), r('res', 'Preto', '2026-03-01', { status: 'reserva' })]
    const x = consumir(lista, [{ cor: 'Preto', g: 80 }])
    const volta = desfazer(x.rolos, { id: '1', quando: '', nome: 'x', qtd: 1, descontos: x.descontos })
    expect(volta.find((f) => f.id === 'a')).toMatchObject({ usedG: 950, status: 'em_uso' })
    expect(volta.find((f) => f.id === 'res')).toMatchObject({ usedG: 0, status: 'reserva' })
  })
  it('registros guardados inválidos viram lista vazia', () => {
    expect(parseRegistros('nao e json')).toEqual([]); expect(parseRegistros(null)).toEqual([])
  })
})
