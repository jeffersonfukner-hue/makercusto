// @vitest-environment node
// Caneca completa no MakerMolde. A caneca daqui é de mentira (caixas simples), montada no formato do projeto do fatiador:
// o modelo de verdade é comprado e não pode entrar no repositório.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import * as Caneca from '../public/ferramentas/makermolde/caneca.js'
import * as Motor from '../public/ferramentas/makermolde/motor.js'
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
  it('2 paredes quando pedir; cor repetida usa o mesmo lugar; mais de 4 cores não sai', () => {
    const l = Caneca.lerCaneca(projeto(), leitor), r = gera(l, { paredes: 2, cores: { corpo: '#212721', base: '#212721', aro: '#212721', nome: '#ffffff' } }); expect(bloco(r.z, 'Corpo')).toContain(md('wall_loops', 2)); expect(r.slots.size).toBe(2)
    expect(Caneca.lugares(['#1', '#2'], ['#1', '#3', '#4']).erro).toMatch(/3 cores/)
  })
  it('avisa da caixa modificadora na alça e recusa arquivo que não é a caneca', () => {
    expect(Caneca.lerCaneca(projeto({ extra: '<part id="9" subtype="modifier_part"></part>' }), leitor).avisos[0]).toMatch(/corta a alça/)
    expect(Caneca.lerCaneca(projeto({ corpo: 'Logo' }), leitor).erro).toMatch(/caneca-<time>/); expect(Caneca.lerCaneca(strToU8('oi'), leitor).erro).toBeTruthy(); expect(Caneca.lerCaneca(zipSync({ a: strToU8('b') }), leitor).erro).toBeTruthy()
  })
})
