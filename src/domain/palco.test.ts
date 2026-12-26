import { describe, expect, it } from 'vitest'
import { agendaEntregas, alturas, camadasDoPreco, caminhoDoMes, trilhas } from './palco'
import type { ItemFila } from './fila'
import type { Pedido } from './pedidos'

describe('palco', () => {
  it('camadas do preço somam custo por peça mais lucro, e custo zero não aparece', () => {
    const l = camadasDoPreco({ material: 1000, energy: 100, machine: 700, labor: 0, failure: 200 }, 2, 1000)
    expect(l.map((x) => x.chave)).toEqual(['material', 'energy', 'machine', 'failure', 'lucro'])
    expect(l.reduce((t, x) => t + x.valor, 0)).toBe(2000)
    expect(camadasDoPreco({ material: 1000, energy: 0, machine: 0, labor: 0, failure: 0 }, 1, -300).map((x) => x.chave)).toEqual(['material'])
  })
  it('alturas respeitam o mínimo e somam o total', () => {
    const a = alturas([1, 1, 998], 260, 10)
    expect(a.reduce((x, y) => x + y, 0)).toBeCloseTo(260); expect(Math.min(...a)).toBeGreaterThanOrEqual(10)
    expect(alturas([0, 0], 100, 10)).toEqual([0, 0])
    expect(alturas(Array(20).fill(1), 100, 10).reduce((x, y) => x + y, 0)).toBeCloseTo(100)
  })
  it('caminho do mês: saiu começa onde entrou termina; mês no vermelho desce do zero', () => {
    const bom = caminhoDoMes({ entrou: 1000, saiu: 400, sobrou: 600, retiradas: 200, ficou: 400 })
    expect(bom.zero).toBe(0); expect(bom.barras.map((b) => [b.base, b.altura].map((n) => Math.round(n * 100)))).toEqual([[0, 100], [60, 40], [0, 60], [40, 20], [0, 40]])
    const ruim = caminhoDoMes({ entrou: 500, saiu: 1000, sobrou: -500, retiradas: 0, ficou: -500 })
    expect(ruim.zero).toBeCloseTo(0.5); expect(ruim.barras).toHaveLength(3); expect(ruim.barras[2].base).toBe(0)
    expect(caminhoDoMes({ entrou: 0, saiu: 0, sobrou: 0, retiradas: 0, ficou: 0 }).barras.every((b) => b.altura === 0)).toBe(true)
  })
  it('agenda atravessa o ano e separa atrasado, sem data e distante', () => {
    const p = (id: string, entrega: string) => ({ id, entrega }) as Pedido
    const a = agendaEntregas([p('a', '2026-12-28'), p('b', '2027-01-05'), p('c', ''), p('d', '2026-12-01'), p('e', '2027-02-01')], '2026-12-26')
    expect(a.dias).toHaveLength(11); expect(a.dias[10].dia).toBe('2027-01-05'); expect(a.dias[10].pedidos.map((x) => x.id)).toEqual(['b'])
    expect(a.fora.map((x) => x.id)).toEqual(['d', 'e', 'c'])
  })
  it('trilhas: feito não entra, impressora apagada continua e a régua cresce com a fila', () => {
    const i = (id: string, impressoraId: string, horas: number, status = 'fila') => ({ id, impressoraId, impressora: `Antiga ${impressoraId}`, horas, impressoes: 2, status }) as ItemFila
    const t = trilhas([{ id: 'a', name: 'A1' }], [i('1', 'a', 10), i('2', 'a', 1, 'feito'), i('3', 'z', 3)])
    expect(t.regua).toBe(24); expect(t.trilhas.map((x) => [x.nome, x.horas])).toEqual([['A1', 20], ['Antiga z', 6]])
    expect(trilhas([], []).trilhas).toEqual([])
  })
})
