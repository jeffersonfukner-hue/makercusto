// @vitest-environment node
// Peça redonda do MakerMolde: lê o arquivo da pessoa, acha a parte redonda e põe nome e textura em volta.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import * as Motor from '../public/ferramentas/makermolde/motor.js'
import * as Peca from '../public/ferramentas/makermolde/peca.js'
import carregar from '../public/ferramentas/personalizador/lib/manifold.js'
import { strFromU8, strToU8, unzipSync, zipSync } from '../public/ferramentas/personalizador/lib/fflate.js'

const pasta = resolve(process.cwd(), 'public/ferramentas/makermolde'), janela = {}, fontes = {}
let w, tex
beforeAll(async () => {
  new Function('window', readFileSync(resolve(pasta, 'texturas.js'), 'utf8'))(janela); tex = janela.TEXTURAS
  for (const f of ['Anton', 'Fredoka', 'Pacifico']) fontes[f] = JSON.parse(readFileSync(resolve(pasta, 'fontes', f + '.json'), 'utf8'))
  w = await carregar({ wasmBinary: readFileSync(resolve(pasta, '../personalizador/lib/manifold.wasm')) }); w.setup(); Motor.vigiar(w)
})
afterEach(() => { Motor.limpar(); return new Promise((f) => setTimeout(f)) })
const base = { peca: 'Base', diam: 70, diamT: 60, altP: 25, parede: 2, fundo: 2, encD: 0, encP: 5, volta: 150, lisa: 1.5, dy: 0, fonte: 'Anton', letra: 10, espaco: 0, relevo: 1, linhas: [], entre: 2, img: false, imgAlt: 12, imgPos: 'lado', corN: '#ffffff', texTam: 8, texProf: 0.6 }
const faz = (v, t = 'Marina', h = null, op = {}) => { const r = Motor.montar(w, fontes, 'redonda', v, t, h, 'final', op); expect(r.erros).toEqual([]); expect(Motor.conferir(r.objs)).toEqual([]); return r }
const dep = { unzipSync, texto: strFromU8 }
const envia = (bytes, nome = 'a.stl') => { const l = Peca.lerArquivo(nome, bytes, dep); expect(l.erro).toBeUndefined(); const m = Peca.medir(l); return { ...m, ...Peca.solido(w, m) } }
/** Troféu de teste: base de 60 mm com 18 de altura, haste fina em cima. */
const trofeu = () => w.Manifold.union([w.CrossSection.circle(30, 128).extrude(18), w.CrossSection.circle(6, 64).extrude(60)])

describe('MakerMolde: peça redonda', () => {
  it('base, base com encaixe e pote saem na medida', () => {
    for (const v of [base, { ...base, encD: 20, encP: 8 }, { ...base, peca: 'Pote', altP: 60 }]) {
      const r = faz(v, ''), m = r.objs[0].partes[0].m, c = m.boundingBox(); expect(c.max[0] - c.min[0]).toBeGreaterThan(69); expect(c.max[2]).toBeCloseTo(v.altP, 3); expect(m.genus()).toBe(0); expect(m.decompose().length).toBe(1)
      const q = (R1, R2, H) => Math.PI * H * (R1 * R1 + R1 * R2 + R2 * R2) / 3, cheio = q(35, 30, v.altP); expect(m.volume() / cheio).toBeLessThan(1.001); if (v === base) expect(m.volume() / cheio).toBeGreaterThan(0.98)
    }
    expect(Motor.montar(w, fontes, 'redonda', { ...base, encD: 60 }, 'A', null).erros.length).toBe(1)
    expect(Motor.montar(w, fontes, 'redonda', { ...base, peca: 'Pote', diam: 20, diamT: 20, parede: 9 }, 'A', null).erros.length).toBe(1)
  })
  it('o nome fica na frente, para fora, colado na peça e lido da esquerda para a direita', () => {
    const r = faz({ ...base, letra: 12 }, 'LI'), [p, n] = r.objs[0].partes, c = n.m.boundingBox(); expect(c.max[1]).toBeLessThan(-28); expect(n.m.volume()).toBeGreaterThan(0)
    for (const q of n.m.decompose()) expect(q.intersect(p.m).volume()).toBeGreaterThan(5)
    // O pé do L fica à direita da haste: o nome não saiu espelhado.
    const L = n.m.decompose().sort((a, b) => a.boundingBox().min[0] - b.boundingBox().min[0])[0], b = L.boundingBox(), alto = L.trimByPlane([0, 0, 1], b.max[2] - 2).boundingBox(); expect(b.max[0] - alto.max[0]).toBeGreaterThan(1.5); expect(Math.abs(b.min[0] - alto.min[0])).toBeLessThan(0.8)
  })
  it('texto comprido e várias linhas diminuem até caber na volta e na altura', () => {
    const r = faz({ ...base, letra: 14, linhas: [{ texto: 'Turma de 2026', fonte: 'Fredoka', letra: 9, acima: false }] }, 'Maximiliano Albuquerque'); expect(r.avisos).toContain('letra diminuiu para caber'); const c = r.objs[0].partes[1].m.boundingBox(); expect(c.min[2]).toBeGreaterThan(0.6); expect(c.max[2]).toBeLessThan(24.4); expect(c.max[1]).toBeLessThan(12)
    expect(faz({ ...base, volta: 330 }, 'Volta inteira com o nome').objs[0].partes[1].m.volume()).toBeGreaterThan(0)
  })
  it.each(Array.from({ length: 14 }, (_, i) => i))('textura %i fecha em volta da base e do pote', (i) => {
    for (const v of [base, { ...base, peca: 'Pote', diamT: 80 }]) { const l = faz(v, '').objs[0].partes[0].m.volume(), m = faz(v, '', tex[i].h).objs[0].partes[0].m; expect(m.volume()).toBeGreaterThan(l + 10); expect(m.genus()).toBe(0); expect(m.decompose().length).toBe(1) }
  }, 60000)
  it('acha sozinho a base redonda do troféu enviado e põe nome e textura nela', () => {
    const a = envia(Motor.stl(trofeu().translate([40, -12, 7]))); expect(a.crua).toBe(false); expect(a.H).toBeCloseTo(60, 2); expect(a.melhor[0]).toBeLessThan(0.3); expect(a.melhor[1]).toBeGreaterThan(17.5); expect(a.melhor[1]).toBeLessThan(18.3); expect(a.pico(9)).toBeCloseTo(30, 1)
    const r = faz({ ...base, peca: 'Arquivo' }, 'Ana', tex[0].h, { arq: a }), c = r.objs[0].partes[1].m.boundingBox(); expect(c.min[2]).toBeGreaterThan(3); expect(c.max[2]).toBeLessThan(15); expect(r.objs[0].partes[0].m.decompose().length).toBe(1)
    const em = (dy) => Motor.montar(w, fontes, 'redonda', { ...base, peca: 'Arquivo', letra: 5, dy }, 'Ana', null, 'final', { arq: a }); expect(em(9).erros.join()).toMatch(/não cabe/); expect(em(30).objs[0].partes[1].m.boundingBox().min[1]).toBeGreaterThan(-8)
  })
  it('lê .3mf com peça deslocada, girada e em componentes, e o próprio arquivo do MakerMolde', () => {
    const r = faz(base, 'Zé'), cfg = { camada: 0.2, paredes: 3, topo: 5, ench: 15, ferro: false }, d = Motor.distribuir(r.objs, 256), z = Motor.arquivo3mf(zipSync, strToU8, d.mesas[0], { titulo: 'x', cfg, troca: 'ams', planoNome: 0 }), x = strFromU8(unzipSync(z)['3D/3dmodel.model']); expect(x).toMatch(/paint_seam="4"/)
    const a = envia(z, 'a.3mf'); expect(a.H).toBeCloseTo(25, 2)
    const t = trofeu().rotate([-90, 0, 0]), g = t.getMesh(), V = [], T = []; for (let i = 0; i < g.numVert; i++) V.push(`<vertex x="${g.vertProperties[i * 3]}" y="${g.vertProperties[i * 3 + 1]}" z="${g.vertProperties[i * 3 + 2]}"/>`); for (let i = 0; i < g.triVerts.length; i += 3) T.push(`<triangle v1="${g.triVerts[i]}" v2="${g.triVerts[i + 1]}" v3="${g.triVerts[i + 2]}"/>`)
    const doc = (c, b) => strToU8(`<model><resources>${c}</resources><build>${b}</build></model>`), m = zipSync({ '3D/3dmodel.model': doc('<object id="2" type="model"><components><component p:path="/3D/Objects/o.model" objectid="1" transform="1 0 0 0 0 1 0 -1 0 5 5 5"/></components></object>', '<item objectid="2" transform="1 0 0 0 1 0 0 0 1 100 90 0"/><item objectid="2"/>'), '3D/Objects/o.model': doc(`<object id="1" type="model"><mesh><vertices>${V.join('')}</vertices><triangles>${T.join('')}</triangles></mesh></object>`, '') })
    const q = Peca.lerArquivo('t.3mf', m, dep); expect(q.varios).toBe(2); const e = Peca.medir(q); expect(e.H).toBeCloseTo(60, 2); expect(e.larg).toBeCloseTo(60, 1)
  })
  it('peça deitada: virar até ficar em pé', () => {
    let l = Peca.lerArquivo('a.stl', Motor.stl(trofeu().rotate([90, 0, 0])), dep), em = 0; for (let i = 0; i < 4; i++) { const m = Peca.medir(l); if (m.melhor && m.melhor[0] < 0.3 && Math.abs(m.pico(9) - 30) < 0.2) em++; l = Peca.virar(l) } expect(em).toBe(1)
    const a = Peca.medir(l), c = Peca.medir(Peca.rodar(l)); expect([c.larg, c.prof, c.H].map(Math.round)).toEqual([a.prof, a.larg, a.H].map(Math.round))
  })
  it('caneca com alça: acha o centro certo, põe o nome na frente e deixa a textura de fora', () => {
    const cor = w.CrossSection.circle(40, 128).extrude(90).subtract(w.CrossSection.circle(37, 128).extrude(90).translate([0, 0, 3])), alca = w.Manifold.cube([24, 10, 50]).translate([38, -5, 20])
    const l = Peca.lerArquivo('c.stl', Motor.stl(cor.add(alca)), dep), lado = Peca.medir(l); expect(lado.pico(45)).toBeCloseTo(40, 0)
    expect(lado.soFrente).toBe(true); const m = Peca.medir(Peca.rodar(l)); expect(m.soFrente).toBe(true); expect(m.melhor[1] - m.melhor[0]).toBeGreaterThan(85); expect(Math.abs(m.pico(45) - 40)).toBeLessThan(0.3)
    const r = faz({ ...base, peca: 'Arquivo', letra: 12 }, 'Ana', tex[0].h, { arq: { ...m, ...Peca.solido(w, m) } }); expect(r.avisos.join()).toMatch(/alça/); const c = r.objs[0].partes[1].m.boundingBox(); expect(c.min[1]).toBeLessThan(-40.5); expect(c.min[1]).toBeGreaterThan(-41.5)
  })
  it('quadrada não é redonda; malha aberta ainda recebe o nome; arquivo ruim avisa', () => {
    const q = envia(Motor.stl(w.Manifold.cube([50, 50, 20], true))); expect(q.melhor).toBe(null); expect(Motor.montar(w, fontes, 'redonda', { ...base, peca: 'Arquivo' }, 'Ana', null, 'final', { arq: q }).avisos.join()).toMatch(/parte redonda/)
    const s = Motor.stl(trofeu()), n = new DataView(s.buffer).getUint32(80, true), f = s.slice(0, 84 + (n - 1) * 50); new DataView(f.buffer).setUint32(80, n - 1, true)
    const a = envia(f); expect(a.crua).toBe(true); const r = faz({ ...base, peca: 'Arquivo' }, 'Ana', tex[0].h, { arq: a }); expect(r.objs[0].partes.map((p) => p.nome)).toEqual(['Peça', 'Textura', 'Nome']); expect(Motor.juntar(w, r.objs[0]).partes.length).toBe(3); expect(Motor.stl(r.objs[0].partes[0].m).length).toBeGreaterThan(1000)
    for (const b of [strToU8('oi'), strToU8('PK\x03\x04quebrado'), new Uint8Array(0)]) expect(Peca.lerArquivo('x.stl', b, dep).erro).toBeTruthy()
  })
})

describe('MakerMolde: ajustar peça', () => {
  const vai = (passos, m = trofeu()) => { const r = Motor.ajustar(w, m, passos); expect(Motor.conferir([{ partes: [{ nome: 'Peça', m: r.m }] }])).toEqual([]); expect(r.m.boundingBox().min[2]).toBeCloseTo(0, 5); expect(r.marcas.length).toBe(passos.length); return r }
  const PI = Math.PI
  it('cortar: fica a parte pedida, plana', () => {
    expect(vai([{ t: 'cortar', z: 18, lado: 'baixo' }]).m.volume()).toBeCloseTo(vai([], w.CrossSection.circle(30, 128).extrude(18)).m.volume(), 0)
    const c = vai([{ t: 'cortar', z: 18, lado: 'cima' }]); expect(c.medida[2]).toBeCloseTo(42, 3); expect(c.medida[0]).toBeCloseTo(12, 1); expect(c.marcas).toEqual([[0]])
    for (const z of [0, 60, 90]) { const r = vai([{ t: 'cortar', z, lado: 'baixo' }]); expect(r.avisos[0]).toMatch(/entre 0 e 60/); expect(r.medida[2]).toBeCloseTo(60, 3) }
  })
  it('esticar, virar cilindro, juntar disco, furar e aumentar: medidas e volume conferem', () => {
    const v0 = trofeu().volume(), area = w.CrossSection.circle(30, 128).area()
    let r = vai([{ t: 'esticar', z: 9, mais: 5 }]); expect(r.medida[2]).toBeCloseTo(65, 2); expect((r.m.volume() - v0) / area).toBeCloseTo(5, 1); expect(r.marcas).toEqual([[9, 14]])
    r = vai([{ t: 'cilindro', z1: 0, z2: 10, d: 80 }]); expect(r.medida[0]).toBeCloseTo(80, 1); expect(r.medida[2]).toBeCloseTo(60, 1)
    r = vai([{ t: 'disco', d: 90, furo: 0, h: 3, lado: 'baixo' }]); expect(r.medida.map(Math.round)).toEqual([90, 90, 63]); expect((r.m.volume() - v0) / (PI * 45 * 45)).toBeCloseTo(3, 1); expect(vai([{ t: 'disco', d: 20, furo: 8, h: 4, lado: 'cima' }]).medida[2]).toBeCloseTo(64, 1)
    r = vai([{ t: 'furar', d: 6, fundo: 10, x: 0, y: 0, lado: 'baixo' }]); expect((v0 - r.m.volume()) / (PI * 9)).toBeCloseTo(10, 1); expect(r.m.genus()).toBe(0); expect(vai([{ t: 'furar', d: 6, fundo: 0, x: 20, y: 0, lado: 'cima' }]).m.genus()).toBe(1); expect(vai([{ t: 'furar', d: 6, fundo: 5, x: 20, y: 0, lado: 'cima' }]).avisos[0]).toMatch(/não pegou/)
    r = vai([{ t: 'tamanho', pct: 200 }]); expect(r.medida.map(Math.round)).toEqual([120, 120, 120])
  })
  it('em sequência: a ordem vale e a marca anda junto com a peça', () => {
    const r = vai([{ t: 'esticar', z: 9, mais: 4 }, { t: 'disco', d: 80, furo: 0, h: 5, lado: 'baixo' }, { t: 'tamanho', pct: 50 }]); expect(r.medida[2]).toBeCloseTo((60 + 4 + 5) / 2, 1); expect(r.marcas[0]).toEqual([7, 9]); expect(r.avisos).toEqual([])
    expect(vai([{ t: 'cilindro', z1: 5, z2: 5, d: 10 }, { t: 'disco', d: 10, furo: 12, h: 3, lado: 'cima' }]).avisos.length).toBe(2)
    expect(vai([{ t: 'cortar', z: 18, lado: 'cima' }, { t: 'disco', d: 10, furo: 0, h: 3, lado: 'cima' }]).m.decompose().length).toBe(1)
    expect(vai([{ t: 'disco', d: 60, furo: 40, h: 3, lado: 'cima' }]).avisos[0]).toMatch(/2 partes soltas/)
  })
})
