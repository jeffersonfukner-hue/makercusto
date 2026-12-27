// Cadastro único de trabalhos salvos. O que vem da Calculadora (cálculo por lote) e o que vem do Produto com partes
// aparecem juntos, com os mesmos números em Produtos e no Painel.
import { calculateProduct, type SavedProduct } from './product'
import { foldText } from './texto'
import { kindOf, summarize, type Kind, type SavedCalc } from './saved'

export type Origem = 'calculo' | 'produto'
export interface Composicao { material: number; energy: number; machine: number; labor: number; failure: number; waste?: number; bought?: number }

// Uma linha do cadastro, já com os números de exibição. Valores em centavos.
export interface Linha {
  id: string; name: string; savedAt: string; kind: Kind; origem: Origem
  unit: number // custo de uma peça (ou de um produto)
  total: number // custo de tudo que foi calculado (lote, ou produto)
  price: number; suggested: number; priceIsSuggested: boolean
  profitPerUnit: number; profitPerHour: number
  revenue: number; gross: number; grossPct: number
  hours: number // horas de máquina do lote ou do produto
  grams: number // filamento gasto por peça (ou por produto), com purga e torre
  gramsPeca?: number // peso da peça pronta, sem purga nem torre (o que vai no anúncio)
  watts: number // consumo médio da impressora
  printerPrice: number // preço da impressora, em centavos
  pieces: number // peças no lote (1 para produto)
  comp: Composicao
  cores: { cor: string; g: number }[] // gramas por peça (ou produto) em cada cor; calculadora sem cor usa cor vazia
  itens: { nome: string; qtd: number }[] // itens comprados por peça (ou produto), para a baixa de insumos
  faltam: string[] // partes ainda a calcular (custo incompleto)
}

export function linhaDeCalc(c: SavedCalc): Linha {
  const s = summarize(c)
  const r = s.result
  return {
    id: c.id, name: c.name, savedAt: c.savedAt, kind: kindOf(c), origem: 'calculo',
    unit: r.unit, total: r.total, price: r.price, suggested: r.suggestedPrice, priceIsSuggested: r.priceIsSuggested,
    profitPerUnit: r.profitPerUnit, profitPerHour: r.profitPerHour, revenue: s.revenue, gross: s.gross, grossPct: s.grossPct,
    hours: c.input.hours, grams: c.input.grams / c.input.quantity, gramsPeca: c.input.grams / c.input.quantity, watts: c.input.watts, printerPrice: Math.round(c.input.printerPrice * 100), pieces: c.input.quantity, comp: r.parts, cores: [{ cor: '', g: c.input.grams / c.input.quantity }], itens: (c.input.bought ?? []).map((b) => ({ nome: b.name, qtd: b.qty })), faltam: [],
  }
}

export function linhaDeProduto(p: SavedProduct): Linha {
  const r = calculateProduct(p.input)
  const porCor = new Map<string, { cor: string; g: number }>()
  for (const pt of p.input.parts) for (const l of pt.lines) {
    const k = foldText(l.color.trim()); const g = (l.modelG + l.flushedG + l.towerG) * (pt.perProduct / pt.piecesPerPrint)
    const o = porCor.get(k); if (o) o.g += g; else porCor.set(k, { cor: l.color.trim(), g })
  }
  const sum = (k: 'material' | 'waste' | 'energy' | 'machine') => r.parts.reduce((s, x) => s + x[k], 0)
  return {
    id: p.id, name: p.name, savedAt: p.savedAt, kind: p.kind === 'parte' ? 'parte' : 'produto', origem: 'produto',
    unit: r.total, total: r.total, price: r.price, suggested: r.suggestedPrice, priceIsSuggested: r.priceIsSuggested,
    profitPerUnit: r.profit, profitPerHour: r.profitPerHour, revenue: r.price, gross: r.profit, grossPct: r.price > 0 ? r.profit / r.price : 0,
    hours: r.machineHours, grams: r.grams.model + r.grams.waste, gramsPeca: r.grams.model, watts: p.input.watts, printerPrice: Math.round(p.input.printerPrice * 100), pieces: 1,
    comp: { material: sum('material'), waste: sum('waste'), energy: sum('energy'), machine: sum('machine'), labor: r.labor, failure: r.failure, bought: r.bought }, cores: [...porCor.values()], itens: p.input.bought.map((b) => ({ nome: b.name, qtd: b.qty })), faltam: r.pendentes,
  }
}

// Junta as duas origens, da mais nova para a mais antiga. Item que não calcula mais (dado antigo) é ignorado.
export function todasAsLinhas(calcs: SavedCalc[], produtos: SavedProduct[]): Linha[] {
  const out: Linha[] = []
  for (const c of calcs) { try { out.push(linhaDeCalc(c)) } catch { /* ignora */ } }
  for (const p of produtos) { try { out.push(linhaDeProduto(p)) } catch { /* ignora */ } }
  return out.sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt))
}

// Parte reaproveitada (opção A, 04/12/2026): o produto que usa uma parte salva ("Parte: Suporte" nos itens) sempre
// usa o custo mais novo dela. Quando o custo muda, o produto muda junto e o app avisa o que aconteceu com a margem.
// O histórico dos pedidos não muda: cada pedido guarda o custo do dia em que foi feito.
export interface MudancaParte {
  produto: string; partes: string[]
  custoAntes: number; custoDepois: number // centavos
  precoProprio: boolean // true: a pessoa definiu o preço (a margem muda); false: o preço sugerido acompanha o custo
  margemAntes: number; margemDepois: number // 0 a 1, no preço praticado
  precoAntes: number; precoDepois: number
}
const PARTE = /^Parte:\s*(.+)$/i

function trocarPartes<T extends { input: { bought?: { name: string; price: number; qty: number }[] } }>(x: T, custo: Map<string, number>): { item: T; partes: string[] } {
  const partes: string[] = []
  const bought = (x.input.bought ?? []).map((b) => {
    const m = PARTE.exec(b.name.trim()); if (!m) return b
    const c = custo.get(foldText(m[1].trim())); if (c === undefined) return b
    if (Math.round(b.price * 100) === c) return b
    partes.push(m[1].trim())
    return { ...b, price: c / 100 }
  })
  return { item: partes.length ? { ...x, input: { ...x.input, bought } } : x, partes }
}

/** Linhas com as partes reaproveitadas no custo mais novo, os produtos e cálculos já atualizados e o que mudou (só a versão mais nova de cada um). */
export function comPartesAtuais(calcs: SavedCalc[], produtos: SavedProduct[]): { linhas: Linha[]; calcs: SavedCalc[]; produtos: SavedProduct[]; mudancas: MudancaParte[] } {
  const antes = todasAsLinhas(calcs, produtos)
  // Custo mais novo de cada parte (mesmo nome = mesma parte; a versão mais nova vale).
  const custo = new Map<string, number>()
  for (const l of antes) if (l.kind === 'parte') { const k = foldText(l.name.trim()); if (!custo.has(k)) custo.set(k, l.unit) } // antes vem da mais nova para a mais antiga
  if (!custo.size) return { linhas: antes, calcs, produtos, mudancas: [] }
  const mudou = new Map<string, string[]>()
  const calcs2 = calcs.map((c) => { const r = trocarPartes(c, custo); if (r.partes.length) mudou.set(c.id, r.partes); return r.item })
  const produtos2 = produtos.map((p) => { const r = trocarPartes(p, custo); if (r.partes.length) mudou.set(p.id, r.partes); return r.item })
  if (!mudou.size) return { linhas: antes, calcs, produtos, mudancas: [] }
  const linhas = todasAsLinhas(calcs2, produtos2)
  const maisNova = new Set<string>(); const vistos = new Set<string>()
  for (const l of linhas) { const k = `${l.kind}|${foldText(l.name.trim())}`; if (!vistos.has(k)) { vistos.add(k); maisNova.add(l.id) } } // linhas já vêm da mais nova para a mais antiga
  const mudancas: MudancaParte[] = []
  for (const [id, partes] of mudou) {
    if (!maisNova.has(id)) continue
    const a = antes.find((l) => l.id === id); const d = linhas.find((l) => l.id === id)
    if (!a || !d || a.unit === d.unit) continue
    mudancas.push({ produto: d.name, partes, custoAntes: a.unit, custoDepois: d.unit, precoProprio: !d.priceIsSuggested,
      margemAntes: a.price > 0 ? (a.price - a.unit) / a.price : 0, margemDepois: d.price > 0 ? (d.price - d.unit) / d.price : 0, precoAntes: a.price, precoDepois: d.price })
  }
  return { linhas, calcs: calcs2, produtos: produtos2, mudancas }
}
