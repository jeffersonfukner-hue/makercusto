// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { gunzipSync, gzipSync, strFromU8, strToU8 } from '../public/ferramentas/personalizador/lib/fflate.js'
import { anexoDe, apagar, desempacotar, digital, duplicar, empacotar, guardarModelo, LIMITE, nomeLivre, ordenar, quando, renomear, separar, sincronizar, visiveis } from '../public/ferramentas/makermolde/modelos.js'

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
  it('chaveiro: guarda a logo do caminho próprio, as imagens a mais e a do verso, e mais nada', () => {
    const img = { prop: 1, polis: [] }, outra = { prop: 2, polis: [] }, banco = { a: outra, b: outra, c: outra }
    const c = S('chaveiro', { img, banco }); Object.assign(c.v.chaveiro, { caminho: 'logo', extras: [{ id: 'a' }], verso: 'logo', versoImg: 'b' })
    expect(separar(c).anexo).toEqual({ img, imgInv: false, banco: { a: outra, b: outra } })
    const d = structuredClone(c); d.banco.b.prop = 3; expect(separar(d).marca).not.toBe(separar(c).marca)
    Object.assign(c.v.chaveiro, { caminho: 'montar', extras: [], verso: 'texto' }); expect(separar(c).anexo).toBeNull()
  })
  it('duplicar tem vida própria, e excluir leva o anexo junto', async () => {
    const d = cofre(), c = S('chaveiro', { img: { prop: 1, polis: [] } }); c.v.chaveiro.img = true
    const { id } = await guardarModelo(d, separar(c), info, 1)
    expect(await duplicar(d, await d.le(id), null, 2)).toBe('ok')
    expect((await d.todos()).map((i) => i.nome)).toEqual(['Chaveiro Ana', 'Chaveiro Ana (2)'])
    await apagar(d, await d.le(id))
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

const zip = { empacotar: (a) => empacotar(a, gzipSync, strToU8), desempacotar: (t) => desempacotar(t, gunzipSync, strFromU8) }
const conta = (nome = 'eu') => { const l = new Map(); return { l, conta: nome, indice: async () => [...l.values()].map(({ id, mudou, excluido }) => ({ id, mudou, excluido })), baixar: async (ids) => ids.map((i) => structuredClone(l.get(i))), anexo: async (id) => l.get(id).anexo ?? null, enviar: async (x) => { l.set(x.id, { ...l.get(x.id), ...structuredClone(x) }); return 'ok' } } }
const nomes = async (d) => visiveis(await d.todos(), 'eu').map((i) => i.nome).sort()

describe('MakerMolde: Meus modelos na conta', () => {
  it('imagem, textura e peça voltam idênticas depois de comprimidas; grande demais não vai', () => {
    const a = { img: { prop: 1.5, polis: [[[0, 0], [1, 0.25]]] }, textura: new Float32Array([0, .5, 1]), peca: { nome: 'á.stl', lida: { pos: new Float64Array([1.1, 2, 3]), ix: new Uint32Array([0, 1, 2]) } } }
    expect(zip.desempacotar(zip.empacotar(a))).toEqual(a)
    expect(zip.empacotar({ peca: { lida: { pos: Float32Array.from({ length: 90000 }, () => Math.random()) } } })).toBeNull()
  })
  it('vai de um aparelho para o outro com a imagem, e nome novo e exclusão também', async () => {
    const mac = cofre(), ipad = cofre(), n = conta(), c = S('chaveiro', { img: { prop: 1, polis: [[[0, 0], [1, 0], [1, 1]]] } }); c.v.chaveiro.img = true
    const { id } = await guardarModelo(mac, separar(c), { ...info, conta: 'eu' }, 10)
    expect(await sincronizar(mac, n, zip)).toBe('conta'); expect(await sincronizar(ipad, n, zip)).toBe('conta')
    expect(await nomes(ipad)).toEqual(['Chaveiro Ana'])
    expect((await anexoDe(ipad, await ipad.le(id), n, zip)).img).toEqual(c.img)
    await renomear(ipad, await ipad.le(id), 'Presente', 20); await sincronizar(ipad, n, zip); await sincronizar(mac, n, zip)
    expect(await nomes(mac)).toEqual(['Presente']); expect(n.l.get(id).anexo).toBeTruthy()
    await apagar(mac, await mac.le(id), 30); expect(await nomes(mac)).toEqual([])
    await sincronizar(mac, n, zip); await sincronizar(ipad, n, zip)
    expect([(await mac.todos()).length, (await ipad.todos()).length, ipad.l.anexos.size, n.l.get(id).excluido]).toEqual([0, 0, 0, true])
  })
  it('parado, não reenvia nada; mudou nos dois, vale o mais novo', async () => {
    const mac = cofre(), ipad = cofre(), n = conta(), { id } = await guardarModelo(mac, separar(S()), { ...info, conta: 'eu' }, 10)
    await sincronizar(mac, n, zip); await sincronizar(ipad, n, zip)
    let idas = 0; const env = n.enviar; n.enviar = (x) => { idas++; return env(x) }
    await sincronizar(mac, n, zip); await sincronizar(ipad, n, zip); expect(idas).toBe(0)
    await renomear(mac, await mac.le(id), 'Velho', 20); await renomear(ipad, await ipad.le(id), 'Novo', 30)
    await sincronizar(ipad, n, zip); await sincronizar(mac, n, zip); expect(await nomes(mac)).toEqual(['Novo'])
  })
  it('duas pessoas no mesmo navegador: uma não vê nem envia o que é da outra', async () => {
    const d = cofre(), eu = conta('eu'), ela = conta('ela')
    await guardarModelo(d, separar(S()), { ...info, conta: 'eu' }, 10); await sincronizar(d, eu, zip); await sincronizar(d, ela, zip)
    expect([visiveis(await d.todos(), 'ela').length, ela.l.size, eu.l.size]).toEqual([0, 0, 1])
  })
  it('sem a tabela no banco ou sem internet, nada se perde no aparelho', async () => {
    const d = cofre(), n = conta(); await guardarModelo(d, separar(S()), { ...info, conta: 'eu' }, 10)
    n.indice = async () => { throw Object.assign(new Error(), { semTabela: true }) }; expect(await sincronizar(d, n, zip)).toBe('local')
    n.indice = async () => { throw new Error('rede') }; expect(await sincronizar(d, n, zip)).toBe('falhou')
    expect(await nomes(d)).toEqual(['Chaveiro Ana'])
  })
})
