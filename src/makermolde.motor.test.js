// @vitest-environment node
// Motor do MakerMolde: gera as peças de verdade (com a biblioteca Manifold) e confere se dá para imprimir.
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import * as Motor from '../public/ferramentas/makermolde/motor.js'
import { contornoDaImagem } from '../public/ferramentas/makermolde/imagem.js'
import carregar from '../public/ferramentas/personalizador/lib/manifold.js'
import { strFromU8, strToU8, unzipSync, zipSync } from '../public/ferramentas/personalizador/lib/fflate.js'

const pasta = resolve(process.cwd(), 'public/ferramentas/makermolde')
const janela = {}
let w, fontes, todas, texturas
beforeAll(async () => {
  new Function('window', readFileSync(resolve(pasta, 'texturas.js'), 'utf8'))(janela)
  todas = Object.fromEntries(readdirSync(resolve(pasta, 'fontes')).map((f) => [f.replace('.json', ''), JSON.parse(readFileSync(resolve(pasta, 'fontes', f), 'utf8'))]))
  fontes = Object.fromEntries(['Pacifico', 'Fredoka', 'Anton', 'Righteous', 'Montserrat', 'Lobster'].map((k) => [k, todas[k]])); texturas = janela.TEXTURAS
  w = await carregar({ wasmBinary: readFileSync(resolve(pasta, '../personalizador/lib/manifold.wasm')) }); w.setup(); Motor.vigiar(w)
})
const base = { fonte: 'Fredoka', larg: 60, alt: 26, esp: 3, canto: 7, letra: 10, espaco: 0, relevo: 1.4, furo: true, furoD: 4.5, forma: 'Pílula', texTam: 5, texProf: 0.6, borda: 2, folga: 0.15, furoPos: 'auto', linhas: [], entre: 2, margem: 2.5, img: false, imgAlt: 14, imgPos: 'cima' }
const placa = { ...base, larg: 160, alt: 46, esp: 4, forma: 'Retângulo', canto: 6, letra: 20, relevo: 2, furo: false }
const letra = { ...base, alt: 120, esp: 16, letra: 38, relevo: 5, fonte: 'Pacifico' }
const palavra = { ...base, larg: 180, esp: 20, letra: 20, relevo: 3, fonte: 'Pacifico', furo: false, palavra: 'ORE', palFonte: 'Montserrat', junta: -6, baseReta: true, giro: 8, dx: 18, dy: -6 }
const cfg = { camada: 0.2, paredes: 3, topo: 5, ench: 15, ferro: true }
const final = (m, v, t, h = null, op = {}) => { const r = Motor.montar(w, fontes, m, v, t, h, 'final', op); expect(r.erros).toEqual([]); expect(Motor.conferir(r.objs)).toEqual([]); return r }

// As contas são síncronas: esta pausa deixa o vitest respirar entre um teste e outro.
afterEach(() => new Promise((f) => setTimeout(f)))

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
    for (const [nome, f] of Object.entries(todas).filter(([k]) => k !== 'BlackOps')) for (const c of 'ijÁÀÂÃÉÊÍÓÔÕÚÜÑÇáàâãéêíóôõúüñç!?') {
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

describe('MakerMolde: alfabeto', () => {
  const alf = { ...base, fonte: 'Fredoka', alt: 80, esp: 8, maius: true, minus: false, num: false, acentos: false, pont: false, letras: '', qtd: 1, gruda: true }
  const tudo = { ...alf, maius: true, minus: true, num: true, acentos: true, pont: true }
  it('conjuntos, cópias e letras escolhidas saem em ordem', () => {
    expect(Motor.letrasDe(alf).map((x) => x.c).join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ')
    expect(Motor.letrasDe({ ...alf, qtd: 2 })).toHaveLength(52)
    expect(Motor.letrasDe({ ...alf, letras: 'natal NÃO 2!' }).map((x) => x.c).join('')).toBe('NOÃaalnt2!')
    expect(Motor.letrasDe({ ...alf, maius: false })).toHaveLength(0)
    expect(Motor.alfabeto(w, todas, { ...alf, maius: false }, null, 256).erros).toHaveLength(1)
  })
  it('as 26 fontes têm todas as letras, e cada letra sai fechada e inteira', () => {
    expect(Object.keys(todas)).toHaveLength(26)
    for (const fonte of Object.keys(todas)) {
      const q = Motor.alfabeto(w, todas, { ...tudo, fonte }, null, 256, 'final'); expect([fonte, q.erros, q.avisos]).toEqual([fonte, [], []])
      for (const { c } of Motor.letrasDe(tudo)) { const p = q.fazer(c); expect([fonte, c, Motor.conferir([{ partes: p }]), p[0].m.decompose().length]).toEqual([fonte, c, [], 1]) }
      Motor.limpar()
    }
  }, 240000)
  it('com textura, a letra continua fechada; sem grudar, o acento fica solto', () => {
    const q = Motor.alfabeto(w, todas, alf, texturas[0].h, 256, 'final'); for (const c of 'AGÃ') expect(Motor.conferir([{ partes: q.fazer(c) }])).toEqual([])
    expect(Motor.alfabeto(w, todas, { ...alf, gruda: false }, null, 256, 'final').fazer('Ã')[0].m.decompose().length).toBe(2); Motor.limpar()
  })
  it('letra gigante vai uma por mesa; a que não cabe é recusada', () => {
    expect(Motor.alfabeto(w, todas, { ...alf, alt: 200, letras: 'ABCDE' }, null, 256).mesas).toHaveLength(5)
    expect(Motor.alfabeto(w, todas, { ...alf, alt: 280 }, null, 256).erros[0]).toContain('não cabe'); Motor.limpar()
  })
  it('o nome do arquivo diz a faixa de letras', () => {
    const f = (t, conj = 'maius') => [...t].map((nome) => ({ o: { nome, conj } }))
    expect(Motor.faixa(f('ABCDEF'))).toBe('a-ate-f'); expect(Motor.faixa(f('Z'))).toBe('z'); expect(Motor.faixa(f('GGHH'))).toBe('g-ate-h')
    expect(Motor.faixa([...f('YZ'), ...f('ÁÇÜ', 'acentos'), ...f('ab', 'minus'), ...f('012', 'num'), ...f('.,', 'pont')])).toBe('y-ate-z-acentos-minusculas-a-ate-b-numeros-0-ate-2-pontuacao'); expect(Motor.faixa(f('ÁÀÇ', 'acentos'))).toBe('acentos-a-ate-c')
  })
  it('várias mesas no mesmo arquivo: cada uma no seu lugar, com a lista de peças', () => {
    const q = Motor.alfabeto(w, todas, { ...alf, letras: 'ABCDE', alt: 150 }, null, 256, 'final'); for (const { o } of q.mesas.flat()) o.partes = q.fazer(o.nome)
    expect(q.mesas.length).toBeGreaterThan(2); const z = unzipSync(Motor.arquivo3mf(zipSync, strToU8, q.mesas, { titulo: 't', cfg, troca: 'uma', planoNome: 0, mesa: 256 })), c = strFromU8(z['Metadata/model_settings.config']), m = strFromU8(z['3D/3dmodel.model'])
    expect(c.match(/<plate>/g)).toHaveLength(q.mesas.length); expect(c.match(/<model_instance>/g)).toHaveLength(5)
    const xs = [...m.matchAll(/<item [^>]*transform="1 0 0 0 1 0 0 0 1 ([-\d.]+) ([-\d.]+) 0"/g)].map((k) => [Math.floor(+k[1] / 307.2), Math.floor(+k[2] / 307.2)].join()); expect(new Set(xs).size).toBe(q.mesas.length); Motor.limpar()
  })
})

describe('MakerMolde: caixas', () => {
  const cx = { formaC: 'Retângulo', lados: 20, porPeca: false, larg: 60, prof: 50, altI: 40, cantoC: 4, parede: 1.6, fundo: 1.6, empilha: true, tampa: true, folga: 0.2, sobra: 0.8, itL: 50, itA: 50, itE: 4.4, itN: 10, texTam: 6, texProf: 0.6 }
  const faz = (v, h = null, p = null) => { const r = Motor.caixote(w, v, h, 'final', p); expect(r.erros).toEqual([]); expect(Motor.conferir(r.objs)).toEqual([]); for (const o of r.objs) expect(o.partes[0].m.decompose().length).toBe(1); return r }
  it('de 3 a 60 lados: fechada, uma peça, e cabe dentro o que foi pedido', () => {
    for (const v of [cx, { ...cx, formaC: 'Círculo' }, { ...cx, formaC: 'Hexágono' }, ...[3, 4, 5, 8, 20, 60].map((lados) => ({ ...cx, formaC: 'Lados', lados }))]) for (const empilha of [true, false]) {
      const r = faz({ ...v, empilha, cantoC: 1 }), corpo = r.objs[0].partes[0].m, piso = r.fora[2] - v.altI - 4
      const item = v.formaC === 'Retângulo' ? w.Manifold.cube([57.9, 47.9, v.altI], false).translate([-28.95, -23.95, 0]) : w.CrossSection.circle(29.5, 60).extrude(v.altI)
      expect([v.formaC, v.lados, empilha, item.translate([0, 0, piso + 0.01]).intersect(corpo).volume() < 0.5]).toEqual([v.formaC, v.lados, empilha, true])
    }
    Motor.limpar()
  }, 60000)
  it('uma encaixa na outra, e a tampa fecha, com a folga pedida', () => {
    for (const formaC of ['Retângulo', 'Hexágono', 'Círculo']) {
      const r = faz({ ...cx, formaC }), c = r.objs[0].partes[0].m, em = (z) => c.translate([0, 0, z]).intersect(c).volume()
      expect(em(r.passo + 0.25)).toBeLessThan(0.5); expect(em(r.passo - 0.6)).toBeGreaterThan(1)
      const t = r.objs[1].partes[0].m.rotate([180, 0, 0]).translate([0, 0, r.fora[2] + 2]); expect(t.translate([0, 0, 0.01]).intersect(c).volume()).toBeLessThan(0.05); expect(t.translate([0.5, 0, 0.01]).intersect(c).volume()).toBeGreaterThan(1)
    }
    Motor.limpar()
  }, 60000)
  it.each(Array.from({ length: 14 }, (_, i) => i))('textura %i fecha em volta da caixa', (i) => {
    const lisa = faz(cx).objs[0].partes[0].m.volume(), r = faz(cx, texturas[i].h).objs[0].partes[0].m
    expect(r.volume()).toBeGreaterThan(lisa + 20); expect(r.genus()).toBe(0)
    if (!i) faz({ ...cx, formaC: 'Hexágono', cantoC: 0 }, texturas[0].h)
    Motor.limpar()
  }, 60000)
  it('mesa cheia: só o que cabe, tampas juntas ou à parte, e quantas vezes repetir', () => {
    const [c, t] = faz(cx).objs, conta = (m, id) => m.filter((i) => i.o.id === id).length, a = Motor.mesaCheia([[c, t]], 40, 256), b = Motor.mesaCheia([[c], [t]], 40, 256)
    expect(a.mesas.length).toBe(1); expect([conta(a.mesas[0], 'caixa'), conta(a.mesas[0], 'tampa')]).toEqual([a.n, a.n]); expect(a.vezes * a.n - (a.resto ? a.n - a.resto : 0)).toBe(40); expect(b.mesas.length).toBe(2); expect(b.n).toBeGreaterThan(a.n); expect([conta(b.mesas[0], 'caixa'), conta(b.mesas[0], 'tampa'), conta(b.mesas[1], 'tampa')]).toEqual([b.n, 0, b.n])
    for (const m of [...a.mesas, ...b.mesas]) for (const i of m) { const k = Motor.caixa(i.o); for (const [p, q] of [[i.x + k.min[0], i.x + k.max[0]], [i.y + k.min[1], i.y + k.max[1]]]) { expect(p).toBeGreaterThan(4.9); expect(q).toBeLessThan(251.1) } }
    expect(Motor.mesaCheia([[c, t]], 1, 256)).toMatchObject({ n: 1, vezes: 1, resto: 0 }); expect(Motor.mesaCheia([[c, t]], 3, 80).erro).toMatch(/outra mesa/); expect(Motor.mesaCheia([[c], [t]], 3, 80).n).toBe(1); expect(Motor.mesaCheia([[c]], 3, 40).erro).toMatch(/não cabe/); Motor.limpar()
  })
  it('dividir em embalagens: tudo cabe, prefere conta exata e recomenda uma', () => {
    const l = Motor.dividir(100, 48, 28); expect(l.map((x) => `${x.caixas}x${x.cada}`)).toEqual(['3x34', '4x25', '5x20', '10x10', '20x5']); expect(l.find((x) => x.bom).caixas).toBe(4)
    expect(Motor.dividir(10, 48, 28)[0]).toEqual({ caixas: 1, cada: 10, sobra: 0, bom: true })
    for (const t of [1, 2, 7, 30, 97, 101, 250, 1000]) for (const max of [1, 5, 37, 56]) { const d = Motor.dividir(t, max, 20); expect(d.filter((x) => x.bom).length).toBe(1); for (const x of d) expect([x.caixas * x.cada - x.sobra, x.cada <= max]).toEqual([t, true]) }
  })
  it('por peça: 10 chaveiros de 50 x 50 x 4,4 cabem empilhados', () => {
    expect(Motor.medidasCaixa({ ...cx, porPeca: true })).toEqual({ larg: 52, prof: 52, alt: 45 })
    expect(Motor.medidasCaixa({ ...cx, porPeca: true, formaC: 'Círculo' }).larg).toBeCloseTo(72.7, 1)
  })
  it('logo na tampa: baixo relevo ou outra cor, rente à mesa, legível com a tampa virada', () => {
    const v = { ...base, ...cx, letra: 16, fonte: 'Anton', corN: '#ffffff' }, faz = (o, img = null) => { const r = Motor.caixote(w, { ...v, ...o }, null, 'final', null, { fontes, img }); expect(r.erros).toEqual([]); expect(Motor.conferir(r.objs)).toEqual([]); return r.objs[1].partes }
    const lisa = faz({ texto: '' })[0].m, [baixo] = faz({ texto: 'LI', marca: 'baixo' }), cor = faz({ texto: 'LI', marca: 'cor' }); expect(faz({ texto: 'LI', marca: 'baixo' }).length).toBe(1); expect(baixo.m.volume()).toBeLessThan(lisa.volume() - 20)
    expect(cor.map((p) => p.nome)).toEqual(['Tampa', 'Nome']); expect(cor[0].m.volume() + cor[1].m.volume()).toBeCloseTo(lisa.volume(), 0); expect(cor[0].m.intersect(cor[1].m).volume()).toBeLessThan(0.01); expect(cor[1].m.boundingBox().min[2]).toBeCloseTo(0, 5); expect(cor[1].m.boundingBox().max[2]).toBeCloseTo(0.6, 5)
    // Fechada (virada em torno de X), o pé do L aponta para a direita e fica embaixo.
    const L = cor[1].m.rotate([180, 0, 0]).decompose().sort((a, b) => a.boundingBox().min[0] - b.boundingBox().min[0])[0], b = L.boundingBox(), topo = L.trimByPlane([0, 1, 0], b.max[1] - 2).boundingBox(); expect(b.max[0] - topo.max[0]).toBeGreaterThan(1.5); expect(Math.abs(topo.min[0] - b.min[0])).toBeLessThan(0.5)
    expect(Motor.caixote(w, { ...v, texto: 'Aurora One Impressões', marca: 'baixo' }, null, 'final', null, { fontes }).avisos).toContain('letra diminuiu para caber')
    for (const forma of ['Coração', 'Estrela', 'Pílula']) { const q = Motor.montar(w, fontes, 'chaveiro', { ...base, forma, larg: 60, alt: 40 }, 'Ana', null, 'final'), r = Motor.caixote(w, { ...v, formaC: 'Chaveiro', texto: 'Aurora', marca: 'cor' }, null, 'final', { fora: q.fora(), grosso: q.grosso }, { fontes }); expect(Motor.conferir(r.objs)).toEqual([]); expect(r.objs[1].partes.length).toBe(2); expect(r.objs[1].partes[0].m.decompose().length).toBeLessThan(12) }
    Motor.limpar()
  }, 60000)
  it('embalagem no formato do chaveiro: a pilha entra, a parede acompanha e a tampa fecha', () => {
    for (const forma of ['Pílula', 'Coração', 'Estrela', 'Contorno']) {
      const q = Motor.montar(w, fontes, 'chaveiro', { ...base, forma, larg: 60, alt: 40 }, 'Ana', null, 'final'), peca = { fora: q.fora(), grosso: q.grosso }, v = { ...cx, formaC: 'Chaveiro', parede: 1.2, empilha: false, itN: 5 }, r = faz(v, null, peca), c = r.objs[0].partes[0].m
      const item = q.objs[0].partes.reduce((a, p) => a.add(p.m), q.objs[0].partes[0].m); for (let i = 0; i < 5; i++) expect(item.translate([0, 0, 1.61 + i * q.grosso]).intersect(c).volume()).toBeLessThan(0.05)
      const t = r.objs[1].partes[0].m.rotate([180, 0, 0]).translate([0, 0, r.fora[2] + 2.01]); expect([forma, t.intersect(c).volume() < 0.05]).toEqual([forma, true])
    }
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
  it('separa por cor e por parte solta, sem sobrar nem faltar pedaço', () => {
    const n = 240, px = new Uint8ClampedArray(n * n * 4).fill(255), cor = (x, y, c) => px.set([...c, 255], (y * n + x) * 4)
    for (let y = 40; y < 200; y++) for (let x = 30; x < 170; x++) cor(x, y, x < 100 ? [220, 30, 30] : [20, 90, 200]) // vermelho colado no azul
    for (let y = 80; y < 120; y++) for (let x = 190; x < 225; x++) cor(x, y, [220, 30, 30]) // vermelho solto
    const r = contornoDaImagem(px, n, n); expect(r.partes).toHaveLength(3); expect(new Set(r.partes.map((p) => p.cor)).size).toBe(2)
    const a = (polis) => new w.CrossSection(polis, 'EvenOdd').area(); expect(r.partes.reduce((s, p) => s + a(p.polis), 0)).toBeCloseTo(a(r.polis), 1)
    const uma = contornoDaImagem(desenho(200, [255, 255, 255, 255], [0, 0, 0, 255]), 200, 200); expect(uma.partes.map((p) => p.cor)).toEqual([null, null]); expect(uma.partes[0].polis).toHaveLength(2)
    // Na peça: cada cor vira uma parte e um filamento; trocar a cor de uma parte vale só para ela.
    const v = { ...base, img: true, imgPos: 'cima', corP: '#2f6fd0', corN: '#f3f1ea', imgCores: [] }, q = final('chaveiro', v, 'Ana', null, { img: r }); expect(q.objs[0].partes).toHaveLength(4)
    expect([...Motor.filamentos(q.objs, v.corP).values()]).toEqual([1, 2, 3, 4])
    const t = final('chaveiro', { ...v, imgCores: ['#f3f1ea', '#f3f1ea', null] }, 'Ana', null, { img: r }); expect(t.objs[0].partes).toHaveLength(3); expect(t.objs[0].partes[1].cor).toBe('N')
    const c = final('chaveiro', v, 'Ana', null, { img: r, colar: true }); expect(c.objs.filter((o) => o.id === 'nome')).toHaveLength(3); Motor.limpar()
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

describe('MakerMolde: área de chaveiros (01/01/2027)', () => {
  const quadro = (n, f) => { const px = new Uint8ClampedArray(n * n * 4).fill(255); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = f(x / n, y / n); if (c) px.set([...c, 255], (y * n + x) * 4) } return contornoDaImagem(px, n, n) }
  // Bandeira: um L grosso, que não é igual ao seu espelho.
  const ele = quadro(200, (x, y) => (x > 0.2 && x < 0.4 && y > 0.1 && y < 0.9) || (x >= 0.4 && x < 0.8 && y > 0.7 && y < 0.9) ? [200, 30, 40] : null)
  const duas = quadro(200, (x, y) => (Math.hypot(x - 0.3, y - 0.5) < 0.18 ? [200, 30, 40] : Math.hypot(x - 0.72, y - 0.5) < 0.18 ? [20, 90, 200] : null))
  const chav = { ...base, esp: 2, relevo: 0.6, caminho: 'montar', logoForma: 'borda', logoTam: 45, extras: [], verso: 'texto', versoTexto: 'L', versoFonte: 'Anton', versoLetra: 10, versoAlt: 30, corP: '#23272b', corN: '#f3f1ea', imgCores: [] }
  const verso = (r) => r.objs[0].partes.find((p) => p.nome === 'Verso')
  it('verso rente: 0,4 mm, espelhado, encaixado na base e longe do chanfro', () => {
    for (const forma of ['Pílula', 'Retângulo', 'Coração', 'Círculo', 'Losango', 'Estrela', 'Contorno']) for (const versoTexto of ['L', 'One Voice\n10 anos']) {
      const r = final('chaveiro', { ...chav, forma, larg: 60, alt: 40, versoTexto }, 'Ana'), liso = final('chaveiro', { ...chav, forma, larg: 60, alt: 40, verso: 'nada' }, 'Ana'), [p] = r.objs[0].partes, q = verso(r), b = q.m.boundingBox()
      expect([forma, b.min[2], +b.max[2].toFixed(3), q.cor]).toEqual([forma, 0, 0.4, 'N'])
      expect(q.m.intersect(p.m).volume()).toBeLessThan(0.001); expect(p.m.volume() + q.m.volume()).toBeCloseTo(liso.objs[0].partes[0].m.volume(), 1)
      expect(p.m.decompose().length).toBe(1); expect(q.m.subtract(liso.objs[0].partes[0].m).volume()).toBeLessThan(0.001) // não passa do chanfro nem cai no furo
      if (versoTexto === 'L') { const t = q.m.trimByPlane([0, 1, 0], b.max[1] - 2).boundingBox(); expect([forma, t.min[0] - b.min[0] > 1, b.max[0] - t.max[0] < 0.3]).toEqual([forma, true, true]) } // de cima, o pé do L aponta para a esquerda
    }
    Motor.limpar()
  }, 60000)
  it('verso no .3mf vai no filamento do nome; sem troca automática ele some e avisa', () => {
    const r = final('chaveiro', chav, 'Ana'), d = Motor.distribuir(r.objs, 256).mesas[0], slots = Motor.filamentos(r.objs, chav.corP)
    const c = strFromU8(unzipSync(Motor.arquivo3mf(zipSync, strToU8, d, { titulo: 't', cfg: { ...cfg, extra: Motor.CFG_CHAVEIRO }, troca: 'ams', planoNome: r.planoNome, slots }))['Metadata/model_settings.config'])
    expect(c).toMatch(/value="Verso"\/><metadata key="extruder" value="2"/); expect(c).toContain('key="outer_wall_line_width" value="0.3"'); expect(c).toContain('key="wall_generator" value="arachne"')
    for (const troca of ['uma', 'pausa', 'colar']) { const q = final('chaveiro', chav, 'Ana', null, { troca, colar: troca === 'colar' }); expect(verso(q)).toBeUndefined(); expect(q.avisos[0]).toContain('verso não sai') }
    expect(final('chaveiro', { ...chav, verso: 'nada' }, 'Ana', null, { troca: 'uma' }).avisos).toEqual([]); Motor.limpar()
  })
  it('avisa traço abaixo de 1 mm, verso vazio e verso que diminuiu', () => {
    const av = (x) => final('chaveiro', { ...chav, ...x }, 'Ana').avisos.join()
    expect(av({})).toBe(''); expect(av({ versoFonte: 'Pacifico', versoLetra: 5, versoTexto: 'Ana' })).toContain('abaixo de 1 mm'); expect(av({ versoTexto: ' ' })).toContain('Escreva o texto'); expect(av({ versoTexto: 'L', versoLetra: 28 })).toContain('diminuiu'); expect(av({ verso: 'logo' })).toContain('Envie a logo'); Motor.limpar()
  })
  it('só a logo: vira o chaveiro, com borda ou recortada, com a logo também no verso', () => {
    for (const img of [ele, duas]) for (const logoForma of ['borda', 'recorte']) for (const v of ['nada', 'logo']) {
      const r = final('chaveiro', { ...chav, caminho: 'logo', logoForma, verso: v, linhas: [{ texto: 'x', fonte: 'Anton', letra: 9 }] }, 'Marina', null, { img, imgVerso: img }), ps = r.objs[0].partes, c = ps[0].m.boundingBox(), onde = [logoForma, v]
      expect([...onde, ps[0].m.decompose().length, ps[0].m.genus()]).toEqual([...onde, 1, 1]); expect([...onde, ps.filter((p) => p.nome === 'Logo').length]).toEqual([...onde, logoForma === 'recorte' ? 0 : new Set(img.partes.map((p) => p.cor)).size])
      expect(ps.some((p) => p.nome === 'Nome')).toBe(false); expect(!!verso(r)).toBe(v === 'logo'); expect(r.avisos.join()).not.toContain('Sem texto')
      expect(c.max[0] - c.min[0]).toBeGreaterThan(30); expect(c.max[0] - c.min[0]).toBeLessThan(62)
    }
    expect(Motor.montar(w, fontes, 'chaveiro', { ...chav, caminho: 'logo' }, 'Ana', null).erros[0]).toContain('Envie a sua logo'); Motor.limpar()
  }, 60000)
  it('mais de uma imagem: cada uma no lado pedido, sem encostar, e com a cor escolhida', () => {
    const mais = (pos) => [{ img: duas, alt: 10, pos, cor: '#2f8f4e' }], meio = (p) => { const b = p.m.boundingBox(); return [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2] }
    for (const [pos, k, s] of [['cima', 1, 1], ['embaixo', 1, -1], ['esquerda', 0, -1], ['direita', 0, 1]]) for (const forma of ['Contorno', 'Retângulo']) {
      const r = final('chaveiro', { ...chav, forma, larg: 76, alt: 50, img: true, imgAlt: 12 }, 'Ana', null, { img: ele, mais: mais(pos) }), ps = r.objs[0].partes, x = ps.find((p) => p.hex === '#2f8f4e'), n = ps.find((p) => p.cor === 'N' && p.nome !== 'Verso')
      expect([pos, (meio(x)[k] - meio(n)[k]) * s > 4]).toEqual([pos, true]); expect(ps[0].m.decompose().length).toBe(1)
      for (const o of ps.slice(1)) if (o !== x && o.nome !== 'Verso') expect(o.m.intersect(x.m).volume()).toBe(0)
    }
    const so = final('chaveiro', { ...chav, verso: 'nada' }, '', null, { mais: [...mais('cima'), { img: ele, alt: 10, pos: 'direita', cor: '' }] }); expect(so.objs[0].partes).toHaveLength(3); Motor.limpar()
  }, 60000)
})

describe('MakerMolde: peso estimado', () => {
  it('cubo cheio pesa o volume, e com menos preenchimento pesa menos', () => {
    const c = w.Manifold.cube([20, 20, 20], true), cheio = Motor.gramas(c, { ...cfg, ench: 100 }), leve = Motor.gramas(c, cfg)
    expect(cheio).toBeCloseTo(9.92, 1); expect(leve).toBeGreaterThan(9.92 * 0.15); expect(leve).toBeLessThan(cheio * 0.7); c.delete()
  })
  it('o peso da placa fica perto do que o fatiador mostrou', () => {
    const r = final('placa', { ...placa, tex: '' }, 'Oi'), g = r.objs[0].partes.reduce((s, x) => s + Motor.gramas(x.m, cfg), 0), vol = r.objs[0].partes.reduce((s, x) => s + x.m.volume(), 0) * 1.24 / 1000
    expect(g).toBeGreaterThan(vol * 0.3); expect(g).toBeLessThanOrEqual(vol); Motor.limpar()
  })
})
