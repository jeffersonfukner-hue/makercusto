import { calculateProduct, lineGrams, type ColorLine, type ProductInput } from './product'
import type { FichaImpressao } from './fichaImpressao'
import { checar, mensagens, type Falta } from './faltas'
// Cálculo puro. Valores monetários em centavos inteiros; arredonda cada componente uma vez.
// Item comprado pronto (argola, corrente, copo): custo por peça, fora da taxa de falhas. Usado pela Calculadora e pelo Produto.
export interface Bought { name: string; price: number; qty: number } // price em R$ por unidade
export const boughtCost = (l: Bought[] = []) => l.reduce((s, b) => s + Math.round(toCents(b.price) * b.qty), 0)
// Campos dos itens comprados: `item-N-name`, `item-N-price`, `item-N-qty` (N começa em 0), iguais aos ids de SecaoItens.
export function faltasItens(l: Bought[] = []): Falta[] {
  const out: Falta[] = []; const e = checar(out)
  l.forEach((b, n) => {
    e(`item-${n}-name`, !b.name.trim(), `Item comprado ${n + 1}: dê um nome.`)
    e(`item-${n}-price`, !(b.price >= 0), `Item comprado ${n + 1}: preço deve ser zero ou mais.`)
    e(`item-${n}-qty`, !Number.isInteger(b.qty) || b.qty < 1, `Item comprado ${n + 1}: quantidade deve ser um número inteiro, 1 ou mais.`)
  })
  return out
}
export const validateBought = (l: Bought[] = []): string[] => mensagens(faltasItens(l))

export interface CostInput {
  grams: number; pricePerKg: number; // R$/kg
  hours: number; watts: number; tariff: number; // R$/kWh
  printerPrice: number; lifetimeHours: number;
  laborMinutes: number; laborRate: number; // R$/h
  failurePct: number; quantity: number; marginPct: number;
  soldPrice?: number; // R$ por peça, opcional
  bought?: Bought[]; // itens comprados por peça (opcional)
  // Avançado: material do lote por cor, com peça, purga e torre separadas (como o fatiador mostra). Sem isso, vale grams × pricePerKg.
  lines?: ColorLine[]
  ficha?: FichaImpressao // 13/12: como imprimir (do G-code importado); não entra no custo
}
/** Total e preço médio do material quando ele vem por cor (para o modo Básico e os totais da tela). */
export function resumoLinhas(l: ColorLine[]): { grams: number; pricePerKg: number; model: number; waste: number } {
  const grams = l.reduce((s, x) => s + lineGrams(x), 0)
  const custo = l.reduce((s, x) => s + lineGrams(x) * x.pricePerKg, 0)
  const model = l.reduce((s, x) => s + x.modelG, 0)
  return { grams, pricePerKg: grams > 0 ? Math.round((custo / grams) * 100) / 100 : l[0]?.pricePerKg ?? 0, model, waste: grams - model }
}

export interface CostResult {
  parts: { material: number; waste?: number; energy: number; machine: number; labor: number; failure: number; bought?: number };
  grams?: { model: number; waste: number }; // do lote, quando o material vem com purga e torre
  wastePct?: number;
  total: number; unit: number; suggestedPrice: number;
  price: number; priceIsSuggested: boolean;
  profitPerUnit: number; margin: number; markup: number; profitPerHour: number;
}

// Adaptador: entrada da Calculadora (um lote) vira um produto de uma parte. O tempo de trabalho do lote é dividido pelas peças.
export const calcParaProduto = (i: CostInput): ProductInput => ({
  parts: [{ name: NOME_LOTE, hours: i.hours, piecesPerPrint: i.quantity, perProduct: 1,
    lines: i.lines?.length ? i.lines : [{ color: '', pricePerKg: i.pricePerKg, modelG: i.grams, flushedG: 0, towerG: 0 }] }],
  bought: i.bought ?? [], watts: i.watts, tariff: i.tariff, printerPrice: i.printerPrice, lifetimeHours: i.lifetimeHours,
  laborMinutes: i.laborMinutes / i.quantity, laborRate: i.laborRate, failurePct: i.failurePct, marginPct: i.marginPct, soldPrice: i.soldPrice,
})

// Caminho de volta: produto salvo pela Calculadora (uma parte "Lote", uma cor, sem purga nem torre) volta a ser uma entrada de lote.
// Devolve null se o produto tem outra forma (várias partes, cores, purga...), que só a tela Produto sabe editar.
export const NOME_LOTE = 'Lote'
export function produtoParaCalc(p: ProductInput): CostInput | null {
  if (p.parts.length !== 1) return null
  const [part] = p.parts
  if (part.name !== NOME_LOTE || part.perProduct !== 1 || !part.lines.length) return null
  const [l] = part.lines
  // Uma cor só, sem purga nem torre: lote simples (Básico). Senão, o lote volta com as cores (Avançado).
  const simples = part.lines.length === 1 && l.flushedG === 0 && l.towerG === 0
  const r = resumoLinhas(part.lines)
  const q = part.piecesPerPrint
  return {
    ...(simples ? { grams: l.modelG, pricePerKg: l.pricePerKg } : { grams: r.grams, pricePerKg: r.pricePerKg, lines: part.lines.map((x) => ({ ...x })) }), hours: part.hours, watts: p.watts, tariff: p.tariff, printerPrice: p.printerPrice, lifetimeHours: p.lifetimeHours,
    laborMinutes: Math.round(p.laborMinutes * q * 1e6) / 1e6, laborRate: p.laborRate, failurePct: p.failurePct, quantity: q, marginPct: p.marginPct,
    soldPrice: p.soldPrice, bought: p.bought,
  }
}

export const toCents = (reais: number) => Math.round(reais * 100);

// Cada problema traz a chave do campo da Calculadora (a mesma de CostInput), para a tela levar até ele.
export function faltasCusto(i: CostInput): Falta[] {
  const l: Falta[] = []; const e = checar(l)
  const nonNeg: [keyof CostInput, string][] = [
    ['grams', 'Peso'], ['pricePerKg', 'Preço do filamento'], ['watts', 'Potência'], ['tariff', 'Tarifa'],
    ['printerPrice', 'Preço da impressora'], ['laborMinutes', 'Tempo de trabalho'], ['laborRate', 'Valor da hora'],
  ]
  for (const [k, label] of nonNeg) e(k, !(Number(i[k]) >= 0), Number.isNaN(Number(i[k])) ? `Preencha: ${label}.` : `${label} deve ser zero ou mais.`)
  e('hours', !(i.hours > 0), 'Tempo de impressão deve ser maior que zero.')
  e('lifetimeHours', !(i.lifetimeHours > 0), 'Vida útil da impressora deve ser maior que zero.')
  e('failurePct', !(i.failurePct >= 0 && i.failurePct < 100), 'Falhas deve ficar entre 0 e 99%.')
  e('marginPct', !(i.marginPct >= 0 && i.marginPct < 100), 'Margem deve ficar entre 0 e 99%.')
  e('quantity', !Number.isInteger(i.quantity) || i.quantity < 1, 'Quantidade deve ser um número inteiro, 1 ou mais.')
  e('soldPrice', i.soldPrice !== undefined && !(i.soldPrice > 0), 'Preço praticado deve ser maior que zero.')
  // Material por cor: os ids são os da tela (cor-N-price, cor-N-model...). Peso total igual a zero cai em "grams".
  ;(i.lines ?? []).forEach((x, n) => {
    const c = `Cor ${n + 1}${x.color.trim() ? ` (${x.color.trim()})` : ''}`
    e(`cor-${n}-price`, !(x.pricePerKg >= 0), `${c}: informe o preço do filamento em R$/kg.`)
    e(`cor-${n}-model`, ![x.modelG, x.flushedG, x.towerG].every((g) => g >= 0), `${c}: os pesos devem ser zero ou mais.`)
  })
  return [...l, ...faltasItens(i.bought)]
}
export const validate = (i: CostInput): string[] => mensagens(faltasCusto(i))

// Motor único: a Calculadora é um produto de uma parte só. O lote vira uma impressão com `quantity` peças,
// e cada peça é um produto. Todo o cálculo de custo está em product.ts.
export function calculateCost(i: CostInput): CostResult {
  const errors = validate(i)
  if (errors.length) throw new Error(errors.join(' '))
  const p = calculateProduct(calcParaProduto(i))
  const part = p.parts[0]
  const q = i.quantity
  return {
    // Valores do lote inteiro, na mesma conta de antes (cada peça × quantidade).
    parts: { material: part.material * q, ...(part.waste ? { waste: part.waste * q } : {}), energy: part.energy * q, machine: part.machine * q, labor: p.labor * q, failure: p.failure * q, ...(p.bought ? { bought: p.bought * q } : {}) },
    total: p.total * q, unit: p.total, suggestedPrice: p.suggestedPrice,
    price: p.price, priceIsSuggested: p.priceIsSuggested, profitPerUnit: p.profit,
    margin: p.margin, markup: p.markup, profitPerHour: r0((p.profit * q) / i.hours),
    ...(i.lines?.length ? { grams: { model: p.grams.model * q, waste: p.grams.waste * q }, wastePct: p.wastePct } : {}),
  }
}
const r0 = Math.round
