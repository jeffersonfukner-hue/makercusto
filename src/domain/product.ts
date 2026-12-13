import { titleCase } from './texto'
import type { FichaImpressao } from './fichaImpressao'
// Produto com partes. Cada parte é uma impressão (uma placa do fatiador) com uma ou mais cores.
// O fatiador separa o peso de cada cor em peça (model), purga (flushed) e torre (tower): tudo isso é filamento gasto.
// Itens comprados (ex.: copo de alumínio) entram só como custo, fora da taxa de falhas.
// Valores monetários em centavos inteiros; cada componente é arredondado uma vez por parte.
import { boughtCost, toCents, validateBought, type Bought } from './cost'
export type { Bought }

export interface ColorLine {
  color: string
  pricePerKg: number // R$/kg
  modelG: number // peso da peça
  flushedG: number // purga
  towerG: number // torre de limpeza
}
export interface Part {
  name: string
  hours: number // tempo total da impressão
  piecesPerPrint: number // quantas peças saem de uma impressão (ex.: 4 brasões na mesma placa)
  perProduct: number // quantas dessas peças cada produto usa
  lines: ColorLine[]
  finishMinutes?: number // acabamento de cada peça desta parte (tirar da mesa, limpar suporte, lixar), em minutos
  printer?: PartPrinter // impressora desta parte; sem ela, vale a do produto
  ficha?: FichaImpressao // 13/12: como imprimir (do G-code importado); não entra no custo
}
/** Impressora de uma parte (cada parte pode ir para uma máquina). Preço em R$. */
export interface PartPrinter { name: string; watts: number; price: number; lifetimeHours: number }
/** Parte só nomeada, ainda sem tempo nem peso: fica "a calcular" (pendência) e não entra no custo. */
export const parteACalcular = (p: Part) => !(p.hours > 0) && p.lines.every((l) => !(lineGrams(l) > 0))
export interface ProductInput {
  parts: Part[]
  bought: Bought[]
  watts: number; tariff: number; printerPrice: number; lifetimeHours: number
  laborMinutes: number // montagem do produto (juntar as partes, colar, embalar); o acabamento de cada parte fica na parte
  laborRate: number; failurePct: number; marginPct: number
  soldPrice?: number
}
export interface PartCost { name: string; material: number; waste: number; energy: number; machine: number; finish: number; subtotal: number }
export interface ProductResult {
  parts: PartCost[]
  bought: number; labor: number; failure: number
  assembly: number; finishing: number // labor = montagem + acabamento das partes
  total: number; suggestedPrice: number; price: number; priceIsSuggested: boolean
  profit: number; margin: number; markup: number; profitPerHour: number
  grams: { model: number; waste: number } // por produto
  wastePct: number // purga + torre ÷ total gasto
  machineHours: number // por produto
  pendentes: string[] // partes só nomeadas, ainda sem custo: o total está incompleto até calcular
}

export const lineGrams = (l: ColorLine) => l.modelG + l.flushedG + l.towerG

export function validateProduct(i: ProductInput): string[] {
  const e: string[] = []
  if (!i.parts.length) e.push('Inclua pelo menos uma parte impressa.')
  i.parts.forEach((p, n) => {
    const w = `Parte ${n + 1}${p.name.trim() ? ` (${p.name.trim()})` : ''}`
    if (!p.name.trim()) e.push(`${w}: dê um nome.`)
    if (!Number.isInteger(p.perProduct) || p.perProduct < 1) { if (parteACalcular(p)) e.push(`${w}: peças por produto deve ser um número inteiro, 1 ou mais.`) }
    if (parteACalcular(p)) return // a calcular: só nome e peças por produto
    if (p.printer) {
      if (!(p.printer.watts >= 0) || !(p.printer.price >= 0)) e.push(`${w}: consumo e preço da impressora devem ser zero ou mais.`)
      if (!(p.printer.lifetimeHours > 0)) e.push(`${w}: vida útil da impressora deve ser maior que zero.`)
    }
    if (!(p.hours > 0)) e.push(`${w}: o tempo de impressão deve ser maior que zero.`)
    if (!Number.isInteger(p.piecesPerPrint) || p.piecesPerPrint < 1) e.push(`${w}: peças por impressão deve ser um número inteiro, 1 ou mais.`)
    if (!Number.isInteger(p.perProduct) || p.perProduct < 1) e.push(`${w}: peças por produto deve ser um número inteiro, 1 ou mais.`)
    if (!p.lines.length) e.push(`${w}: inclua pelo menos uma cor.`)
    for (const l of p.lines) {
      const c = l.color.trim() ? `, cor ${l.color.trim()}` : ''
      if (!(l.pricePerKg >= 0)) e.push(`${w}${c}: informe o preço do filamento em R$/kg.`)
      if (![l.modelG, l.flushedG, l.towerG].every((x) => x >= 0)) e.push(`${w}${c}: os pesos devem ser zero ou mais.`)
    }
    if (p.lines.length && p.lines.every((l) => lineGrams(l) <= 0)) e.push(`${w}: informe o peso de pelo menos uma cor.`)
    if (p.finishMinutes !== undefined && !(p.finishMinutes >= 0)) e.push(`${w}: o acabamento deve ser zero ou mais minutos.`)
  })
  e.push(...validateBought(i.bought))
  for (const [v, label] of [[i.watts, 'Potência'], [i.tariff, 'Tarifa'], [i.printerPrice, 'Preço da impressora'], [i.laborMinutes, 'Tempo de montagem'], [i.laborRate, 'Valor da hora']] as const) {
    if (!(v >= 0)) e.push(`${label} deve ser zero ou mais.`)
  }
  if (!(i.lifetimeHours > 0)) e.push('Vida útil da impressora deve ser maior que zero.')
  if (!(i.failurePct >= 0 && i.failurePct < 100)) e.push('Falhas deve ficar entre 0 e 99%.')
  if (!(i.marginPct >= 0 && i.marginPct < 100)) e.push('Margem deve ficar entre 0 e 99%.')
  if (i.soldPrice !== undefined && !(i.soldPrice > 0)) e.push('Preço praticado deve ser maior que zero.')
  return e
}

export function calculateProduct(i: ProductInput): ProductResult {
  const errors = validateProduct(i)
  if (errors.length) throw new Error(errors.join(' '))
  const r = Math.round
  let modelG = 0, wasteG = 0, machineHours = 0

  const pendentes = i.parts.filter(parteACalcular).map((p) => p.name.trim())
  const parts: PartCost[] = i.parts.filter((p) => !parteACalcular(p)).map((p) => {
    // Custos de UMA impressão; a parte do produto é perProduct ÷ piecesPerPrint dela.
    const share = p.perProduct / p.piecesPerPrint
    let modelC = 0, wasteC = 0
    for (const l of p.lines) {
      const kg = toCents(l.pricePerKg) / 1000
      modelC += l.modelG * kg
      wasteC += (l.flushedG + l.towerG) * kg
      modelG += l.modelG * share
      wasteG += (l.flushedG + l.towerG) * share
    }
    machineHours += p.hours * share
    const material = r(modelC * share)
    const waste = r(wasteC * share)
    // Impressora da parte, se tiver; senão a do produto. A tarifa de energia é a do produto.
    const watts = p.printer?.watts ?? i.watts, preco = p.printer?.price ?? i.printerPrice, vida = p.printer?.lifetimeHours ?? i.lifetimeHours
    const energy = r((watts / 1000) * p.hours * toCents(i.tariff) * share)
    const machine = r((toCents(preco) / vida) * p.hours * share)
    // Acabamento: minutos por peça × peças que o produto usa, no valor da sua hora.
    const finish = r(((p.finishMinutes ?? 0) * p.perProduct / 60) * toCents(i.laborRate))
    return { name: p.name.trim(), material, waste, energy, machine, finish, subtotal: material + waste + energy + machine + finish }
  })

  const bought = boughtCost(i.bought)
  const assembly = r((i.laborMinutes / 60) * toCents(i.laborRate))
  const finishing = parts.reduce((s, p) => s + p.finish, 0)
  const labor = assembly + finishing
  const printed = parts.reduce((s, p) => s + p.subtotal, 0) // já inclui o acabamento de cada parte
  const base = printed + assembly
  // Falha: as peças boas absorvem as perdas das impressões e do trabalho. Itens comprados ficam de fora.
  const withFailure = r(base / (1 - i.failurePct / 100))
  const total = withFailure + bought
  const suggestedPrice = Math.ceil(total / (1 - i.marginPct / 100) - 1e-9)
  const priceIsSuggested = i.soldPrice === undefined
  const price = priceIsSuggested ? suggestedPrice : toCents(i.soldPrice as number)
  const profit = price - total
  const spent = modelG + wasteG
  return {
    parts, bought, labor, assembly, finishing, failure: withFailure - base,
    total, suggestedPrice, price, priceIsSuggested, profit,
    margin: price > 0 ? profit / price : 0,
    markup: total > 0 ? profit / total : 0,
    profitPerHour: machineHours > 0 ? r(profit / machineHours) : 0,
    grams: { model: modelG, waste: wasteG },
    wastePct: spent > 0 ? wasteG / spent : 0,
    machineHours, pendentes,
  }
}

// Valores de partida (exemplo do brasão do print do fatiador): 3 cores, purga e torre separadas.
export const emptyLine = (): ColorLine => ({ color: '', pricePerKg: 0, modelG: 0, flushedG: 0, towerG: 0 })
export const emptyPart = (): Part => ({ name: '', hours: 0, piecesPerPrint: 1, perProduct: 1, lines: [emptyLine()], finishMinutes: 0 })

// Produtos salvos (local e nuvem).
export interface SavedProduct { id: string; name: string; savedAt: string; input: ProductInput; kind?: 'parte' | 'produto' }
export const MAX_PRODUCTS = 50

// Padrão de escrita (texto.ts) também nas partes, cores e itens comprados que ficam salvos.
export const padronizar = (i: ProductInput): ProductInput => ({
  ...i,
  parts: i.parts.map((p) => ({ ...p, name: titleCase(p.name).slice(0, 60), lines: p.lines.map((l) => ({ ...l, color: titleCase(l.color).slice(0, 30) })) })),
  bought: i.bought.map((b) => ({ ...b, name: titleCase(b.name).slice(0, 60) })),
})

export function addSavedProduct(list: SavedProduct[], name: string, input: ProductInput, id: string, savedAt: string, kind: 'parte' | 'produto' = 'produto'): SavedProduct[] {
  const n = titleCase(name)
  if (!n) throw new Error('Dê um nome ao produto.')
  if (validateProduct(input).length) throw new Error('Corrija os campos antes de salvar.')
  if (list.length >= MAX_PRODUCTS) throw new Error(`Limite de ${MAX_PRODUCTS} produtos. Exclua algum.`)
  return [{ id, name: n.slice(0, 60), savedAt, input: padronizar(input), kind }, ...list]
}

const isSavedProduct = (x: any): x is SavedProduct =>
  !!x && typeof x.id === 'string' && typeof x.name === 'string' && typeof x.savedAt === 'string' &&
  !!x.input && typeof x.input === 'object' && Array.isArray(x.input.parts) && Array.isArray(x.input.bought) &&
  validateProduct(x.input).length === 0

export function parseProducts(raw: string | null): SavedProduct[] {
  if (!raw) return []
  try { const d = JSON.parse(raw); return Array.isArray(d) ? d.filter(isSavedProduct).slice(0, MAX_PRODUCTS) : [] } catch { return [] }
}
export interface ProductRow { id: string; nome: string; entrada: unknown; criado_em: string }
export const productsFromRows = (rows: ProductRow[]): SavedProduct[] =>
  rows.map((r) => {
    const { tipo, ...input } = (r.entrada ?? {}) as ProductInput & { tipo?: string }
    return { id: r.id, name: r.nome, savedAt: r.criado_em, input: input as ProductInput, kind: (tipo === 'parte' ? 'parte' : 'produto') as 'parte' | 'produto' }
  }).filter(isSavedProduct)
