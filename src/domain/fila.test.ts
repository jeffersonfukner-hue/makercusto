import { describe, expect, it } from 'vitest'
import { addFila, avisosDeCor, custoMaquina, faltaImprimir, impressoesPara, parseFila, partesDoProduto, usosDoItem, type ItemFila, type ItemFilaDraft } from './fila'
import { emptyPart, type SavedProduct } from './product'
import { todasAsLinhas } from './trabalhos'
import type { Pedido } from './pedidos'
import type { Filament } from './filament'

const input = {
  parts: [
    { ...emptyPart(), name: 'Base', hours: 2, piecesPerPrint: 1, perProduct: 1, lines: [{ color: 'Preto', pricePerKg: 100, modelG: 60, flushedG: 5, towerG: 5 }] },
    { ...emptyPart(), name: 'Logo do Time', hours: 1, piecesPerPrint: 4, perProduct: 2, lines: [{ color: 'Vermelho', pricePerKg: 100, modelG: 8, flushedG: 1, towerG: 1 }, { color: 'Branco', pricePerKg: 100, modelG: 4, flushedG: 0, towerG: 0 }] },
  ],
  bought: [], watts: 150, tariff: 1, printerPrice: 3000, lifetimeHours: 3000, laborMinutes: 0, laborRate: 20, failurePct: 0, marginPct: 50,
}
const caneca: SavedProduct = { id: 'c1', name: 'Caneca do Flamengo CRF', savedAt: '2026-12-04T00:00:00Z', input, kind: 'produto' }
const linhas = todasAsLinhas([], [caneca])
const ped = (numero: number, status: Pedido['status'], qtd: number) => ({ id: `p${numero}`, numero, status, clienteNome: 'Ana', entrega: '2026-12-10', itens: [{ nome: 'Caneca do Flamengo CRF', qtd }] }) as unknown as Pedido
const item = (x: Partial<ItemFilaDraft>): ItemFilaDraft => ({ impressoraId: 'a1', impressora: 'Kobra X A1', dia: '2026-12-05', produto: 'Caneca do Flamengo CRF', parte: 'Base',
  impressoes: 1, pecasPorImpressao: 1, horas: 2, cores: [{ cor: 'Preto', g: 70 }], pedido: 0, status: 'fila', descontos: [], ...x })
const rolo = (id: string, color: string, usedG = 0) => ({ id, name: `PLA ${color}`, color, weightG: 1000, usedG, boughtAt: '2026-11-01', status: 'em_uso' }) as unknown as Filament

describe('fila de produção', () => {
  it('partes do produto com o gasto de uma impressão', () => {
    const ps = partesDoProduto('caneca do flamengo crf', [caneca], linhas)
    expect(ps.map((p) => p.parte)).toEqual(['Base', 'Logo do Time'])
    expect(ps[0].cores).toEqual([{ cor: 'Preto', g: 70 }])
    expect(ps[1].pecasPorImpressao).toBe(4); expect(ps[1].porProduto).toBe(2)
  })
  it('o que falta imprimir: pedido × peças por produto, menos fila e feitos; orçamento não entra', () => {
    const fila = addFila([], item({ pedido: 7, parte: 'Logo do Time', impressoes: 1, pecasPorImpressao: 4, status: 'feito' }), 'f1')
    const f = faltaImprimir([ped(7, 'confirmado', 3), ped(8, 'orcamento', 5)], fila, [caneca], linhas)
    expect(f.map((x) => [x.pedido, x.parte.parte, x.precisa, x.falta])).toEqual([[7, 'Base', 3, 3], [7, 'Logo do Time', 6, 2]])
    expect(impressoesPara(2, 4)).toBe(1); expect(impressoesPara(6, 4)).toBe(2)
  })
  it('aviso de cor: duas impressoras, um rolo; e filamento que não dá', () => {
    let fila: ItemFila[] = addFila([], item({}), 'a')
    fila = addFila(fila, item({ impressoraId: 'a2', impressora: 'Kobra X A2', impressoes: 20 }), 'b')
    const av = avisosDeCor(fila, [rolo('r1', 'Preto', 300)])
    expect(av.some((a) => a.tipo === 'disputa' && /A1 e Kobra X A2|A1.*A2/.test(a.texto))).toBe(true)
    expect(av.some((a) => a.tipo === 'falta')).toBe(true) // 21 × 70 g = 1470 g; restam 700 g
    expect(avisosDeCor(fila, [rolo('r1', 'Preto'), rolo('r2', 'Preto')]).filter((a) => a.tipo === 'disputa')).toEqual([])
  })
  it('custo de máquina pela impressora que imprimiu, e gramas para descontar', () => {
    const f = { id: 'x', ...item({ impressoes: 3 }) }
    expect(usosDoItem(f)).toEqual([{ cor: 'Preto', g: 210 }])
    expect(custoMaquina(f, { watts: 150, priceCents: 300000, lifetimeHours: 3000 }, 1)).toEqual({ energia: 90, desgaste: 600 })
  })
  it('lê e valida o que veio guardado', () => {
    const l = addFila([], item({}), 'a')
    expect(parseFila(JSON.stringify([...l, { id: 'z', lixo: true }]))).toHaveLength(1)
    expect(() => addFila([], item({ impressoes: 0 }), 'b')).toThrow()
  })
})

describe('sem cor informada', () => {
  it('não desconta rolo nenhum', async () => {
    const { usosDoItem } = await import('./fila')
    expect(usosDoItem({ id: 'x', ...item({ cores: [{ cor: '', g: 40 }, { cor: 'Preto', g: 10 }] }) })).toEqual([{ cor: 'Preto', g: 10 }])
  })
})
