// Produção por impressora (docs/PLANO_PRODUTO.md, fase 5). Pedido do dono em 04/12/2026: duas impressoras (Kobra X A1 e A2),
// um rolo de cada cor, e a necessidade de dividir o trabalho para nenhuma máquina ficar parada.
// - Cada item da fila é uma ou mais impressões (placas) de uma parte de um produto, numa impressora, num dia.
// - "O que falta imprimir" sai dos pedidos em aberto: peças de cada parte = quantidade do pedido × peças por produto.
// - Aviso de cor: no mesmo dia, duas impressoras com a mesma cor e menos rolos do que impressoras; e filamento que não dá.
// - "Imprimi": desconta os rolos e o custo usa a impressora que de fato imprimiu.
// Gramas por impressão incluem purga e torre. Dinheiro em centavos.
import { checar, mensagens, type Falta } from './faltas'
import { foldText, titleCase } from './texto'
import { lineGrams, type SavedProduct } from './product'
import type { Linha } from './trabalhos'
import type { Pedido } from './pedidos'
import type { Filament } from './filament'
import { candidatos, type Desconto } from './consumo'
import { groupVersions } from './versions'

export type StatusFila = 'fila' | 'imprimindo' | 'feito'
export const STATUS_FILA: { value: StatusFila; label: string }[] = [{ value: 'fila', label: 'Na fila' }, { value: 'imprimindo', label: 'Imprimindo' }, { value: 'feito', label: 'Feito' }]
export interface CorG { cor: string; g: number }
export interface ItemFila {
  id: string
  impressoraId: string; impressora: string // nome guardado, para o histórico não depender do cadastro
  dia: string // AAAA-MM-DD
  produto: string; parte: string
  impressoes: number // quantas vezes a placa vai ser impressa
  pecasPorImpressao: number
  horas: number // tempo de UMA impressão
  cores: CorG[] // gramas de UMA impressão, por cor (com purga e torre)
  pedido: number // número do pedido (0 = sem pedido, para estoque)
  status: StatusFila
  descontos: Desconto[] // o que saiu dos rolos no "Imprimi" (para desfazer)
}
export type ItemFilaDraft = Omit<ItemFila, 'id'>
export const MAX_FILA = 500

const ehData = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s))
export function faltasFila(d: ItemFilaDraft): Falta[] {
  const l: Falta[] = []; const e = checar(l)
  e('impressora', !d.impressoraId || !d.impressora.trim(), 'Escolha a impressora.')
  e('dia', !ehData(d.dia), 'Escolha o dia.')
  e('produto', !d.produto.trim() || d.produto.length > 120, 'Escolha o produto.')
  e('parte', !d.parte.trim() || d.parte.length > 60, 'Escolha a parte.')
  e('impressoes', !(Number.isInteger(d.impressoes) && d.impressoes >= 1 && d.impressoes <= 999), 'Impressões: número inteiro de 1 a 999.')
  e('pedido', !(Number.isInteger(d.pedido) && d.pedido >= 0), 'Pedido inválido.')
  return l
}
export const validarFila = (d: ItemFilaDraft) => mensagens(faltasFila(d))
export const normalizarFila = (d: ItemFilaDraft): ItemFilaDraft => ({ ...d, produto: d.produto.trim(), parte: titleCase(d.parte.trim()), impressora: d.impressora.trim() })
const ordenar = (l: ItemFila[]) => [...l].sort((a, b) => a.dia.localeCompare(b.dia) || a.impressora.localeCompare(b.impressora, 'pt-BR') || a.produto.localeCompare(b.produto, 'pt-BR'))
export function addFila(l: ItemFila[], d: ItemFilaDraft, id: string): ItemFila[] {
  const e = validarFila(d)
  if (e.length) throw new Error(e[0])
  if (l.length >= MAX_FILA) throw new Error(`Limite de ${MAX_FILA} itens na fila. Exclua os feitos antigos.`)
  return ordenar([...l, { id, ...normalizarFila(d) }])
}
const ehItem = (x: any): x is ItemFila => !!x && typeof x.id === 'string' && Array.isArray(x.cores) && Array.isArray(x.descontos) &&
  ['fila', 'imprimindo', 'feito'].includes(x.status) && typeof x.horas === 'number' && typeof x.pecasPorImpressao === 'number' && validarFila(x).length === 0
export function parseFila(raw: string | null): ItemFila[] {
  try { const d = JSON.parse(raw ?? '[]'); return Array.isArray(d) ? ordenar(d.filter(ehItem)).slice(0, MAX_FILA) : [] } catch { return [] }
}

/** Uma parte imprimível de um produto, com o que uma impressão gasta. */
export interface ParteImprimivel { produto: string; parte: string; horas: number; pecasPorImpressao: number; porProduto: number; cores: CorG[]; aCalcular: boolean }

/** Partes do produto (versão mais nova). Impressão única (Calculadora) vira uma parte com o nome do próprio produto. */
export function partesDoProduto(nome: string, produtos: SavedProduct[], linhas: Linha[]): ParteImprimivel[] {
  const k = foldText(nome.trim())
  const linha = linhas.find((l) => foldText(l.name.trim()) === k) // linhas vêm da mais nova para a mais antiga
  if (!linha) return []
  const p = linha.origem === 'produto' ? produtos.find((x) => x.id === linha.id) : undefined
  if (p) {
    return p.input.parts.map((pt) => {
      const porCor = new Map<string, CorG>()
      for (const l of pt.lines) { const c = l.color.trim(); const kk = foldText(c); const o = porCor.get(kk); if (o) o.g += lineGrams(l); else porCor.set(kk, { cor: c, g: lineGrams(l) }) }
      const cores = [...porCor.values()].filter((c) => c.g > 0)
      return { produto: linha.name, parte: pt.name.trim(), horas: pt.hours, pecasPorImpressao: pt.piecesPerPrint, porProduto: pt.perProduct, cores, aCalcular: !(pt.hours > 0) && !cores.length }
    })
  }
  // Calculadora: um lote de `pieces` peças em `hours`; cores em gramas por peça.
  const pecas = Math.max(1, linha.pieces)
  return [{ produto: linha.name, parte: linha.name, horas: linha.hours, pecasPorImpressao: pecas, porProduto: 1, cores: linha.cores.filter((c) => c.g > 0).map((c) => ({ cor: c.cor, g: c.g * pecas })), aCalcular: false }]
}

/** Produtos que dá para pôr na fila (versão mais nova de cada nome). */
export const produtosDaFila = (linhas: Linha[]) => groupVersions(linhas).map((g) => g.latest.name)

export interface FaltaImprimir { pedido: number; cliente: string; entrega: string; produto: string; parte: ParteImprimivel; precisa: number; naFila: number; feitas: number; falta: number }
const ABERTOS = new Set(['confirmado', 'producao']) // orçamento ainda não foi fechado: não entra na produção
/** O que falta imprimir para os pedidos confirmados e em produção, por parte. */
export function faltaImprimir(pedidos: Pedido[], fila: ItemFila[], produtos: SavedProduct[], linhas: Linha[]): FaltaImprimir[] {
  const out: FaltaImprimir[] = []
  for (const ped of pedidos) {
    if (!ABERTOS.has(ped.status)) continue
    for (const it of ped.itens) {
      for (const pt of partesDoProduto(it.nome, produtos, linhas)) {
        const precisa = it.qtd * pt.porProduto
        const doItem = fila.filter((f) => f.pedido === ped.numero && foldText(f.produto) === foldText(pt.produto) && foldText(f.parte) === foldText(pt.parte))
        const pecas = (l: ItemFila[]) => l.reduce((t, f) => t + f.impressoes * f.pecasPorImpressao, 0)
        const feitas = pecas(doItem.filter((f) => f.status === 'feito'))
        const naFila = pecas(doItem.filter((f) => f.status !== 'feito'))
        const falta = Math.max(0, precisa - feitas - naFila)
        if (falta > 0) out.push({ pedido: ped.numero, cliente: ped.clienteNome, entrega: ped.entrega, produto: pt.produto, parte: pt, precisa, naFila, feitas, falta })
      }
    }
  }
  return out.sort((a, b) => (a.entrega || '9999').localeCompare(b.entrega || '9999') || a.pedido - b.pedido)
}
/** Impressões (placas) para cobrir as peças que faltam. */
export const impressoesPara = (pecas: number, pecasPorImpressao: number) => Math.max(1, Math.ceil(pecas / Math.max(1, pecasPorImpressao)))

export interface AvisoCor { dia: string; cor: string; tipo: 'disputa' | 'falta'; texto: string }
/**
 * Avisos do dia: a mesma cor em impressoras diferentes com menos rolos do que impressoras (as duas não imprimem ao mesmo tempo),
 * e gramas da fila maiores do que o que resta nos rolos daquela cor. Só conta o que ainda não foi feito.
 */
export function avisosDeCor(fila: ItemFila[], rolos: Filament[]): AvisoCor[] {
  const out: AvisoCor[] = []
  const dias = [...new Set(fila.filter((f) => f.status !== 'feito').map((f) => f.dia))].sort()
  for (const dia of dias) {
    const doDia = fila.filter((f) => f.dia === dia && f.status !== 'feito')
    const porCor = new Map<string, { cor: string; impressoras: Set<string>; g: number }>()
    for (const f of doDia) for (const c of f.cores) {
      const k = foldText(c.cor.trim()); if (!k) continue
      const o = porCor.get(k) ?? { cor: titleCase(c.cor.trim()), impressoras: new Set<string>(), g: 0 }
      o.impressoras.add(f.impressora); o.g += c.g * f.impressoes; porCor.set(k, o)
    }
    for (const o of porCor.values()) {
      const rs = candidatos(rolos, o.cor)
      const resta = rs.reduce((t, r) => t + Math.max(0, r.weightG - (r.usedG ?? 0)), 0)
      if (o.impressoras.size > 1 && rs.length < o.impressoras.size) {
        out.push({ dia, cor: o.cor, tipo: 'disputa', texto: `${o.cor}: ${[...o.impressoras].join(' e ')} usam essa cor e você tem ${rs.length === 0 ? 'nenhum rolo' : rs.length === 1 ? '1 rolo' : `${rs.length} rolos`}. Uma espera a outra.` })
      }
      if (o.g > resta + 0.5) out.push({ dia, cor: o.cor, tipo: 'falta', texto: `${o.cor}: a fila do dia gasta ${Math.round(o.g)} g e restam ${Math.round(resta)} g nos rolos.` })
    }
  }
  return out
}

/** Gramas por cor de um item inteiro (todas as impressões), para descontar dos rolos. Sem cor informada não desconta (não dá para saber o rolo). */
export const usosDoItem = (f: ItemFila) => f.cores.filter((c) => c.cor.trim()).map((c) => ({ cor: c.cor, g: c.g * f.impressoes }))
/** Horas de máquina do item inteiro. */
export const horasDoItem = (f: ItemFila) => f.horas * f.impressoes

/** Energia e desgaste do item na impressora que imprimiu (tarifa em R$/kWh; preço da impressora em centavos). */
export function custoMaquina(f: ItemFila, impressora: { watts: number; priceCents: number; lifetimeHours: number } | undefined, tarifa: number): { energia: number; desgaste: number } | null {
  if (!impressora || !(impressora.lifetimeHours > 0)) return null
  const h = horasDoItem(f)
  return { energia: Math.round((impressora.watts / 1000) * h * tarifa * 100), desgaste: Math.round((impressora.priceCents / impressora.lifetimeHours) * h) }
}
