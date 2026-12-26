// Leitura de gcode fatiado: tempo e gramas por cor. Fatiadores: Orca e os baseados nele (Anycubic Slicer Next, Creality Print 5+,
// Elegoo Slicer), Bambu Studio, PrusaSlicer e Cura (e o Creality Print 4, baseado no Cura).
// Roda no navegador, sem enviar o arquivo a servidor. Função pura, com testes.
import { titleCase } from './texto'
import { lerFicha, type FichaImpressao } from './fichaImpressao'

export interface GcodeTool { index: number; hex: string; name: string; modelG: number; purgeG: number; towerG: number }
export interface GcodeResult {
  hours: number // tempo de impressão
  totalG: number // total do fatiador (peça + torre + purga)
  tools: GcodeTool[] // só as cores usadas
  purgeIsEstimate: boolean
  name: string
  product: string // nome do produto sugerido pelo arquivo, se houver
  objects: GcodeObject[] // objetos da placa, quando o fatiador marca cada um no gcode (vazio se não marca)
  pieces?: number // peças desta parte na placa (vem da divisão da placa por objeto)
  splitIsEstimate?: boolean // tempo, torre e purga divididos pelo peso de cada objeto
  ficha?: FichaImpressao // 13/12: configuração do fatiador (qualidade, resistência, velocidade...), quando o arquivo traz
}
// Um objeto da placa e o filamento de peça (sem torre e purga) que ele puxou de cada cor, em mm de filamento.
export interface GcodeObject { name: string; mm: Record<number, number>; s?: number } // s: segundos de movimento dentro do objeto (estimado)

const BASES: [string, [number, number, number]][] = [
  ['Preto', [0, 0, 0]], ['Branco', [255, 255, 255]], ['Cinza', [128, 128, 128]], ['Vermelho', [255, 0, 0]], ['Laranja', [255, 128, 0]],
  ['Amarelo', [255, 220, 0]], ['Verde', [0, 160, 60]], ['Azul', [0, 70, 220]], ['Azul Claro', [100, 190, 255]], ['Roxo', [130, 50, 190]],
  ['Rosa', [255, 120, 180]], ['Marrom', [110, 60, 20]], ['Bege', [225, 200, 160]], ['Dourado', [212, 175, 55]], ['Prata', [192, 192, 192]],
]
export function colorName(hex: string): string {
  const m = /^#?([0-9a-f]{6})/i.exec(hex)
  if (!m) return ''
  const n = parseInt(m[1], 16)
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  let best = BASES[0]; let bd = Infinity
  for (const b of BASES) {
    const d = (b[1][0] - c[0]) ** 2 + (b[1][1] - c[1]) ** 2 + (b[1][2] - c[2]) ** 2
    if (d < bd) { bd = d; best = b }
  }
  return best[0]
}

export function parseDuration(s: string): number {
  const g = (u: string) => Number(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${u}`).exec(s)?.[1] ?? 0)
  return (g('d') * 24 * 3600 + g('h') * 3600 + g('m') * 60 + g('s')) / 3600
}

// Nome do arquivo -> produto e parte. Ex.: "1127-1613-Caneca Flamengo - Base(01) PLA 0.2 4H24m22s.gcode"
// vira produto "Caneca Flamengo" e parte "Base". Sem " - ", o nome inteiro é a parte.
export const namesFromFile = (file: string): { product: string; part: string } => {
  let base = file.replace(/\.(gcode|txt)$/i, '').replace(/^[0-9a-f]{8}-\d{4}-\d{4}-/i, '').replace(/^\d{4}-\d{4}-/, '').replace(/^(?=[0-9a-f]*\d)[0-9a-f]{8}-/i, '')
  base = base.replace(/[ _]+(\d+d)?(\d+h)?(\d+m)?(\d+s)?$/i, (m) => (/\d/.test(m) ? '' : m)) // 13/12: tempo no fim do nome ("_3h29m57s")
  base = base.replace(/[ _](PLA|PETG|ABS|ASA|TPU|PA|PC|PVA|HIPS)\b.*$/i, '').replace(/[ _]*plate[ _]*\d*.*$/i, '').replace(/\(\d+\)/g, '').replace(/_+/g, ' ').trim()
  const i = base.lastIndexOf(' - ')
  if (i > 0) return { product: titleCase(base.slice(0, i).trim()), part: titleCase(base.slice(i + 3).trim()) }
  return { product: '', part: titleCase(base) }
}
// Nome do projeto: o do arquivo .3mf, sem extensão, em Título.
export const projectFromFile = (file: string): string =>
  titleCase(file.replace(/(\.gcode)?\.3mf$/i, '').replace(/^[0-9a-f]{8}-\d{4}-\d{4}-/i, '').replace(/[_]+/g, ' ').trim())
export const nameFromFile = (file: string): string => namesFromFile(file).part

// Torre de limpeza: "Prime tower" (Orca, Bambu), "Wipe tower" (PrusaSlicer), "PRIME-TOWER" (Cura).
const TORRE = /^(prime|wipe)[ -]?tower$/i

export function parseGcode(text: string, fileName = ''): GcodeResult | null {
  const lines = text.split('\n')
  let usedM = 0; let hours = 0
  let usedGPorCor: number[] = [] // "; filament used [g] = a, b, c": gramas exatos de cada cor (peça + torre + purga)
  let diameter = 1.75; let density = [1.24]
  let colors: string[] = []
  let relative = true
  let tool = 0; let typ = ''; let flush = false; let incoming = -1; let lastE = 0
  const net = new Map<number, { model: number; tower: number }>()
  const macro = new Map<number, number>() // extrusão positiva dos macros de troca, por cor que entra
  const changes = new Map<number, number>()
  let sawE = false
  let x = 0, y = 0, z = 0, feed = 1800, absXYZ = true // posição e velocidade (mm/min) para estimar o tempo de cada objeto
  // Objetos da placa: o fatiador marca o começo e o fim de cada um (vários formatos conhecidos).
  const objs = new Map<string, GcodeObject>()
  const m486 = new Map<string, string>() // M486: id -> nome
  let obj: GcodeObject | null = null
  const startObj = (key: string, name: string) => { let o = objs.get(key); if (!o) { o = { name, mm: {} }; objs.set(key, o) } obj = o }
  const bucket = (t: number) => { let b = net.get(t); if (!b) { b = { model: 0, tower: 0 }; net.set(t, b) } return b }

  for (const raw of lines) {
    const l = raw.trimEnd()
    if (!l) continue
    if (l.charCodeAt(0) === 59) { // ';'
      let o: RegExpExecArray | null
      let m0: RegExpExecArray | null
      if ((o = /^; printing object (.+?)\s*$/.exec(l))) { startObj(o[1], o[1]); continue } // Orca/Prusa
      if (/^; stop printing object\b/.test(l)) { obj = null; continue }
      if ((o = /^; start printing object, unique label id:\s*(\d+)/.exec(l))) { startObj(`id${o[1]}`, ''); continue } // Bambu
      if (l.startsWith(';TYPE:')) { typ = l.slice(6).trim(); continue }
      if (l.startsWith('; FEATURE:')) { typ = l.slice(10).trim(); continue } // Bambu Studio
      if (l.startsWith(';MESH:')) { const n = l.slice(6).trim(); if (n === 'NONMESH') obj = null; else startObj(`mesh:${n}`, n); continue } // Cura
      if ((m0 = /^;TIME:(\d+)/.exec(l)) && !hours) { hours = Number(m0[1]) / 3600; continue } // Cura: segundos
      if ((m0 = /^;Filament used:\s*(.+)$/i.exec(l))) { usedM = m0[1].split(',').reduce((s, x) => s + (parseFloat(x) || 0), 0); continue } // Cura: metros
      if (l.startsWith('; FLUSH_START')) { flush = true; continue }
      if (l.startsWith('; FLUSH_END')) { flush = false; continue }
      if (flush && l.startsWith(';;; G1 E')) {
        const v = Number(/;;; G1 E(-?[\d.]+)/.exec(l)?.[1])
        if (v > 0 && incoming >= 0) macro.set(incoming, (macro.get(incoming) ?? 0) + v)
        continue
      }
      let m: RegExpExecArray | null
      if ((m = /^; used_filament\s*=\s*([\d.]+)/.exec(l))) usedM = Number(m[1])
      // Gramas por cor: "; filament used [g] = a, b" (Orca/Anycubic) ou "; total filament weight [g] : a,b" (Bambu). Fica a linha com mais cores.
      else if ((m = /^; (?:total )?filament (?:used|weight) \[g\]\s*[:=]\s*(.+)$/.exec(l))) { const v = m[1].split(',').map((x) => Number(x.trim()) || 0); if (v.length > usedGPorCor.length) usedGPorCor = v }
      else if (!hours && (m = /total estimated time:\s*([^;]+)/.exec(l))) hours = parseDuration(m[1]) // Bambu: "; model printing time: ...; total estimated time: 47m 34s"
      else if ((m = /^; print_time\s*=\s*(.+)$/.exec(l))) hours = parseDuration(m[1])
      else if (!hours && (m = /^; estimated printing time \(normal mode\)\s*=\s*(.+?)(?:\s*=|$)/.exec(l))) hours = parseDuration(m[1])
      else if ((m = /^; filament_diameter\s*[:=]\s*(.+)$/.exec(l))) diameter = Number(m[1].split(',')[0]) || diameter
      else if ((m = /^; filament_density\s*[:=]\s*(.+)$/.exec(l))) density = m[1].split(',').map((x) => Number(x) || 1.24)
      else if ((m = /^; paint_info\s*=\s*(\[.*\])/.exec(l)) && !colors.length) {
        try {
          for (const [i, p] of (JSON.parse(m[1]) as { paint_color: number[]; paint_index?: number }[]).entries()) {
            colors[p.paint_index ?? i] = '#' + p.paint_color.map((c) => c.toString(16).padStart(2, '0')).join('').toUpperCase()
          }
        } catch { /* ignora */ }
      } else if (!colors.length && (m = /^; filament_colou?r\s*=\s*(.+)$/.exec(l))) colors = m[1].split(';').map((x) => x.trim().toUpperCase())
      continue
    }
    if (l.charCodeAt(0) === 84) { // 'T'
      const m = /^T(\d+)\b/.exec(l)
      if (m && Number(m[1]) < 16) { const t = Number(m[1]); if (t !== tool) changes.set(t, (changes.get(t) ?? 0) + 1); tool = t; incoming = t }
      continue
    }
    if (l.startsWith('EXCLUDE_OBJECT_START')) { const n = /NAME=("?)(\S+)\1/.exec(l)?.[2] ?? ''; startObj(n, n); continue } // Klipper
    if (l.startsWith('EXCLUDE_OBJECT_END')) { obj = null; continue }
    if (l.startsWith('M486')) { // Marlin/Prusa: "M486 S0 A"nome"" define/abre, "M486 S-1" fecha
      const s = /\sS(-?\d+)/.exec(l)?.[1]; const a = /\sA"?([^"]+)"?/.exec(l)?.[1]?.trim()
      if (s !== undefined && a) m486.set(s, a)
      if (s === '-1') obj = null; else if (s !== undefined && !a) startObj(`m${s}`, m486.get(s) ?? '')
      continue
    }
    if (l.startsWith('M83')) { relative = true; continue }
    if (l.startsWith('M82')) { relative = false; continue }
    if (l.startsWith('G92')) { const m = /\sE(-?[\d.]+)/.exec(l); if (m) lastE = Number(m[1]); continue }
    if (l.startsWith('G90')) { absXYZ = true; continue }
    if (l.startsWith('G91')) { absXYZ = false; continue }
    if (/^G[0-3](\s|$)/.test(l)) {
      // Tempo do movimento (distância ÷ velocidade): serve para dividir o tempo da placa entre os objetos.
      const cmd = l.split(';')[0]
      let nx = x, ny = y, nz = z, e: number | null = null
      for (const a of cmd.matchAll(/\s([XYZEF])(-?[\d.]+)/g)) {
        const n = Number(a[2])
        if (a[1] === 'F') { if (n > 0) feed = n } else if (a[1] === 'E') e = n
        else if (a[1] === 'X') nx = absXYZ ? n : x + n; else if (a[1] === 'Y') ny = absXYZ ? n : y + n; else nz = absXYZ ? n : z + n
      }
      const dist = Math.hypot(nx - x, ny - y, nz - z)
      x = nx; y = ny; z = nz
      if (e === null) { if (obj) (obj as GcodeObject).s = ((obj as GcodeObject).s ?? 0) + dist / (feed / 60); continue }
      let v = e
      if (!relative) { const d = v - lastE; lastE = v; v = d }
      if (obj) (obj as GcodeObject).s = ((obj as GcodeObject).s ?? 0) + (dist > 0 ? dist : Math.abs(v)) / (feed / 60)
      sawE = true
      const b = bucket(tool)
      if (TORRE.test(typ)) b.tower += v; else {
        b.model += v
        if (obj) (obj as GcodeObject).mm[tool] = ((obj as GcodeObject).mm[tool] ?? 0) + v
      }
    }
  }
  if (!sawE) return null

  const gPerMm = (t: number) => (Math.PI * (diameter / 2) ** 2 / 1000) * (density[t] ?? density[0] ?? 1.24)
  const used = [...net.keys()].sort((a, b) => a - b)
  const activeG = used.reduce((s, t) => s + (net.get(t)!.model + net.get(t)!.tower) * gPerMm(t), 0)
  const totalFromHeader = usedM > 0 ? usedM * 1000 * gPerMm(used[0] ?? 0) : 0
  const gap = Math.max(0, totalFromHeader - activeG)
  const purgeTotal = gap > totalFromHeader * 0.02 ? gap : 0 // abaixo de 2% é arredondamento do cabeçalho

  // Purga por cor: proporcional ao que cada cor puxou nos macros de troca; sem macros, pelo número de trocas para ela.
  const weight = (t: number) => (macro.size ? macro.get(t) ?? 0 : changes.get(t) ?? 0)
  const wsum = used.reduce((s, t) => s + weight(t), 0)
  const r2 = (n: number) => Math.round(n * 100) / 100
  // Com os gramas por cor no cabeçalho, a purga de cada cor é exata: total da cor menos peça e torre.
  const exato = usedGPorCor.length > 0 && used.every((t) => usedGPorCor[t] !== undefined)
  const totalExato = exato ? used.reduce((s, t) => s + usedGPorCor[t], 0) : 0
  // 26/12: com purga no preenchimento, o Anycubic Slicer Next troca parte dos gramas de uma cor por outra no cabeçalho (o total está certo).
  // Sinal: alguma cor com menos gramas no cabeçalho do que a peça e a torre dela. Aí vale o total, e a purga é dividida pelos macros de troca.
  const gasto = (t: number) => (net.get(t)!.model + net.get(t)!.tower) * gPerMm(t)
  const trocado = exato && used.some((t) => usedGPorCor[t] < gasto(t) - Math.max(0.05, gasto(t) * 0.02))
  const purgaExata = Math.max(0, totalExato - activeG)
  const purga = (t: number) => {
    if (exato && !trocado) return Math.max(0, usedGPorCor[t] - gasto(t))
    const total = trocado ? purgaExata : purgeTotal
    return wsum > 0 ? (total * weight(t)) / wsum : trocado ? total / used.length : 0
  }
  const tools: GcodeTool[] = used.map((t) => {
    const hex = colors[t] ?? ''
    const modelG = net.get(t)!.model * gPerMm(t); const towerG = net.get(t)!.tower * gPerMm(t)
    return {
      index: t, hex, name: hex ? colorName(hex) : `Cor ${t + 1}`,
      modelG: r2(modelG), towerG: r2(towerG),
      purgeG: r2(purga(t)),
    }
  })
  const objects = [...objs.values()].filter((o) => Object.values(o.mm).some((v) => v > 0))
  const ficha = lerFicha(text, tools[0]?.index ?? 0)
  return { hours, totalG: r2(exato ? totalExato : Math.max(totalFromHeader, activeG)), tools, purgeIsEstimate: trocado ? purgaExata > 0 : !exato && purgeTotal > 0, name: nameFromFile(fileName), product: namesFromFile(fileName).product, objects, ...(ficha ? { ficha } : {}) }
}

// Nome do objeto sem extensão e sem marca de cópia: "Escudo.stl id:0 copy 1", "Escudo.stl_id_1_copy_0", "Escudo (2)" viram "Escudo".
export function nomeObjeto(n: string): string {
  return titleCase(n.replace(/\s+id:\d+\s+copy\s+\d+$/i, '').replace(/_id_\d+_copy_\d+$/i, '')
    .replace(/\.(stl|3mf|obj|step|stp)\b/gi, '').replace(/\s*\(\d+\)$/, '').replace(/[ _-]+\d+$/, '').replace(/_+/g, ' ').trim())
}

/** O que há na placa, em uma linha: objetos, tempo e gramas. Ex.: "Tampa · 3h 14min · 110,9 g". */
export function resumoPlaca(r: GcodeResult): string {
  const min = Math.round(r.hours * 60)
  const nomes = [...new Set(r.objects.map((o) => nomeObjeto(o.name)).filter(Boolean))]
  return [nomes.length > 2 ? `${nomes.slice(0, 2).join(', ')} e mais ${nomes.length - 2}` : nomes.join(', '), min < 60 ? `${min}min` : `${Math.floor(min / 60)}h ${min % 60}min`,
    `${r.totalG.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} g`].filter(Boolean).join(' · ')
}

export interface GrupoObjeto { nome: string; qtd: number; resultado: GcodeResult }

// Divide a placa em partes, uma por tipo de objeto. Objetos iguais (mesmo nome, ou sem nome e mesmo peso por cor, até 2%)
// viram uma parte com "peças por impressão" = quantos são. A peça de cada cor vai para o grupo pelo que ele puxou daquela cor;
// torre e purga são divididas pelo peso de peça de cada grupo, e o tempo pelo tempo de movimento de cada objeto
// (estimativa: o fatiador não separa isso por objeto; trocas de cor e aquecimento entram na mesma proporção).
export function dividirPlaca(r: GcodeResult): GrupoObjeto[] {
  if (r.objects.length < 2) return []
  const grupos: { nome: string; objs: GcodeObject[] }[] = []
  const igualPeso = (a: GcodeObject, b: GcodeObject) => {
    const ks = new Set([...Object.keys(a.mm), ...Object.keys(b.mm)])
    return [...ks].every((k) => { const x = a.mm[+k] ?? 0; const y = b.mm[+k] ?? 0; return Math.abs(x - y) <= 0.02 * Math.max(x, y, 1e-9) })
  }
  for (const o of r.objects) {
    const nome = nomeObjeto(o.name)
    const g = nome ? grupos.find((x) => x.nome === nome) : grupos.find((x) => !x.nome.startsWith('#') ? false : igualPeso(x.objs[0], o))
    if (g) g.objs.push(o); else grupos.push({ nome: nome || `#${grupos.length + 1}`, objs: [o] })
  }
  if (grupos.length === 1 && grupos[0].objs.length === r.objects.length && r.objects.length < 2) return []
  const r2 = (n: number) => Math.round(n * 100) / 100
  const soma = (os: GcodeObject[], t: number) => os.reduce((s, o) => s + (o.mm[t] ?? 0), 0)
  const todos = r.objects
  // Peso de peça de cada grupo, em gramas, cor por cor (proporção do que os objetos puxaram daquela cor).
  const pecaG = grupos.map((g) => r.tools.map((t) => { const tot = soma(todos, t.index); return tot > 0 ? (t.modelG * soma(g.objs, t.index)) / tot : 0 }))
  const totalPeca = pecaG.flat().reduce((a, b) => a + b, 0)
  // Tempo: pelo tempo de movimento de cada objeto (velocidades diferentes de parede e preenchimento contam); sem isso, pelo peso.
  const tempoTotal = todos.reduce((t, o) => t + (o.s ?? 0), 0)
  let semNome = 0
  return grupos.map((g, i) => {
    const part = totalPeca > 0 ? pecaG[i].reduce((a, b) => a + b, 0) / totalPeca : 1 / grupos.length
    const tools = r.tools.map((t, k) => ({ ...t, modelG: r2(pecaG[i][k]), towerG: r2(t.towerG * part), purgeG: r2(t.purgeG * part) })).filter((t) => t.modelG + t.towerG + t.purgeG > 0)
    const nome = g.nome.startsWith('#') ? `Objeto ${++semNome}` : g.nome
    const tempo = tempoTotal > 0 ? g.objs.reduce((t, o) => t + (o.s ?? 0), 0) / tempoTotal : part
    return { nome, qtd: g.objs.length, resultado: { ...r, name: nome, hours: r.hours * tempo, totalG: r2(tools.reduce((s, t) => s + t.modelG + t.towerG + t.purgeG, 0)), tools, objects: g.objs, pieces: g.objs.length, splitIsEstimate: true } }
  })
}
