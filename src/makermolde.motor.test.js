// @vitest-environment node
// Motor do MakerMolde: gera as peças de verdade (com a biblioteca Manifold) e confere se dá para imprimir.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import * as Motor from '../public/ferramentas/makermolde/motor.js'
import { contornoDaImagem } from '../public/ferramentas/makermolde/imagem.js'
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
const base = { fonte: 'Fredoka', larg: 60, alt: 26, esp: 3, canto: 7, letra: 10, espaco: 0, relevo: 1.4, furo: true, furoD: 4.5, forma: 'Pílula', texTam: 5, texProf: 0.6, borda: 2, folga: 0.15, furoPos: 'auto', linhas: [], entre: 2, margem: 2.5, img: false, imgAlt: 14, imgPos: 'cima' }
const placa = { ...base, larg: 160, alt: 46, esp: 4, forma: 'Retângulo', canto: 6, letra: 20, relevo: 2, furo: false }
const letra = { ...base, alt: 120, esp: 16, letra: 38, relevo: 5, fonte: 'Pacifico' }
const palavra = { ...base, larg: 180, esp: 20, letra: 20, relevo: 3, fonte: 'Pacifico', furo: false, palavra: 'ORE', palFonte: 'Montserrat', junta: -6, baseReta: true, giro: 8, dx: 18, dy: -6 }
const cfg = { camada: 0.2, paredes: 3, topo: 5, ench: 15, ferro: true }
const final = (m, v, t, h = null, op = {}) => { const r = Motor.montar(w, fontes, m, v, t, h, 'final', op); expect(r.erros).toEqual([]); expect(Motor.conferir(r.objs)).toEqual([]); return r }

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
  it('losango, estrela, contorno e furo em qualquer lado: uma peça só, com o furo aberto e o nome dentro', () => {
    for (const forma of ['Retângulo', 'Pílula', 'Coração', 'Círculo', 'Losango', 'Estrela', 'Contorno']) for (const furoPos of ['auto', 'esquerda', 'topo', 'direita']) {
      for (const linhas of [[], [{ texto: 'One Voice 10 anos', fonte: 'Anton', letra: 9, acima: true }]]) {
      const v = { ...base, forma, furoPos, larg: 70, alt: 50, linhas }, r = final('chaveiro', v, 'Ana'), sem = final('chaveiro', { ...v, furo: false }, 'Ana')
      const [corpo, nome] = r.objs[0].partes, onde = [forma, furoPos]
      expect([...onde, corpo.m.decompose().length, corpo.m.genus()]).toEqual([...onde, 1, 1]); expect(sem.objs[0].partes[0].m.genus()).toBe(0)
      // O nome não passa da peça nem cai no furo: tudo o que está logo abaixo dele é peça.
      const embaixo = nome.m.translate([0, 0, -1]).intersect(w.Manifold.cube([500, 500, 0.3]).translate([-250, -250, v.esp - 1.2]))
      expect([...onde, embaixo.subtract(corpo.m).volume() < 0.05]).toEqual([...onde, true])
    } }
    Motor.limpar()
  }, 120000)
  it('várias linhas empilham na ordem e diminuem juntas para caber', () => {
    const v = { ...base, larg: 76, alt: 34, forma: 'Retângulo', linhas: [{ texto: 'One Voice 10 anos', fonte: 'Anton', letra: 8, acima: true }, { texto: 'Bateria', fonte: 'Fredoka', letra: 6, acima: false }] }
    const b1 = Motor.bloco(w, fontes, v, 'Ana'), b0 = Motor.bloco(w, fontes, { ...v, linhas: [] }, 'Ana'); expect(b1.h).toBeGreaterThan(b0.h * 2); expect(b1.menor).toBe(6)
    expect(final('chaveiro', v, 'Ana').avisos.join()).toContain('diminuiu')
    expect(final('placa', { ...placa, linhas: v.linhas }, 'Ana').objs[0].nome).toBe('Ana One Voice 10 anos Bateria'); Motor.limpar()
  })
  it('palavra decorativa: base reta na mesa e tudo numa peça só', () => {
    for (const p of ['ORE', 'AMOR', 'Família']) for (const palFonte of ['Montserrat', 'Pacifico']) {
      const r = final('palavra', { ...palavra, palavra: p, palFonte, dy: 0 }, 'e confie'), c = Motor.caixa(r.objs[0]); expect(c.max[0] - c.min[0]).toBeGreaterThan(178)
    }
    const r = final('palavra', { ...palavra, dy: 0, giro: 0 }, 'e confie'); expect(r.objs[0].partes[0].m.decompose().length).toBe(1); expect(r.avisos).toEqual([])
    expect(final('palavra', { ...palavra, dy: -60 }, 'e confie').avisos.join()).toContain('passa da base')
    expect(Motor.montar(w, fontes, 'palavra', { ...palavra, palavra: ' ' }, 'x', null, 'final').erros).toHaveLength(1)
    for (const t of texturas.slice(0, 3)) final('palavra', { ...palavra, texTam: 14 }, 'e confie', t.h)
    Motor.limpar()
  }, 60000)
  it('nome para colar: sai separado, entra no rebaixo e não atravessa a peça', () => {
    for (const [m, v] of [['chaveiro', base], ['letra', letra], ['palavra', palavra], ['placa', placa]]) {
      const r = final(m, v, 'lua', texturas[8].h, { colar: true }), peca = r.objs.find((o) => o.id === 'peca').partes[0].m, nome = r.objs.find((o) => o.id === 'nome').partes[0].m
      expect(r.objs[0].id).toBe('peca'); expect(r.objs[0].partes).toHaveLength(1)
      const fundo = Math.min(1.2, v.esp / 2); expect(nome.translate([0, 0, v.esp - fundo + 0.01]).intersect(peca).volume()).toBeLessThan(0.05)
      expect(peca.boundingBox().min[2]).toBeCloseTo(0, 3); expect(peca.slice(0.1).area()).toBeGreaterThan(nome.slice(0.1).area())
    }
    Motor.limpar()
  }, 60000)
})

describe('MakerMolde: acento e pingo', () => {
  it('encostam na letra em todas as fontes, sem sumir dentro dela', () => {
    for (const [nome, f] of Object.entries(fontes)) for (const c of 'ijÁÀÂÃÉÊÍÓÔÕÚÜÑÇáàâãéêíóôõúüñç!?') {
      const g = Motor.linha(w, f, c, 100, 0, true), solta = Motor.linha(w, f, c, 100, 0)
      expect([nome, c, g.cs.decompose().length]).toEqual([nome, c, 1])
      expect([nome, c, g.cs.area() > solta.cs.area() * 0.93]).toEqual([nome, c, true])
    }
    Motor.limpar()
  })
  it('palavra e inicial com acento saem numa peça só', () => {
    for (const palavraG of ['Família', 'Fé', 'GRATIDÃO', 'Jói!', 'BOM DIA']) for (const palFonte of Object.keys(fontes)) expect([palavraG, palFonte, final('palavra', { ...palavra, palavra: palavraG, palFonte, dy: 0 }, '').objs[0].partes[0].m.decompose().length]).toEqual([palavraG, palFonte, 1])
    for (const n of ['Ígor', 'Ângela', 'Érica', 'Çelik']) expect(final('letra', letra, n).objs[0].partes[0].m.decompose().length).toBe(1)
    Motor.limpar()
  }, 60000)
})

describe('MakerMolde: imagem da pessoa', () => {
  // Desenha direto nos pixels: anel com um ponto separado.
  const desenho = (n, fundo, tinta) => { const px = new Uint8ClampedArray(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - n / 2, y - n / 2), c = (d < n * 0.35 && d > n * 0.2) || Math.hypot(x - n * 0.92, y - n * 0.5) < n * 0.05; px.set(c ? tinta : fundo, (y * n + x) * 4) } return px }
  it('acha o desenho com fundo branco, escuro ou transparente, com o furo no meio', () => {
    for (const [f, t] of [[[255, 255, 255, 255], [240, 200, 20, 255]], [[20, 20, 30, 255], [200, 30, 40, 255]], [[0, 0, 0, 0], [255, 255, 255, 255]]]) {
      const r = contornoDaImagem(desenho(200, f, t), 200, 200); expect(r.erro).toBeUndefined(); expect(r.polis).toHaveLength(3)
      const cs = new w.CrossSection(r.polis, 'EvenOdd'), H = 200 * 0.7; expect(cs.area() * H * H).toBeGreaterThan(Math.PI * 200 * 200 * (0.35 ** 2 - 0.2 ** 2) * 0.97); expect(cs.area() * H * H).toBeLessThan(Math.PI * 200 * 200 * (0.35 ** 2 - 0.2 ** 2 + 0.05 ** 2) * 1.03)
    }
  })
  it('recusa foto e imagem lisa, com explicação', () => {
    const n = 200, ruido = new Uint8ClampedArray(n * n * 4).map((_, i) => (i % 4 === 3 ? 255 : (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) * 127)); expect(contornoDaImagem(ruido, n, n).erro).toContain('foto')
    expect(contornoDaImagem(new Uint8ClampedArray(n * n * 4).fill(255), n, n).erro).toContain('Não achei')
  })
  it('entra na peça em cima, ao lado ou como o formato dela', () => {
    const img = contornoDaImagem(desenho(200, [255, 255, 255, 255], [0, 0, 0, 255]), 200, 200)
    for (const forma of ['Pílula', 'Contorno', 'Estrela']) for (const imgPos of ['cima', 'lado', 'forma']) for (const t of ['Ana', '']) {
      const r = final('chaveiro', { ...base, forma, imgPos, img: true, larg: 60, alt: 40 }, t, null, { img }); expect([forma, imgPos, t, r.objs[0].partes[0].m.decompose().length]).toEqual([forma, imgPos, t, 1])
    }
    final('placa', { ...placa, img: true, imgPos: 'lado', imgAlt: 24 }, 'Oi', null, { img }); Motor.limpar()
  }, 60000)
})
