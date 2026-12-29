// @vitest-environment node
// Aros da caneca no MakerMolde: por fora, idênticos aos aprovados; por dentro, na medida pedida; e iguais à ferramenta antiga.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import * as Aros from '../public/ferramentas/makermolde/aros.js'
import * as Motor from '../public/ferramentas/makermolde/motor.js'
import * as Peca from '../public/ferramentas/makermolde/peca.js'
import carregar from '../public/ferramentas/personalizador/lib/manifold.js'
import { gunzipSync } from '../public/ferramentas/personalizador/lib/fflate.js'

const velho = resolve(process.cwd(), 'public/ferramentas/personalizador'), lidos = {}, fontes = {}
let w
beforeAll(async () => {
  w = await carregar({ wasmBinary: readFileSync(resolve(velho, 'lib/manifold.wasm')) }); w.setup(); Motor.vigiar(w)
  for (const t of ['reto', 'conico']) lidos[t] = Aros.lerAprovado(readFileSync(resolve(velho, Aros.APROVADO[t].arquivo), 'utf8'), gunzipSync)
  fontes.Anton = JSON.parse(readFileSync(resolve(velho, '../makermolde/fontes/Anton.json'), 'utf8'))
})
afterEach(() => { Motor.limpar(); return new Promise((f) => setTimeout(f)) })
const r2 = (p, i) => Math.hypot(p[i], p[i + 1])
const v = { peca: 'Arquivo', volta: 150, lisa: 1.5, dy: 0, fonte: 'Anton', letra: 10, espaco: 0, relevo: 1, linhas: [], entre: 2, img: false, corN: '#ffffff', texTam: 8, texProf: 0.6 }

describe('MakerMolde: aros da caneca', () => {
  it.each([['reto', 83.2, 76], ['reto', 83.2, 81.5], ['conico', 80.1, 77], ['conico', 80.1, 84]])('%s: por fora não muda nada e por dentro fica na medida', (t, original, alvo) => {
    const a = lidos[t], b = Aros.ajustarAprovado(t, a, alvo); expect(Aros.abertura(a.pos)).toBe(original); expect(b.ix).toBe(a.ix); let mudou = 0, fora = 0, altura = 0
    for (let i = 0; i < a.pos.length; i += 3) { const d = Math.abs(r2(a.pos, i) - r2(b.pos, i)); if (b.pos[i + 2] !== a.pos[i + 2]) altura++; if (d > 1e-4) { mudou++; if (r2(a.pos, i) > 43.03) fora++ } } expect([fora, altura]).toEqual([0, 0]); expect(mudou).toBeGreaterThan(100)
    expect(Aros.abertura(b.pos)).toBeCloseTo(t === 'conico' ? Math.min(alvo, 82.6) : alvo, 1)
    expect(Aros.ajustarAprovado(t, a, 0).pos).toBe(a.pos)
  })
  it.each(['reto', 'conico'])('%s aprovado com nome: fecha, o nome fica a 11 mm da base, para fora da textura, e o anel de teste sai cortado', (t) => {
    const a = Aros.ajustarAprovado(t, lidos[t], 81.5), m = Peca.medir(lidos[t]), s = Peca.solido(w, a); expect(s.crua).toBe(false); expect(m.melhor).toBeTruthy(); expect(m.soFrente).toBe(false)
    const r = Motor.montar(w, fontes, 'redonda', v, 'Jefferson', null, 'final', { arq: { ...m, ...s, centro: 11 } }); expect(r.erros).toEqual([]); expect(Motor.conferir(r.objs)).toEqual([]); expect(r.avisos).toEqual([])
    const [corpo, nome] = r.objs[0].partes, c = nome.m.boundingBox(); expect(corpo.m).toBe(s.m); expect((c.min[2] + c.max[2]) / 2).toBeCloseTo(11, 0); expect(-c.min[1]).toBeGreaterThan(m.pico(11) + 0.9); expect(-c.min[1]).toBeLessThan(m.pico(4) + 1.2)
    for (const parte of ['topo', 'base']) { const f = Aros.fatia(s.m, parte, 3), b = f.boundingBox(); expect(b.min[2]).toBeCloseTo(0, 3); expect(b.max[2]).toBeCloseTo(3, 2); expect(f.volume()).toBeGreaterThan(1000); if (parte === 'topo') expect(Aros.abertura(f.getMesh().vertProperties)).toBeCloseTo(81.5, 0) }
    s.m.delete()
  }, 30000)
  it('personalizado: todas as texturas fecham e a medida confere', () => {
    for (const p of [Aros.PRESETS.reto, Aros.PRESETS.conico]) for (const textura of ['canecas', 'losangos', 'lisa']) {
      const a = { ...p, textura }; expect(Aros.validarAjustavel(a)).toEqual([]); const g = Aros.girarPerfil(Aros.perfilAjustavel(a), true), s = Peca.solido(w, { pos: g.pos, ix: g.idx }); expect(s.crua).toBe(false); expect(s.m.genus()).toBe(1); expect(s.m.boundingBox().max[2]).toBeCloseTo(a.altura, 3); expect(Aros.abertura(g.pos)).toBeCloseTo(81.5, 1); s.m.delete() }
    expect(Aros.validarAjustavel({ ...Aros.PRESETS.reto, extTopo: 82 }).length).toBe(1)
  }, 30000)
  it('medidor: anel liso fecha, na medida pedida, com e sem a base do aro', () => {
    for (const medBase of [true, false]) for (const [medD, medH] of [[76, 10], [82.5, 22], [84.5, 40]]) {
      const x = { medD, medH, medParede: 1.2, medBase, medN: 1, medPasso: 0.5 }; expect(Aros.validarMedidor(x)).toBe(''); const g = Aros.girarPerfil(Aros.perfilMedidor(x)), s = Peca.solido(w, { pos: g.pos, ix: g.idx }), b = s.m.boundingBox()
      expect([s.crua, s.m.genus()]).toEqual([false, 1]); expect(Aros.abertura(g.pos)).toBeCloseTo(medD, 1); expect(b.max[2]).toBeCloseTo(medH, 3); expect(b.max[0]).toBeCloseTo(medBase ? 47.25 : medD / 2 + 1.2, 2); s.m.delete() }
    expect(Aros.validarMedidor({ medD: 84, medPasso: 0.5, medN: 3, medParede: 1.2, medBase: true })).toMatch(/84,5/)
  })
  it.each(['reto', 'conico'])('%s aprovado com 93,4 por fora: o lado de fora anda por igual, furo, rebaixo e altura ficam', (t) => {
    const l = lidos[t], f = Aros.mudarFora(l, 93.4); expect(Aros.mudarFora(l, 94.5).pos).toBe(l.pos)
    let maior = 0, dentro = 0, z = 0, volta = 0
    for (let i = 0; i < l.pos.length; i += 3) { const a = r2(l.pos, i), b = r2(f.pos, i); maior = Math.max(maior, b); if (l.pos[i + 2] !== f.pos[i + 2]) z++; if (a < 43.09 && a !== b) dentro++; if (a > 45.11 && Math.abs(a - b - 0.55) > 1e-3) volta++ }
    expect(maior * 2).toBeCloseTo(93.4, 1); expect([dentro, z, volta]).toEqual([0, 0, 0]); expect(Aros.abertura(f.pos)).toBe(Aros.abertura(l.pos))
    const p = Aros.ajustarAprovado(t, f, 82), m = Peca.medir(f), s = Peca.solido(w, p); expect(s.crua).toBe(false); expect(m.pico(11)).toBeCloseTo(Peca.medir(l).pico(11) - 0.55, 1)
    const r = Motor.montar(w, fontes, 'redonda', v, 'Jefferson', null, 'final', { arq: { ...m, ...s, centro: 11 } }); expect(r.erros).toEqual([]); expect(Motor.conferir(r.objs)).toEqual([])
    const c = r.objs[0].partes[1].m.boundingBox(); expect(-c.min[1]).toBeGreaterThan(m.pico(11) + 0.9); expect(-c.min[1]).toBeLessThan(m.pico(4) + 1.2); s.m.delete()
  }, 30000)
  it('personalizado e medidor com outro diâmetro de fora fecham na medida, sem mexer no de dentro', () => {
    for (const fora of [92, 93.4, 96]) for (const p of [Aros.PRESETS.reto, Aros.PRESETS.conico]) for (const textura of ['canecas', 'lisa']) {
      const a = { ...p, textura }, x = Aros.perfilAjustavel(a), y = Aros.perfilComFora(x, a, fora), g = Aros.girarPerfil(y, true), g0 = Aros.girarPerfil(x, true), s = Peca.solido(w, { pos: g.pos, ix: g.idx })
      expect(Aros.validarFora(a, fora)).toBe(''); expect(y[1][0]).toBeCloseTo(47.1 - (94.5 - fora) / 2, 5); expect(y[0]).toEqual(x[0]); expect(y.slice(-10)).toEqual(x.slice(-10)); expect(y.every((q, i) => q[1] === x[i][1])).toBe(true)
      expect(s.crua).toBe(false); expect(s.m.genus()).toBe(1); expect(s.m.boundingBox().max[0] * 2).toBeCloseTo(fora, 1); expect(Aros.abertura(g.pos)).toBe(Aros.abertura(g0.pos)); s.m.delete() }
    const g = Aros.girarPerfil(Aros.perfilMedidor({ medD: 82.5, medH: 22, medParede: 1.2, medBase: true, foraD: 93.4 })), s = Peca.solido(w, { pos: g.pos, ix: g.idx }); expect(s.crua).toBe(false); expect(s.m.boundingBox().max[0] * 2).toBeCloseTo(93.4, 1); s.m.delete()
    expect(Aros.validarFora(Aros.PRESETS.reto, 98)).toMatch(/96/); expect(Aros.validarFora({ extTopo: 90.5, boca: 86 }, 93.4)).toMatch(/fina/)
  }, 30000)
  it('perfil salvo na ferramenta antiga abre com as mesmas medidas', () => {
    const at = { ...Aros.PRESETS.reto }; const { interno, ...sem } = Aros.PRESETS.conico; void interno
    expect(Aros.dadosDoPerfil(Aros.PRESETS.conico, at)).toEqual(Aros.PRESETS.conico); expect(Aros.dadosDoPerfil({ ...sem, textura: false }, at)).toMatchObject({ interno: 82.6, bocaIgual: false, textura: 'lisa' }); expect(Aros.dadosDoPerfil({ bordaInf: 4, bordaSup: 6 }, at).bordasDif).toBe(true)
  })
  it('as contas são as mesmas da ferramenta antiga, linha por linha', () => {
    const html = readFileSync(resolve(velho, 'index.html'), 'utf8'), novo = readFileSync(resolve(velho, '../makermolde/aros.js'), 'utf8'), fn = (t, n) => { const i = t.indexOf(`function ${n}(`); return t.slice(i, t.indexOf('\n}', i)) }
    for (const n of ['perfilAjustavel', 'validarAjustavel', 'texturaCanecas']) expect(fn(novo, n)).toBe(fn(html, n))
    const b64 = (t) => /d: Int8Array\.from\(atob\('([^']+)'/.exec(t)[1]; expect(b64(novo)).toBe(b64(html))
  })
})
