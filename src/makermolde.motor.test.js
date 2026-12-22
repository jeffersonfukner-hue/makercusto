// @vitest-environment node
// Motor do MakerMolde: gera as peças de verdade (com a biblioteca Manifold) e confere se dá para imprimir.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import * as Motor from '../public/ferramentas/makermolde/motor.js'
import carregar from '../public/ferramentas/personalizador/lib/manifold.js'
import { strFromU8, strToU8, unzipSync, zipSync } from '../public/ferramentas/personalizador/lib/fflate.js'

const pasta = resolve(process.cwd(), 'public/ferramentas/makermolde')
const janela = {}
let w, fontes, texturas
beforeAll(async () => {
  for (const f of ['fontes.js', 'texturas.js']) new Function('window', readFileSync(resolve(pasta, f), 'utf8'))(janela)
  fontes = janela.FONTES; texturas = janela.TEXTURAS
  w = await carregar({ wasmBinary: readFileSync(resolve(pasta, '../personalizador/lib/manifold.wasm')) }); w.setup(); Motor.vigiar(w)
})
const base = { fonte: 'Fredoka', larg: 60, alt: 26, esp: 3, canto: 7, letra: 10, espaco: 0, relevo: 1.4, furo: true, furoD: 4.5, forma: 'Pílula', texTam: 5, texProf: 0.6, borda: 2, folga: 0.15 }
const placa = { ...base, larg: 160, alt: 46, esp: 4, forma: 'Retângulo', canto: 6, letra: 20, relevo: 2, furo: false }
const letra = { ...base, alt: 120, esp: 16, letra: 38, relevo: 5, fonte: 'Pacifico' }
const cfg = { camada: 0.2, paredes: 3, topo: 5, ench: 15, ferro: true }
const final = (m, v, t, h = null) => { const r = Motor.montar(w, fontes, m, v, t, h, 'final'); expect(r.erros).toEqual([]); expect(Motor.conferir(r.objs)).toEqual([]); return r }

describe('MakerMolde: motor', () => {
  it('todas as formas saem fechadas e com a medida pedida', () => {
    for (const forma of ['Retângulo', 'Pílula', 'Coração', 'Círculo']) for (const [larg, alt] of [[30, 14], [60, 26], [76, 60]]) {
      const r = final('chaveiro', { ...base, forma, larg, alt }, 'Ana'), c = Motor.caixa(r.objs[0])
      expect(r.objs[0].partes[0].m.decompose().length).toBe(1)
      expect(c.min[2]).toBeCloseTo(0, 3)
      if (forma === 'Retângulo' || forma === 'Pílula') { expect(c.max[0] - c.min[0]).toBeCloseTo(larg, 1); expect(c.max[1] - c.min[1]).toBeCloseTo(alt, 1) }
    }
    Motor.limpar()
  })
  it('as 14 texturas viram peça fechada, da menor à maior', () => {
    expect(texturas.length).toBe(14)
    for (const t of texturas) for (const texTam of [2, 9]) final('chaveiro', { ...base, texTam }, 'Zé', t.h)
    Motor.limpar()
  }, 120000)
  it('nomes difíceis: acento, uma letra, comprido, emoji e vazio', () => {
    for (const fonte of Object.keys(fontes)) for (const t of ['Conceição', 'Í', 'Maria Aparecida dos Anjos']) final('chaveiro', { ...base, fonte }, t)
    expect(final('chaveiro', base, 'Zé 😀').avisos.join()).toContain('😀')
    expect(final('chaveiro', base, '').objs[0].partes).toHaveLength(1)
    expect(final('chaveiro', base, 'Maria Aparecida dos Anjos').avisos.join()).toContain('Abaixo de 5 mm')
    Motor.limpar()
  }, 120000)
  it('letra com nome sai numa peça só, sem nada solto', () => {
    for (const ini of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') { const r = final('letra', letra, ini + 'elena'); expect([ini, r.objs[0].partes[0].m.decompose().length]).toEqual([ini, 1]) }
    final('letra', letra, 'Ígor'); expect(Motor.montar(w, fontes, 'letra', letra, '  ', null, 'final').erros).toHaveLength(1)
    Motor.limpar()
  }, 120000)
  it('placa: a aba entra no pé com a folga pedida', () => {
    for (const forma of ['Retângulo', 'Pílula']) {
      const [p, pe] = final('placa', { ...placa, forma }, 'Recepção').objs
      // Monta de verdade: a placa em pé, com a aba no encaixe, não pode bater no pé.
      const corpo = p.partes[0].m.rotate([90, 0, 0]).translate([0, placa.esp / 2, Motor.PE_ALTURA + placa.alt / 2])
      expect(corpo.intersect(pe.partes[0].m).volume()).toBeLessThan(0.01)
      expect(corpo.translate([0, 0.4, 0]).intersect(pe.partes[0].m).volume()).toBeGreaterThan(1)
    }
    expect(Motor.montar(w, fontes, 'placa', { ...placa, forma: 'Pílula', larg: 80, alt: 70 }, 'Oi', null, 'final').erros[0]).toContain('estreita')
    Motor.limpar()
  })
  it('distribui em mesas sem encostar nem sair, e recusa o que não cabe', () => {
    const o = final('chaveiro', base, 'Ana').objs[0], d = Motor.distribuir(Array.from({ length: 40 }, () => o), 220)
    expect(d.mesas.flat()).toHaveLength(40)
    for (const m of d.mesas) for (const [i, a] of m.entries()) { const q = (g) => { const c = Motor.caixa(g.o); return [g.x + c.min[0], g.y + c.min[1], g.x + c.max[0], g.y + c.max[1]] }, A = q(a)
      expect(Math.min(...A)).toBeGreaterThanOrEqual(4.9); expect(Math.max(...A)).toBeLessThanOrEqual(215.1)
      for (const b of m.slice(i + 1)) { const B = q(b); expect(A[2] <= B[0] || B[2] <= A[0] || A[3] <= B[1] || B[3] <= A[1]).toBe(true) } }
    expect(Motor.distribuir(final('letra', { ...letra, alt: 200 }, 'Helena').objs, 180).erro).toContain('não cabe')
    Motor.limpar()
  })
  it('o .3mf leva peça e nome separados, a configuração e a pausa na altura do nome', () => {
    const r = final('chaveiro', base, 'Zé & Ana'), m = Motor.distribuir(r.objs, 256).mesas[0]
    const abrir = (troca) => { const z = unzipSync(Motor.arquivo3mf(zipSync, strToU8, m, { titulo: 't', cfg, troca, planoNome: r.planoNome })); return Object.fromEntries(Object.entries(z).map(([k, v]) => [k, strFromU8(v)])) }
    const a = abrir('ams'), c = a['Metadata/model_settings.config']
    expect(a['3D/3dmodel.model']).toContain('Zé &amp; Ana'); expect(a['3D/3dmodel.model']).not.toContain('NaN')
    expect(c).toContain('key="wall_loops" value="3"'); expect(c).toContain('key="ironing_type" value="top"'); expect(c).toMatch(/value="Nome"\/><metadata key="extruder" value="2"/)
    expect(a['Metadata/custom_gcode_per_layer.xml']).toBeUndefined()
    const p = abrir('pausa'), z = +p['Metadata/custom_gcode_per_layer.xml'].match(/top_z="([\d.]+)"/)[1]
    expect(z).toBeGreaterThan(r.planoNome); expect(z).toBeLessThanOrEqual(r.planoNome + 2 * cfg.camada); expect(p['Metadata/model_settings.config']).not.toContain('value="2"/></part>')
    Motor.limpar()
  })
  it('a prévia tem o mesmo tamanho do arquivo', () => {
    for (const [m, v] of [['chaveiro', base], ['placa', placa], ['letra', letra]]) { const A = Motor.montar(w, fontes, m, v, 'Ana', null).objs, B = final(m, v, 'Ana').objs; A.forEach((o, i) => Motor.caixa(o).max.forEach((x, k) => expect(x).toBeCloseTo(Motor.caixa(B[i]).max[k], 2))) }
    Motor.limpar()
  })
})
