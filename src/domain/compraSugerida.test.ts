import { describe, expect, it } from 'vitest'
import { compraSugerida, tituloSugestao } from './compraSugerida'
import type { Filament } from './filament'
import type { FaltaImprimir, ItemFila } from './fila'
import type { Supply } from './supply'

const rolo = (id: string, color: string, usedG = 0, x: Partial<Filament> = {}) => ({ id, name: `PLA ${color}`, color, weightG: 1000, usedG, boughtAt: '2026-11-01', status: 'em_uso', supplier: 'Loja X', priceCents: 9000, ...x }) as unknown as Filament
const item = (x: Partial<ItemFila>): ItemFila => ({ id: 'f', impressoraId: 'a1', impressora: 'A1', dia: '2026-12-05', produto: 'Caneca', parte: 'Base', impressoes: 1, pecasPorImpressao: 1, horas: 1, cores: [], pedido: 0, status: 'fila', descontos: [], ...x })
const insumo = (x: Partial<Supply>): Supply => ({ id: 'i', name: 'Argola', category: 'Insumo', qty: 10, min: 0, costCents: 50, supplier: 'Loja Y', ...x })

describe('sugestão de compra', () => {
  it('fila maior que o que resta: rolos que faltam, com preço da última compra', () => {
    const r = compraSugerida({ rolos: [rolo('a', 'Vermelho', 700)], insumos: [], faltas: [], fila: [item({ cores: [{ cor: 'vermelho', g: 900 }] }), item({ cores: [{ cor: 'Vermelho', g: 500 }], status: 'feito' })] })
    expect(r.itens).toHaveLength(1)
    expect(r.itens[0]).toMatchObject({ cor: 'Vermelho', precisa: 900, resta: 300, rolos: 1, loja: 'Loja X', custo: 9000 })
    expect(tituloSugestao(r.itens[0])).toBe('Vermelho: 1 rolo')
  })
  it('pedido ainda fora da fila conta pelas placas', () => {
    const falta = { falta: 5, parte: { pecasPorImpressao: 2, cores: [{ cor: 'Preto', g: 400 }] } } as unknown as FaltaImprimir
    const r = compraSugerida({ rolos: [rolo('a', 'Preto')], insumos: [], fila: [], faltas: [falta] })
    expect(r.itens[0]).toMatchObject({ cor: 'Preto', precisa: 1200, rolos: 1 }) // 3 placas x 400 g
  })
  it('cor no fim sem fila sugere 1 rolo; cor folgada não aparece', () => {
    const r = compraSugerida({ rolos: [rolo('a', 'Branco', 900), rolo('b', 'Azul', 100)], insumos: [], fila: [], faltas: [] })
    expect(r.itens.map((x) => x.tipo === 'filamento' && x.motivo)).toEqual(['Restam só 100 g'])
  })
  it('insumo no aviso repõe até o dobro; sem preço conta à parte', () => {
    const r = compraSugerida({ rolos: [], fila: [], faltas: [], insumos: [insumo({ qty: 3, min: 5 }), insumo({ id: 'j', name: 'Led', qty: 0, min: 2, costCents: 0 }), insumo({ id: 'k', name: 'Ímã', qty: 9, min: 5 })] })
    expect(r.itens.map(tituloSugestao)).toEqual(['Argola: 7 un', 'Led: 4 un'])
    expect(r.total).toBe(350)
    expect(r.semPreco).toBe(1)
  })
})
