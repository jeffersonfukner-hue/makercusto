import { describe, expect, it } from 'vitest'
import { colorName, nameFromFile, namesFromFile, parseDuration, parseGcode, resumoPlaca } from './gcode'

// Gcode mínimo com 2 cores: T0 preto (peça), troca para T1 vermelho com purga em macro e torre.
const sample = [
  '; filament_density: 1.24,1.24', '; filament_diameter: 1.75,1.75',
  '; paint_info = [{"material_type":"PLA","paint_color":[0,0,0],"paint_index":0},{"material_type":"PLA","paint_color":[255,0,0],"paint_index":1}]',
  'M83', 'T0', ';TYPE:Outer wall', 'G1 X1 Y1 E100', 'G1 E-2', 'G1 E2',
  ';TYPE:Prime tower', 'G1 X2 Y2 E10',
  '; FLUSH_START', 'T1', ';;; G1 E50', ';;; G1 E-5', '; FLUSH_END',
  ';TYPE:Inner wall', 'G1 X3 Y3 E50',
  '; used_filament = 0.3', '; print_time = 1h 2m 3s',
].join('\n')

describe('gcode', () => {
  it('lê tempo, cores, peça e torre por cor, e a purga pela diferença do total', () => {
    const r = parseGcode(sample, 'escudo_plate_04__PLA_0.2_25m47s.gcode')!
    expect(r.hours).toBeCloseTo(1 + 2 / 60 + 3 / 3600, 5)
    expect(r.tools.map((t) => t.name)).toEqual(['Preto', 'Vermelho'])
    const k = (Math.PI * 0.875 ** 2) / 1000 * 1.24 // g por mm de filamento
    expect(r.tools[0].modelG).toBeCloseTo(100 * k, 1)
    expect(r.tools[0].towerG).toBeCloseTo(10 * k, 1)
    expect(r.tools[1].modelG).toBeCloseTo(50 * k, 1)
    expect(r.totalG).toBeCloseTo(300 * k, 1)
    expect(r.tools[0].purgeG + r.tools[1].purgeG).toBeCloseTo(140 * k, 1) // 300 - 160 de extrusão normal
    expect(r.tools[0].purgeG).toBe(0) // a purga vai toda para a cor que entrou
    expect(r.purgeIsEstimate).toBe(true)
    expect(r.name).toBe('Escudo')
  })
  it('arquivo sem extrusão não é gcode fatiado', () => {
    expect(parseGcode('; nada\nG28\n')).toBeNull()
  })
  it('detalhes: duração, nome do arquivo, nome da cor', () => {
    expect(parseDuration('4h 24m 22s')).toBeCloseTo(4.4061, 3)
    expect(parseDuration('25m 47s')).toBeCloseTo(0.4297, 3)
    expect(nameFromFile('45d42da0-1127-1553-base_plate01_PLA_0.2_4h24m22s.gcode')).toBe('Base')
    expect(namesFromFile('1127-1613-Caneca Flamengo - Base(01) PLA 0.2 4H24m22s.gcode')).toEqual({ product: 'Caneca Flamengo', part: 'Base' })
    expect(namesFromFile('1127-1614-Caneca Flamengo - Aro(03) PLA 0.2 46M47s.gcode').part).toBe('Aro')
    expect(colorName('#FF0000')).toBe('Vermelho')
    expect(colorName('#FEFEFE')).toBe('Branco')
  })
})

// Placa com 3 objetos: 2 escudos iguais e 1 base, em 2 cores, com torre. Formato Orca/Prusa ("; printing object").
const placa = (inicio: (n: string, i: number) => string, fim: string) => [
  '; filament_density: 1.24,1.24', '; filament_diameter: 1.75,1.75', '; filament_colour = #000000;#FFFFFF', 'M83',
  'T0', inicio('Escudo.stl id:0 copy 0', 0), ';TYPE:Outer wall', 'G1 X1 E30', fim,
  inicio('Escudo.stl id:0 copy 1', 1), 'G1 X2 E30', fim,
  inicio('Base.stl id:1 copy 0', 2), 'G1 X3 E40', fim,
  ';TYPE:Prime tower', 'G1 X4 E20',
  'T1', ';TYPE:Outer wall', inicio('Base.stl id:1 copy 0', 2), 'G1 X5 E50', fim,
  '; print_time = 2h 0m 0s',
].join('\n')

describe('placa com vários objetos', () => {
  const k = (Math.PI * 0.875 ** 2) / 1000 * 1.24
  it('separa 2 escudos iguais e 1 base, cada cor no objeto certo', async () => {
    const { dividirPlaca } = await import('./gcode')
    const r = parseGcode(placa((n) => `; printing object ${n}`, '; stop printing object'), 'placa.gcode')!
    expect(r.objects.length).toBe(3)
    const g = dividirPlaca(r)
    expect(g.map((x) => [x.nome, x.qtd])).toEqual([['Escudo', 2], ['Base', 1]])
    const [esc, base] = g.map((x) => x.resultado)
    expect(esc.pieces).toBe(2)
    expect(esc.tools.map((t) => t.name)).toEqual(['Preto'])
    expect(esc.tools[0].modelG).toBeCloseTo(60 * k, 2)
    expect(base.tools.find((t) => t.name === 'Branco')!.modelG).toBeCloseTo(50 * k, 2)
    // Tempo pelo movimento: cada objeto anda 1 mm por trecho na mesma velocidade; escudos 2 trechos, base 2 trechos.
    // Pelo peso seria 60 contra 90; pelo movimento fica meio a meio (1 h cada).
    expect(esc.hours).toBeCloseTo(1, 5)
    expect(base.hours).toBeCloseTo(1, 5)
    expect(esc.tools[0].towerG + base.tools.find((t) => t.name === 'Preto')!.towerG).toBeCloseTo(20 * k, 2)
  })
  it('lê o formato do Klipper (EXCLUDE_OBJECT) e do Marlin (M486)', async () => {
    const { dividirPlaca } = await import('./gcode')
    const kl = parseGcode(placa((n) => `EXCLUDE_OBJECT_START NAME=${n.replace(/ id:(\d) copy (\d)/, '_id_$1_copy_$2')}`, 'EXCLUDE_OBJECT_END'))!
    expect(dividirPlaca(kl).map((x) => [x.nome, x.qtd])).toEqual([['Escudo', 2], ['Base', 1]])
    const nomes = ['Escudo', 'Escudo', 'Base']
    const ma = parseGcode('M486 S0 A"Escudo"\nM486 S1 A"Escudo (2)"\nM486 S2 A"Base"\n' + placa((_n, i) => `M486 S${i}`, 'M486 S-1'))!
    expect(dividirPlaca(ma).map((x) => [x.nome, x.qtd])).toEqual([['Escudo', 2], ['Base', 1]])
    expect(nomes.length).toBe(3)
  })
  it('sem nome (Bambu): agrupa pelo peso por cor', async () => {
    const { dividirPlaca } = await import('./gcode')
    const bb = parseGcode(placa((_n, i) => `; start printing object, unique label id: ${10 + i}`, '; stop printing object, unique label id: 0'))!
    expect(dividirPlaca(bb).map((x) => [x.nome, x.qtd])).toEqual([['Objeto 1', 2], ['Objeto 2', 1]])
  })
  it('placa com um objeto só ou sem marcas: não divide', async () => {
    const { dividirPlaca } = await import('./gcode')
    expect(dividirPlaca(parseGcode(sample)!)).toEqual([])
  })
})

describe('gramas por cor do cabeçalho', () => {
  it('"; filament used [g]" deixa a purga de cada cor exata', () => {
    const k = (Math.PI * 0.875 ** 2) / 1000 * 1.24
    const r = parseGcode(sample + `\n; filament used [g] = ${(110 * k + 30 * k).toFixed(4)}, ${(50 * k + 100 * k).toFixed(4)}`)!
    expect(r.purgeIsEstimate).toBe(false)
    expect(r.tools[0].purgeG).toBeCloseTo(30 * k, 1)
    expect(r.tools[1].purgeG).toBeCloseTo(100 * k, 1)
    expect(r.totalG).toBeCloseTo(290 * k, 1)
  })
  it('cabeçalho com as cores trocadas (purga no preenchimento): a soma não passa do total do fatiador', () => {
    // Caso real: galinha do ovo porta-cascas, 26/12/2026. A peça preta gasta 110 mm e o cabeçalho diz que a cor gastou só 40.
    const k = (Math.PI * 0.875 ** 2) / 1000 * 1.24
    const r = parseGcode(sample + `\n; filament used [g] = ${(40 * k).toFixed(4)}, ${(250 * k).toFixed(4)}`)!
    expect(r.tools.reduce((s, t) => s + t.modelG + t.towerG + t.purgeG, 0)).toBeCloseTo(r.totalG, 1)
    expect(r.totalG).toBeCloseTo(290 * k, 1)
    expect(r.tools[0].modelG).toBeCloseTo(100 * k, 1)
    expect(r.purgeIsEstimate).toBe(true)
  })
  it('resume a placa em uma linha', () => {
    const r = parseGcode('EXCLUDE_OBJECT_START NAME=Tampa_id_0_copy_0\n' + sample)!
    expect(resumoPlaca({ ...r, totalG: 110.88 })).toBe('Tampa · 1h 2min · 110,9 g')
  })
  it('nome com prefixo de 8 letras do envio', () => {
    expect(nameFromFile('85bf55a8-emblema-remo_adidas.gcode')).toBe('Emblema-Remo Adidas')
  })
})

describe('cabeçalho do Bambu Studio', () => {
  it('lê o tempo total e os gramas por cor', () => {
    const k = (Math.PI * 0.875 ** 2) / 1000 * 1.24
    const r = parseGcode(sample.replace('; print_time = 1h 2m 3s', '; model printing time: 41m 39s; total estimated time: 47m 34s') +
      `\n; total filament weight [g] : ${(140 * k).toFixed(4)},${(150 * k).toFixed(4)}`)!
    expect(r.hours).toBeCloseTo(47 / 60 + 34 / 3600, 4)
    expect(r.purgeIsEstimate).toBe(false)
    expect(r.tools[1].purgeG).toBeCloseTo(100 * k, 1)
  })
})

describe('outros fatiadores', () => {
  const k = (Math.PI * 0.875 ** 2) / 1000 * 1.24
  it('PrusaSlicer: torre "Wipe tower", tempo e gramas por cor', () => {
    const g = ['; filament_colour = #000000;#FFFFFF', 'M83', 'T0', ';TYPE:External perimeter', 'G1 X1 E100', ';TYPE:Wipe tower', 'G1 X2 E10',
      'T1', ';TYPE:Perimeter', 'G1 X3 E50', `; filament used [g] = ${(110 * k).toFixed(4)}, ${(50 * k).toFixed(4)}`, '; estimated printing time (normal mode) = 1h 30m 0s'].join('\n')
    const r = parseGcode(g)!
    expect(r.hours).toBeCloseTo(1.5, 5)
    expect(r.tools[0].towerG).toBeCloseTo(10 * k, 2)
    expect(r.tools.map((t) => t.name)).toEqual(['Preto', 'Branco'])
  })
  it('Cura (e Creality Print 4): ;TIME em segundos, metros usados, extrusão absoluta e objetos por ;MESH', async () => {
    const { dividirPlaca } = await import('./gcode')
    const g = [';FLAVOR:Marlin', ';TIME:5400', ';Filament used: 0.16m', 'M82', 'G92 E0',
      ';MESH:Chaveiro.stl', ';TYPE:WALL-OUTER', 'G1 X1 E40', ';MESH:Chaveiro.stl(1)', 'G1 X2 E80', ';MESH:Base.stl', 'G1 X3 E160', ';MESH:NONMESH', 'G0 X0'].join('\n')
    const r = parseGcode(g)!
    expect(r.hours).toBeCloseTo(1.5, 5)
    expect(r.tools[0].modelG).toBeCloseTo(160 * k, 2)
    expect(dividirPlaca(r).map((x) => [x.nome, x.qtd])).toEqual([['Chaveiro', 2], ['Base', 1]])
  })
  it('Bambu Studio: "; FEATURE:" e ferramenta especial T1000 ignorada', () => {
    const g = ['; filament_colour = #000000;#FF0000', 'M83', 'T1000', 'G1 E5', 'T0', '; FEATURE: Outer wall', 'G1 X1 E100', '; FEATURE: Prime tower', 'G1 X2 E10', '; model printing time: 50m 0s; total estimated time: 1h 0m 0s'].join('\n')
    const r = parseGcode(g)!
    expect(r.hours).toBeCloseTo(1, 5)
    expect(r.tools.map((t) => t.index)).toEqual([0])
    expect(r.tools[0].towerG).toBeCloseTo(10 * k, 2)
  })
})
