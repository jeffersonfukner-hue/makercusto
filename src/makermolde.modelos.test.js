// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { apagar, digital, duplicar, guardarModelo, LIMITE, nomeLivre, ordenar, quando, separar } from '../public/ferramentas/makermolde/modelos.js'

const cofre = () => { const l = { itens: new Map(), anexos: new Map() }; return { l, le: async (k, a = 'itens') => l[a].get(k), poe: async (k, v, a = 'itens') => (v === undefined ? void l[a].delete(k) : (l[a].set(k, structuredClone(v)), k)), todos: async (a = 'itens') => [...l[a].values()] } }
const S = (m = 'chaveiro', x = {}) => ({ modelo: m, lote: false, lista: 'sobra', troca: 'ams', img: null, v: { chaveiro: { texto: 'Ana', img: false }, caixa: { formaC: 'Chaveiro' }, redonda: { peca: 'Base' }, ajustar: { passos: [] } }, ...x })
const info = { nome: 'Chaveiro Ana', medida: '50 × 25 × 4 mm', mini: '' }

describe('MakerMolde: Meus modelos', () => {
  it('guarda, não repete o que é igual e separa o que mudou', async () => {
    const d = cofre()
    expect((await guardarModelo(d, separar(S()), info, 1000)).como).toBe('novo')
    expect((await guardarModelo(d, separar(S()), info, 5000)).como).toBe('igual')
    const b = S(); b.v.chaveiro.texto = 'Bia'
    expect((await guardarModelo(d, separar(b), info, 3000)).como).toBe('novo')
    const l = ordenar(await d.todos())
    expect(l.map((i) => i.cfg.vs.chaveiro.texto)).toEqual(['Ana', 'Bia'])
    expect(l[0].em).toBe(5000)
  })
  it('leva junto só o que o modelo usa: imagem, peça e o chaveiro da embalagem', () => {
    const img = { prop: 1, polis: [[[0, 0], [1, 0], [1, 1]]] }, peca = { nome: 'a.stl', lida: { pos: new Float32Array([1, 2, 3]) } }
    expect(separar(S('chaveiro', { img }), { peca }).anexo).toBeNull()
    const c = S('chaveiro', { img }); c.v.chaveiro.img = true
    expect(separar(c, { peca }).anexo).toEqual({ img, imgInv: false })
    expect(Object.keys(separar(S('caixa')).cfg.vs)).toEqual(['caixa', 'chaveiro'])
    expect(separar(S('ajustar'), { peca }).anexo.peca).toBe(peca)
    expect(separar(S('redonda'), { peca }).anexo).toBeNull()
    expect(separar(S()).cfg.lista).toBe('')
  })
  it('duplicar tem vida própria, e excluir leva o anexo junto', async () => {
    const d = cofre(), c = S('chaveiro', { img: { prop: 1, polis: [] } }); c.v.chaveiro.img = true
    const { id } = await guardarModelo(d, separar(c), info, 1)
    expect(await duplicar(d, await d.le(id), 2)).toBe('ok')
    expect((await d.todos()).map((i) => i.nome)).toEqual(['Chaveiro Ana', 'Chaveiro Ana (2)'])
    await apagar(d, id)
    expect([(await d.todos()).length, d.l.anexos.size]).toEqual([1, 1])
  })
  it('sem espaço, sem permissão ou cheio: avisa e não deixa pedaço para trás', async () => {
    const d = cofre(), poe = d.poe
    expect((await guardarModelo({ ...d, todos: async () => undefined }, separar(S()), info)).como).toBe('falhou')
    const c = S('chaveiro', { img: { prop: 1, polis: [] } }); c.v.chaveiro.img = true
    d.poe = async (k, v, a) => (v !== undefined && a !== 'anexos' ? undefined : poe(k, v, a))
    expect((await guardarModelo(d, separar(c), info)).como).toBe('falhou')
    expect(d.l.anexos.size).toBe(0)
    d.poe = poe; for (let i = 0; i < LIMITE; i++) await poe('k' + i, { id: 'k' + i, marca: i + .5 })
    expect((await guardarModelo(d, separar(S()), info)).como).toBe('cheio')
  })
  it('nome da cópia, data e impressão digital', () => {
    expect(nomeLivre('Ana (2)', [{ nome: 'Ana' }, { nome: 'Ana (2)' }])).toBe('Ana (3)')
    const h = new Date(2026, 11, 24, 9).getTime()
    expect([quando(h, h), quando(new Date(2026, 11, 23, 23).getTime(), h), quando(new Date(2026, 11, 1).getTime(), h)]).toEqual(['hoje', 'ontem', '01/12/2026'])
    expect(digital([1, 2, 3])).not.toBe(digital([3, 2, 1]))
  })
})
