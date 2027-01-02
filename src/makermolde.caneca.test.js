// @vitest-environment node
// Caneca completa no MakerMolde. A caneca daqui é de mentira (caixas simples), montada no formato do projeto do fatiador:
// o modelo de verdade é comprado e não pode entrar no repositório.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import * as Caneca from '../public/ferramentas/makermolde/caneca.js'
import * as Logos from '../public/ferramentas/makermolde/logos.js'
import * as Motor from '../public/ferramentas/makermolde/motor.js'
import { solido } from '../public/ferramentas/makermolde/peca.js'
import carregar from '../public/ferramentas/personalizador/lib/manifold.js'
import { strFromU8, strToU8, unzipSync, zipSync } from '../public/ferramentas/personalizador/lib/fflate.js'

let w
beforeAll(async () => { w = await carregar({ wasmBinary: readFileSync(resolve(process.cwd(), 'public/ferramentas/personalizador/lib/manifold.wasm')) }); w.setup(); Motor.vigiar(w) })
const leitor = { unzipSync, texto: strFromU8 }, md = (k, v) => `<metadata key="${k}" value="${v}"/>`
const malha = (id, [x, y, z]) => `<object id="${id}" p:UUID="u" type="model"><mesh><vertices>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<vertex x="${i & 1 ? x : -x}" y="${i & 2 ? y : -x}" z="${i & 4 ? z : -z}"/>`).join('')}</vertices><triangles>${[[0, 2, 1], [1, 2, 3], [4, 5, 6], [5, 7, 6], [0, 1, 4], [1, 5, 4], [2, 6, 3], [3, 6, 7], [0, 4, 2], [2, 4, 6], [1, 3, 5], [3, 7, 5]].map(([a, b, c]) => `<triangle v1="${a}" v2="${b}" v3="${c}"/>`).join('')}</triangles></mesh></object>`
const modelo = (r) => `<?xml version="1.0"?><model xmlns:p="x"><metadata name="Application">BambuStudio-2.0.0.7</metadata><resources>${r}`
/** nomes: um conjunto de 3 mesas por nome. A boca do corpo tem `boca` mm. */
function projeto({ nomes = [''], boca = 94.4, extra = '', corpo = 'Corpo' } = {}) {
  const n = nomes.length * 3, col = Math.ceil(Math.sqrt(n)), objs = [], itens = [], conf = [], placas = []
  nomes.forEach((nome, k) => [['Base', 8, 58, 3], [corpo, 6, 43, k ? 4 : 1], ['Aro reto', 2, 11, 2]].forEach(([t, peca, z, ext], j) => {
    const i = k * 3 + j, id = 200 + i; objs.push(`<object id="${id}" p:UUID="u${id}" type="model"><components><component p:path="/3D/Objects/${t[0]}.model" objectid="${peca}" p:UUID="c" transform="1 0 0 0 1 0 0 0 1 0 0 0"/></components></object>`)
    itens.push(`<item objectid="${id}" p:UUID="i" transform="1 0 0 0 1 0 0 0 1 ${130 + (i % col) * 312} ${130 - Math.floor(i / col) * 312} ${z}" printable="1"/>`)
    conf.push(`<object id="${id}">\n    ${md('name', t)}\n    ${md('extruder', ext)}\n    ${md('wall_loops', 2)}\n    <part id="${peca}" subtype="normal_part">${md('name', t)}${md('extruder', ext)}</part>${j === 1 ? extra : ''}</object>`)
    placas.push(`<plate>${md('plater_id', i + 1)}${md('plater_name', nome ? `${nome} - ${t}` : t)}<model_instance>${md('object_id', id)}</model_instance></plate>`) }))
  const a = { '[Content_Types].xml': '<Types/>', '3D/3dmodel.model': `${modelo(objs.join(''))}</resources><build>${itens.join('')}</build></model>`, '3D/Objects/B.model': modelo(malha(8, [48, 80, 58])) + '</resources></model>', [`3D/Objects/${corpo[0]}.model`]: modelo(malha(6, [boca / 2, 80, 43])) + '</resources></model>', '3D/Objects/A.model': modelo(malha(2, [47, 47, 11])) + '</resources></model>',
    'Metadata/model_settings.config': `<config>${conf.join('')}${placas.join('')}</config>`, 'Metadata/project_settings.config': JSON.stringify({ filament_colour: ['#E10600', '#F2A900', '#212721', '#EFF0F1'], printable_area: ['0x0', '260x0', '260x260', '0x260'], nozzle_temperature: ['220'] }), 'Metadata/plate_1.png': 'x' }
  return zipSync(Object.fromEntries(Object.entries(a).map(([k, v]) => [k, strToU8(v)])))
}
const aro = () => ({ nome: 'Aro LOBÃO', partes: [{ nome: 'Peça', cor: 'P', m: w.Manifold.cylinder(22, 47, 47, 64).subtract(w.Manifold.cylinder(22, 41, 41, 64)) }, { nome: 'Nome', cor: 'N', hex: '#ffffff', m: w.Manifold.cube([20, 2, 8]).translate([-10, -49, 7]) }] })
const cfgAro = { camada: 0.18, paredes: 3, topo: 5, ench: 10, ferro: true }
const gera = (lida, op) => { const r = Caneca.arquivoCaneca(zipSync, strToU8, lida, { modelo: 0, cores: lida.modelos[0].cores, aro: aro(), cfgAro, titulo: 't', ...op }); return r.erro ? r : { ...r, z: Object.fromEntries(Object.entries(unzipSync(r.dados)).map(([k, v]) => [k, strFromU8(v)])) } }
const bloco = (z, nome) => [...z['Metadata/model_settings.config'].matchAll(/<object id="\d+">[\s\S]*?<\/object>/g)].map((m) => m[0]).find((b) => b.includes(md('name', nome)))

describe('MakerMolde: caneca completa', () => {
  it('lê os modelos do time, as cores de cada peça e a medida da boca', () => {
    const l = Caneca.lerCaneca(projeto({ nomes: ['Padrao', 'Branca'] }), leitor); expect(l.erro).toBeUndefined(); expect(l.modelos.map((m) => m.nome)).toEqual(['Padrão', 'Branca']); expect(l.mesa).toBe(260)
    expect(l.modelos[0].cores).toEqual({ corpo: '#e10600', base: '#212721', aro: '#f2a900', nome: '#e10600' }); expect(l.modelos[1].cores.corpo).toBe('#eff0f1')
    const c = l.modelos[1].malhas.corpo; expect(c.larg).toBeCloseTo(94.4, 1); const p = c.partes[0].pos; expect([Math.min(p[0], p[3]), p[1], p[2]].map((x) => +x.toFixed(1))).toEqual([-47.2, -47.2, 0])
  })
  it('peça girada na mesa: acha a alça, desfaz o giro na prévia e mede a boca certa', () => {
    const cano = w.Manifold.cylinder(80, 47.2, 47.2, 128).add(w.Manifold.cube([24, 40, 80]).translate([-12, 42, 0])), de = (g) => { const m = cano.rotate([0, 0, g]).getMesh(), v = m.vertProperties, t = m.triVerts
      const x = `<vertices>${Array.from({ length: m.numVert }, (_, i) => `<vertex x="${v[i * 3]}" y="${v[i * 3 + 1]}" z="${v[i * 3 + 2]}"/>`).join('')}</vertices><triangles>${Array.from({ length: t.length / 3 }, (_, i) => `<triangle v1="${t[i * 3]}" v2="${t[i * 3 + 1]}" v3="${t[i * 3 + 2]}"/>`).join('')}</triangles>`
      const z = unzipSync(projeto()); for (const [n, id] of [['3D/Objects/C.model', 6], ['3D/Objects/B.model', 8]]) z[n] = strToU8(`${modelo(`<object id="${id}" type="model"><mesh>${x}</mesh></object>`)}</resources></model>`); return Caneca.lerCaneca(zipSync(z), leitor).modelos[0].malhas }
    for (const g of [0, 45, 90, 200]) { const { corpo, base } = de(g); expect(corpo.larg).toBeCloseTo(94.4, 0); expect(Math.abs(corpo.larg - 94.4)).toBeLessThan(0.15); expect(corpo.fim).toBeCloseTo(82, 0); expect(Caneca.acertoBase({ corpo, base })).toBeCloseTo(2, 3) }
  })
  it('o aro vai para o tamanho do corpo', () => {
    const cs = [[94.5, ''], [93.4, '']]; expect([94.39, 94.4, 93.4, 93.45, 95.2].map((d) => Caneca.foraDoCorpo(d, cs))).toEqual([94.5, 94.5, 93.4, 93.4, 95.3])
    expect(Caneca.lerCaneca(projeto({ corpo: 'Meio' }), leitor).erro).toBeUndefined()
  })
  it('gera base, corpo e aro, um por mesa, com o perfil do arquivo e o padrão forte', () => {
    const l = Caneca.lerCaneca(projeto({ nomes: ['Padrao', 'Branca', 'Remo'] }), leitor), { z, slots } = gera(l, { modelo: 1, cores: { ...l.modelos[1].cores, nome: '#ffffff' } })
    const conf = z['Metadata/model_settings.config'], raiz = z['3D/3dmodel.model']; expect([...conf.matchAll(/<plate>/g)]).toHaveLength(3); expect([...conf.matchAll(/plater_name" value="([^"]*)"/g)].map((m) => m[1])).toEqual(['Base', 'Corpo', 'Aro'])
    for (const n of ['Base', 'Corpo']) { const b = bloco(z, n); for (const [k, v] of Object.entries({ ...Caneca.PADRAO, wall_loops: 3 })) expect(b).toContain(md(k, v)); expect(b.match(/wall_loops/g)).toHaveLength(1) }
    expect(bloco(z, 'Corpo').match(/key="extruder" value="4"/g)).toHaveLength(2)
    // cada peça no meio da sua mesa, nas posições em que o fatiador desenha 3 mesas
    expect([...raiz.matchAll(/<item [^>]*transform="1 0 0 0 1 0 0 0 1 ([^"]*)"/g)].map((m) => m[1])).toEqual(['130 130 58', '442 130 43', '130 -182 0'])
    const ids = [...raiz.matchAll(/<object id="(\d+)"/g)].map((m) => m[1]); expect(ids).toHaveLength(3); for (const i of ids) expect(conf).toContain(`key="object_id" value="${i}"`)
    // todo arquivo citado existe, o aro antigo e as fotos ficam de fora, e o resto do perfil não muda
    for (const m of [...raiz.matchAll(/p:path="\/([^"]*)"/g), ...z['3D/_rels/3dmodel.model.rels'].matchAll(/Target="\/([^"]*)"/g)]) expect(z[m[1]]).toBeTruthy()
    expect(Object.keys(z).some((n) => /A\.model|\.png/.test(n))).toBe(false); const p = JSON.parse(z['Metadata/project_settings.config']); expect(p.nozzle_temperature).toEqual(['220'])
    expect(slots.get('#ffffff')).toBe(1); expect(p.filament_colour).toEqual(['#FFFFFF', '#F2A900', '#212721', '#EFF0F1']); expect(bloco(z, 'Aro LOBÃO')).toContain(`<part id="211" subtype="normal_part">${md('name', 'Nome')}${md('extruder', 1)}`)
  })
  it('2 paredes só no corpo quando pedir; cor repetida usa o mesmo lugar; mais de 4 cores não sai', () => {
    const l = Caneca.lerCaneca(projeto(), leitor), r = gera(l, { paredes: 2, cores: { corpo: '#212721', base: '#212721', aro: '#212721', nome: '#ffffff' } }); expect(bloco(r.z, 'Corpo')).toContain(md('wall_loops', 2)); expect(bloco(r.z, 'Base')).toContain(md('wall_loops', 3)); expect(r.slots.size).toBe(2)
    expect(Caneca.lugares(['#1', '#2'], ['#1', '#3', '#4']).erro).toMatch(/3 cores/)
  })
  it('fundo da base: tira o desenho gravado, põe a marca, e separa em 3 cores sem camada cheia na divisa', () => {
    const cil = (h, r, z = 0) => w.Manifold.cylinder(h, r, r, 96).translate([0, 0, z]), m = cil(116, 48).add(w.Manifold.cube([24, 40, 80]).translate([-12, 42, 20])).subtract(cil(90, 38, 28.4)).subtract(cil(2, 20, 27)).getMesh(), H = 116
    const base = { partes: [{ pos: new Float32Array(m.vertProperties), ix: new Uint32Array(m.triVerts) }], larg: 96, H, fim: 82 }, c = Caneca.chao(base.partes[0], H, 96); expect([c.z, c.fundo, c.raio].map((x) => +x.toFixed(1))).toEqual([28.4, 27, 20])
    const fonte = JSON.parse(readFileSync(resolve(process.cwd(), 'public/ferramentas/makermolde/fontes/Montserrat.json'), 'utf8')), vol = (x) => { const s = solido(w, x); expect(s.crua).toBe(false); const v = s.m.volume(); s.m.delete(); return v }
    const v0 = vol(base.partes[0]), liso = Caneca.fazBase(w, base, { fundo: 'liso' }), marca = Caneca.fazBase(w, base, { fundo: 'marca', marca: 'Vovô do 3D', fonte }), veio = Caneca.fazBase(w, base, { fundo: 'arquivo' })
    expect(vol(liso.inteira()) - v0).toBeCloseTo(Math.PI * 400 * 1.4, -2); expect(Caneca.chao(liso.inteira(), H, 96).fundo).toBeNull(); const g = Caneca.chao(marca.inteira(), H, 96); expect(g.z - g.fundo).toBeCloseTo(0.72, 1); expect(vol(marca.inteira())).toBeLessThan(vol(liso.inteira()) - 100)
    expect(veio.inteira()).toBe(base.partes[0]); expect(liso.zonas.reduce((s, z) => s + vol(z), 0)).toBeCloseTo(vol(liso.inteira()), -1)
    for (const z of Caneca.divisas(H)) expect(Math.abs((z - 0.2) / 0.24 - Math.round((z - 0.2) / 0.24))).toBeLessThan(1e-6)
    const l = Caneca.lerCaneca(projeto(), leitor), k = l.modelos[0].cores, sai = (cores) => { const r = gera(l, { base: marca, cores: { ...k, ...cores } }); return bloco(r.z, 'Base') }
    expect(sai({}).match(/<part /g)).toHaveLength(1); const b = sai({ faixa: '#ffffff', baixo: k.base }); expect([...b.matchAll(/name" value="([^"]*)"\/><metadata key="extruder" value="(\d)"/g)].map((x) => x.slice(1).join(' '))).toEqual(['Parte de baixo 3', 'Faixa texturizada 4', 'Pano e alça 3']); expect(b).toContain(md('interface_shells', 0))
  })
  it('encaixe da logo: lê as logos sem repetir, desfaz o giro da mesa, abre o rebaixo na frente e guarda o corpo inteiro no arquivo', () => {
    // logos de mentira: uma chapa de 30 x 20 mm em pé, uma cópia dela, e outra girada 90 graus na mesa
    const z = unzipSync(projeto({ nomes: ['A'] })), chapa = `<object id="8" type="model"><mesh><vertices>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<vertex x="${i & 1 ? 15 : -15}" y="${i & 2 ? 10 : -10}" z="${i & 4 ? 1.2 : 0}"/>`).join('')}</vertices><triangles>${malha(8, [1, 1, 1]).split('<triangles>')[1].split('</triangles>')[0]}</triangles></mesh></object>`
    const objs = [['emblema-padrao.stl', '1 0 0 0 1 0'], ['emblema-padrao-clone 2', '1 0 0 0 1 0'], ['emblema-adidas-folha', '0 1 0 -1 0 0']]
    z['3D/3dmodel.model'] = strToU8(`${modelo(objs.map((_, i) => `<object id="${20 + i}" type="model"><components><component p:path="/3D/Objects/B.model" objectid="8" transform="1 0 0 0 1 0 0 0 1 0 0 0"/></components></object>`).join(''))}</resources><build>${objs.map(([, r], i) => `<item objectid="${20 + i}" transform="${r} 0 0 1 ${50 + i * 60} 90 0"/>`).join('')}</build></model>`)
    z['3D/Objects/B.model'] = strToU8(`${modelo(chapa)}</resources></model>`); z['Metadata/model_settings.config'] = strToU8(`<config>${objs.map(([n], i) => `<object id="${20 + i}">${md('name', n)}<part id="8" subtype="normal_part">${md('extruder', 4)}</part></object>`).join('')}<plate>${objs.map((_, i) => md('object_id', 20 + i)).join('')}</plate></config>`)
    const comRegua = Logos.lerLogos(zipSync({ ...z, 'Metadata/custom_gcode_per_layer.xml': strToU8('<custom_gcodes_per_layer><plate><plate_info id="1"/><layer top_z="0.5" type="2" extruder="1" gcode="tool_change"/></plate></custom_gcodes_per_layer>') }), leitor); expect(comRegua.logos[0].partes[0].cor).toBe('#e10600') // cor trocada por altura na régua
    const { logos } = Logos.lerLogos(zipSync(z), leitor); expect(logos.map((l) => [l.nome, Math.round(l.larg), Math.round(l.alt)])).toEqual([['padrao', 30, 20], ['adidas folha', 30, 20]]); expect(logos[0].partes[0].cor).toBe('#eff0f1'); expect(Logos.sugereLogos(logos, 'Branca')).toEqual({ F: 'adidas folha', D: 'padrao', E: 'padrao' })
    const todas = ['crf branco vermelho', 'adidas folha preto branco', 'padrao', 'adidas branco vermelho', 'adidas preto branco', 'remo borda dourada'].map((nome) => ({ nome })), ms = ['Padrão', 'Branca', 'Remo'], sug = (m) => { const { F, D, E } = Logos.sugereLogos(todas, m, ms); expect(D).toBe(E); return [F, D] }
    expect(ms.map(sug)).toEqual([['adidas preto branco', 'padrao'], ['adidas branco vermelho', 'crf branco vermelho'], ['adidas folha preto branco', 'remo borda dourada']]); expect(Logos.sugereLogos([{ nome: 'vasco' }], 'Modelo 1')).toEqual({ F: '', D: 'vasco', E: 'vasco' })
    const m = w.Manifold.cylinder(80, 47.2, 45.2, 128).subtract(w.Manifold.cylinder(80, 42, 42, 64)).refineToLength(4), malhaCorpo = Caneca.copia(m), corpo = { partes: [malhaCorpo], larg: 94.4, H: 80, fim: 47.2 }, antes = m.volume()
    const r = Logos.encaixa(w, corpo, [{ logo: logos[0], lugar: 'F' }], { fundo: 0.5, folga: 0.2 }); expect(r.avisos).toEqual([]); const novo = solido(w, r.corpo[0]); expect(novo.crua).toBe(false)
    expect((antes - novo.m.volume()) / (30.4 * 20.4 * 0.5)).toBeGreaterThan(0.9); expect((antes - novo.m.volume()) / (30.4 * 20.4 * 0.5)).toBeLessThan(1.1)
    const faixa = novo.m.slice(34).toPolygons().flat().filter(([x, y]) => Math.abs(x) < 10 && y < -43).map(([x, y]) => Math.hypot(x, y)); expect(Math.min(...faixa)).toBeCloseTo(47.2 - (34 / 80) * 2 - 0.5, 0) // rebaixo na frente (y negativo)
    expect(Logos.encaixa(w, corpo, [{ logo: logos[0], lugar: 'F', sobe: 30 }]).avisos[0]).toMatch(/passa da borda/); expect(Logos.encaixa(w, corpo, [{ logo: logos[0], lugar: 'D' }], { leve: true }).corpo).toBeNull()
    const g = gera(Caneca.lerCaneca(projeto(), leitor), { corpo: r.corpo }), b = bloco(g.z, 'Corpo'); expect(b).toContain('Corpo com encaixe da logo'); expect(b.match(/<part /g)).toHaveLength(1); expect(g.z['3D/Objects/corpo-makermolde.model']).toContain('<triangle '); expect(g.z['3D/Objects/C.model']).toBeUndefined(); expect(g.z['3D/_rels/3dmodel.model.rels']).toContain('corpo-makermolde.model')
    novo.m.delete()
  })
  it('avisa da caixa modificadora na alça e recusa arquivo que não é a caneca', () => {
    expect(Caneca.lerCaneca(projeto({ extra: '<part id="9" subtype="modifier_part"></part>' }), leitor).avisos[0]).toMatch(/corta a alça/)
    expect(Caneca.lerCaneca(projeto({ corpo: 'Logo' }), leitor).erro).toMatch(/caneca-<time>/); expect(Caneca.lerCaneca(strToU8('oi'), leitor).erro).toBeTruthy(); expect(Caneca.lerCaneca(zipSync({ a: strToU8('b') }), leitor).erro).toBeTruthy()
  })
})
