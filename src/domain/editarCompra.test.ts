import { describe, expect, it } from 'vitest'
import { itemVazio, lancamentosDaCompra, normalizarCompra, rolosDaCompra, type Compra, type CompraDraft } from './compras'
import { planoEdicaoCompra } from './editarCompra'
import type { Filament } from './filament'
import type { Supply } from './supply'
import type { Lancamento } from './financeiro'

const fil = (p = {}) => ({ ...itemVazio('filamento'), cor: 'Verde', marca: 'Voolt3D', qtd: 2, precoCents: 9990, ...p })
const cola = (p = {}) => ({ ...itemVazio('insumo'), nome: 'Super Cola', qtd: 1, precoCents: 1500, porEmbalagem: 100, ...p })
const compra = (p: Partial<CompraDraft> = {}): Compra => ({ id: 'c1', ...normalizarCompra({ ref: 'r1', data: '2026-12-02', tipoLocal: 'fisica', local: 'Loja A', loja: '', link: '', forma: 'pix', parcelas: 1, primeiroVenc: '',
  socioId: '', devolver: false, freteCents: 0, itens: [fil(), cola()], obs: '', jurosCents: 0, contaFinId: '', ...p }) })
/** Estado do app logo depois de lançar a compra. */
function estado(c: Compra, usados: number[] = []) {
  const rolos: Filament[] = rolosDaCompra(c).map((r, i) => ({ id: `f${i}`, ...r, usedG: usados[i] ?? 0 }))
  const estoque: Supply[] = [{ id: 's1', name: 'Super Cola', category: 'Insumos', qty: 100, min: 0, costCents: 15, supplier: 'Loja A' }]
  const lancs: Lancamento[] = lancamentosDaCompra(c).map((l, i) => ({ id: `l${i}`, ...l }))
  return { rolos, estoque, lancs }
}

describe('editar compra', () => {
  it('trocar só o fornecedor atualiza rolos, estoque e lançamentos no lugar, sem criar nem apagar', () => {
    const a = compra(), e = estado(a, [300])
    const p = planoEdicaoCompra(a, { ...a, local: 'Loja B' }, e)
    expect(p.erros).toEqual([])
    expect(p.rolos.criar).toEqual([]); expect(p.rolos.remover).toEqual([])
    expect(p.rolos.atualizar.map((x) => [x.id, x.supplier, x.usedG])).toEqual([['f0', 'Loja B', 300], ['f1', 'Loja B', 0]])
    expect(p.estoque.atualizar).toEqual([{ ...e.estoque[0], supplier: 'Loja B' }])
    expect(p.lancs.criar).toEqual([]); expect(p.lancs.remover).toEqual([])
    expect(p.lancs.atualizar.every((l) => l.descricao === 'Compra Loja B')).toBe(true)
    expect(p.lancs.atualizar.map((l) => l.id).sort()).toEqual(e.lancs.map((l) => l.id).sort())
  })
  it('cola de 100 para 120: soma só a diferença no estoque; menos do que já saiu não deixa', () => {
    const a = compra(), e = estado(a)
    const mais = planoEdicaoCompra(a, { ...a, itens: [fil(), cola({ porEmbalagem: 120 })] }, e)
    expect(mais.erros).toEqual([])
    expect(mais.estoque.atualizar[0].qty).toBe(120)
    const usou = { ...e, estoque: [{ ...e.estoque[0], qty: 10 }] } // já saíram 90
    expect(planoEdicaoCompra(a, { ...a, itens: [fil(), cola({ porEmbalagem: 80 })] }, usou).erros).toEqual(['Super Cola: já saíram 90 do estoque. A quantidade da compra não pode ser menor que 90.'])
    expect(planoEdicaoCompra(a, { ...a, itens: [fil(), cola({ porEmbalagem: 95 })] }, usou).estoque.atualizar[0].qty).toBe(5)
  })
  it('rolo em uso: não sai da compra, não troca de cor e não fica com peso menor que o usado', () => {
    const a = compra(), e = estado(a, [300])
    expect(planoEdicaoCompra(a, { ...a, itens: [fil({ qtd: 1 }), cola()] }, e)).toMatchObject({ erros: [], rolos: { remover: ['f1'], criar: [] } })
    expect(planoEdicaoCompra(a, { ...a, itens: [fil({ cor: 'Azul' }), cola()] }, e).erros[0]).toMatch(/PLA Verde Voolt3D: 1 rolo já está em uso/)
    expect(planoEdicaoCompra(a, { ...a, itens: [fil({ pesoG: 250 }), cola()] }, e).erros).toEqual(['PLA Verde Voolt3D: o rolo já gastou 300 g. O peso não pode ser menor que isso.'])
    // Sem uso, trocar a cor tira os rolos antigos e cria os novos.
    const livre = planoEdicaoCompra(a, { ...a, itens: [fil({ cor: 'Azul' }), cola()] }, estado(a))
    expect(livre.rolos.remover).toEqual(['f0', 'f1']); expect(livre.rolos.criar.map((r) => r.color)).toEqual(['Azul', 'Azul'])
  })
  it('mais rolos cria só os novos; rolo apagado à mão não volta', () => {
    const a = compra(), e = estado(a)
    expect(planoEdicaoCompra(a, { ...a, itens: [fil({ qtd: 3 }), cola()] }, e).rolos.criar).toHaveLength(1)
    expect(planoEdicaoCompra(a, { ...a, local: 'Loja B' }, { ...e, rolos: e.rolos.slice(1) }).rolos.criar).toEqual([])
  })
  it('parcela já paga continua paga; parcelas a mais entram, a menos saem', () => {
    const a = compra({ forma: 'credito', parcelas: 2, primeiroVenc: '2027-01-10', itens: [cola()] })
    const e = estado(a)
    e.lancs[0] = { ...e.lancs[0], aPagar: false, data: '2027-01-08', pagoComId: 'conta1' }
    const p = planoEdicaoCompra(a, { ...a, local: 'Loja B', parcelas: 3 }, e)
    expect(p.erros).toEqual([])
    expect(p.lancs.atualizar.find((l) => l.id === 'l0')).toMatchObject({ aPagar: false, data: '2027-01-08', pagoComId: 'conta1' })
    expect(p.lancs.criar).toHaveLength(1)
    expect(planoEdicaoCompra(a, { ...a, parcelas: 1 }, e).lancs.remover).toEqual(['l1'])
  })
})
