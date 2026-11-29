// Estoque de produtos prontos: peças já impressas, esperando venda (ex.: 40 chaveiros de Nossa Senhora).
// Separado do estoque de insumos (o que se compra para montar). Entra pela produção registrada, sai pelo pedido.
import { checar, mensagens, type Falta } from './faltas'
import { foldText, titleCase } from './texto'

export interface Pronto { id: string; nome: string; qtd: number; minimo: number; custoCents: number; precoCents: number }
export type ProntoDraft = Omit<Pronto, 'id'>
export const MAX_PRONTOS = 300

export function faltasPronto(d: ProntoDraft): Falta[] {
  const l: Falta[] = []; const e = checar(l)
  e('nome', !d.nome.trim(), 'Dê o nome do produto.')
  e('nome', d.nome.trim().length > 60, 'Nome com até 60 letras.')
  e('qtd', !Number.isInteger(d.qtd) || d.qtd < 0 || d.qtd > 1_000_000, 'Quantidade: número inteiro, zero ou mais.')
  e('minimo', !Number.isInteger(d.minimo) || d.minimo < 0 || d.minimo > 1_000_000, 'Avisar em: número inteiro, zero ou mais.')
  e('custo', !Number.isInteger(d.custoCents) || d.custoCents < 0 || d.custoCents > 100_000_000, 'Custo de cada: zero ou mais.')
  e('preco', !Number.isInteger(d.precoCents) || d.precoCents < 0 || d.precoCents > 100_000_000, 'Preço de venda: zero ou mais.')
  return l
}
export const validarPronto = (d: ProntoDraft) => mensagens(faltasPronto(d))
export const normalizarPronto = (d: ProntoDraft): ProntoDraft => ({ ...d, nome: titleCase(d.nome.trim()) })
export const ordenarProntos = (l: Pronto[]) => [...l].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
export const mesmoNome = (a: string, b: string) => foldText(a.trim()) === foldText(b.trim())
export const acharPronto = (l: Pronto[], nome: string) => l.find((p) => mesmoNome(p.nome, nome))

export function addPronto(l: Pronto[], d: ProntoDraft, id: string): Pronto[] {
  const e = validarPronto(d)
  if (e.length) throw new Error(e[0])
  if (l.length >= MAX_PRONTOS) throw new Error(`Limite de ${MAX_PRONTOS} produtos. Exclua algum.`)
  if (acharPronto(l, d.nome)) throw new Error('Esse produto já está no estoque. Use +1 ou +10 na lista.')
  return ordenarProntos([...l, { id, ...normalizarPronto(d) }])
}

export const comQtd = (p: Pronto, qtd: number): Pronto => ({ ...p, qtd: Math.max(0, Math.min(1_000_000, Math.round(qtd))) })
export const baixo = (p: Pronto) => p.minimo > 0 && p.qtd <= p.minimo
export const valorCusto = (l: Pronto[]) => l.reduce((t, p) => t + p.qtd * p.custoCents, 0)
export const valorVenda = (l: Pronto[]) => l.reduce((t, p) => t + p.qtd * p.precoCents, 0)

const ehPronto = (x: any): x is Pronto => !!x && typeof x.id === 'string' && typeof x.nome === 'string' && validarPronto(x).length === 0
export function parseProntos(raw: string | null): Pronto[] {
  try { const d = JSON.parse(raw ?? '[]'); return Array.isArray(d) ? ordenarProntos(d.filter(ehPronto)).slice(0, MAX_PRONTOS) : [] } catch { return [] }
}
