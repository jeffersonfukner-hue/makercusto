import { describe, expect, it } from 'vitest'
import { consumir, roloVigente, trocasDePreco, vigencias } from './consumo'
import { pricePerKg, type Filament } from './filament'

const rolo = (id: string, color: string, boughtAt: string, priceCents: number, extra: Partial<Filament> = {}): Filament =>
  ({ id, name: `PLA ${color} ${id}`, supplier: '', brand: '', material: 'PLA', color, priceCents, weightG: 1000, boughtAt, ...extra })

describe('preço por rolo com validade', () => {
  const velho = rolo('a', 'Preto', '2026-10-01', 8000)
  const novo = rolo('b', 'Preto', '2026-11-20', 9500)
  it('vale o rolo mais antigo enquanto ele tiver filamento', () => {
    expect(roloVigente([novo, velho], 'Preto')?.id).toBe('a')
  })
  it('rolo em uso vale antes de qualquer outro', () => {
    expect(roloVigente([velho, { ...novo, status: 'em_uso' }], 'Preto')?.id).toBe('b')
  })
  it('acabou: vale o próximo', () => {
    expect(roloVigente([{ ...velho, status: 'acabou' }, novo], 'Preto')?.id).toBe('b')
    expect(roloVigente([{ ...velho, usedG: 1000 }, novo], 'Preto')?.id).toBe('b')
  })
  it('sem cor ou sem rolo da cor: nada', () => {
    expect(roloVigente([velho], '')).toBeUndefined()
    expect(roloVigente([velho], 'Branco')).toBeUndefined()
  })
  it('situação de cada rolo por cor', () => {
    const v = vigencias([novo, velho, rolo('c', 'Preto', '2026-11-25', 9900), rolo('d', 'Branco', '2026-11-01', 7000), { ...rolo('e', 'Preto', '2026-09-01', 7000), status: 'acabou' }])
    expect(Object.fromEntries(v)).toEqual({ a: 'agora', b: 'proximo', c: 'fila', d: 'agora', e: 'encerrado' })
  })
  it('ao acabar um rolo, avisa o próximo preço', () => {
    const r = consumir([{ ...velho, usedG: 900, status: 'em_uso' }, novo], [{ cor: 'Preto', g: 150 }])
    expect(trocasDePreco(r, pricePerKg)).toEqual([{ acabou: velho.name, cor: 'Preto', antes: 80, proximo: { nome: novo.name, precoKg: 95 } }])
  })
  it('acabou o último rolo da cor: sem próximo', () => {
    const r = consumir([{ ...velho, usedG: 950 }], [{ cor: 'Preto', g: 50 }])
    expect(trocasDePreco(r, pricePerKg)[0].proximo).toBeUndefined()
  })
})
