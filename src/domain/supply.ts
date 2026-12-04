// Estoque de insumos: o que você compra pronto para montar o produto (chaveiros, copos, LEDs, ímãs...).
import { checar, mensagens, type Falta } from './faltas'
// Dinheiro em centavos inteiros. Quantidade em unidades inteiras.
import { foldText, titleCase } from './texto'
export interface Supply {
  id: string
  name: string
  category: string
  qty: number // em estoque
  min: number // aviso de estoque baixo
  costCents: number // custo de cada unidade
  supplier: string
}
export type SupplyDraft = Omit<Supply, 'id'>
export const MAX_SUPPLIES = 200

export function faltasSupply(d: SupplyDraft): Falta[] {
  const l: Falta[] = []; const e = checar(l)
  e('name', !d.name.trim(), 'Dê um nome ao item.')
  e('name', d.name.trim().length > 60, 'Nome com até 60 letras.')
  e('category', d.category.length > 30, 'Categoria com até 30 letras.')
  e('supplier', d.supplier.length > 60, 'Fornecedor com até 60 letras.')
  e('qty', !Number.isInteger(d.qty) || d.qty < 0 || d.qty > 1_000_000, 'Quantidade em estoque: número inteiro, zero ou mais.')
  e('min', !Number.isInteger(d.min) || d.min < 0 || d.min > 1_000_000, 'Estoque mínimo: número inteiro, zero ou mais.')
  e('cost', !Number.isInteger(d.costCents) || d.costCents < 0 || d.costCents > 10_000_000, 'Custo de cada unidade: zero ou mais.')
  return l
}
export const validateSupply = (d: SupplyDraft): string[] => mensagens(faltasSupply(d))

export const normalizeSupply = (d: SupplyDraft): SupplyDraft => ({ ...d, name: titleCase(d.name), category: titleCase(d.category), supplier: titleCase(d.supplier) })

export function addSupply(list: Supply[], d: SupplyDraft, id: string): Supply[] {
  const e = validateSupply(d)
  if (e.length) throw new Error(e[0])
  if (list.length >= MAX_SUPPLIES) throw new Error(`Limite de ${MAX_SUPPLIES} itens. Exclua algum.`)
  return sortSupplies([...list, { id, ...normalizeSupply(d) }])
}

export const sortSupplies = (l: Supply[]) => [...l].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))

// Entrada (+) ou saída (-) de estoque. Nunca fica abaixo de zero.
export const withQty = (s: Supply, qty: number): Supply => ({ ...s, qty: Math.max(0, Math.min(1_000_000, Math.round(qty))) })
export const isLow = (s: Supply) => s.min > 0 && s.qty <= s.min
export const stockValueCents = (l: Supply[]) => l.reduce((t, s) => t + s.qty * s.costCents, 0)

const isSupply = (x: any): x is Supply =>
  !!x && typeof x.id === 'string' && typeof x.name === 'string' && typeof x.category === 'string' && typeof x.supplier === 'string' &&
  typeof x.qty === 'number' && typeof x.min === 'number' && typeof x.costCents === 'number' && validateSupply(x).length === 0

export function parseSupplies(raw: string | null): Supply[] {
  if (!raw) return []
  try { const d = JSON.parse(raw); return Array.isArray(d) ? sortSupplies(d.filter(isSupply)).slice(0, MAX_SUPPLIES) : [] } catch { return [] }
}

// Baixa de insumos ao registrar uma produção: cada item comprado do produto (argola, copo...) sai do insumo de mesmo nome.
// `itens` é por peça; o total é por peça × peças. Sem insumo com esse nome, o item é avisado e nada sai.
export interface SaidaInsumo { id: string; nome: string; qtd: number; sobra: number }
export function previaInsumos(estoque: Supply[], itens: { nome: string; qtd: number }[], pecas: number) {
  const sai: SaidaInsumo[] = []; const falta: { nome: string; qtd: number }[] = []
  for (const i of itens) {
    const total = Math.ceil(i.qtd * pecas - 1e-9)
    if (!(total > 0)) continue
    const s = estoque.find((x) => foldText(x.name.trim()) === foldText(i.nome.trim()))
    if (!s) { falta.push({ nome: i.nome, qtd: total }); continue }
    const ja = sai.find((x) => x.id === s.id)
    const disponivel = (ja ? ja.sobra : s.qty)
    const n = Math.min(total, disponivel)
    if (n > 0) { if (ja) { ja.qtd += n; ja.sobra -= n } else sai.push({ id: s.id, nome: s.name, qtd: n, sobra: s.qty - n }) }
    if (total > n) falta.push({ nome: s.name, qtd: total - n })
  }
  return { sai, falta }
}

/** Categorias sugeridas para o estoque de insumos (hipótese editável: a pessoa cria as dela com "+"). */
export const CATEGORIAS_ESTOQUE = ['Argolas e chaveiros', 'Ímãs', 'Iluminação (LED)', 'Canecas e copos', 'Parafusos e fixação', 'Embalagem', 'Etiquetas e adesivos', 'Outros'] as const
