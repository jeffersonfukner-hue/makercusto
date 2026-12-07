// Análises (05/12/2026, primeiro bloco): vendas e lucro dos últimos 12 meses, lucro por produto (com lucro por hora de máquina)
// e por canal num período. Conta só pedidos fechados (sem orçamento e cancelado), pela data do pedido. Vendido é sem o frete.
// O lucro do pedido (já sem desconto, taxas, imposto e frete grátis) é dividido entre os itens pelo valor de cada um.
import { totais, type Pedido } from './pedidos'
import { horasPorPeca } from './producao'
import type { Desconto } from './consumo'
import type { Filament } from './filament'
import type { ItemFila } from './fila'
import { foldText, titleCase } from './texto'
import type { Linha } from './trabalhos'
import { groupVersions } from './versions'

export type Periodo = 'mes' | '3m' | '12m'
export const PERIODOS: { value: Periodo; label: string }[] = [{ value: 'mes', label: 'Este mês' }, { value: '3m', label: '3 meses' }, { value: '12m', label: '12 meses' }]

const conta = (p: Pedido) => p.status !== 'cancelado' && p.status !== 'orcamento'
const somaMes = (mes: string, n: number) => { const [a, m] = mes.split('-').map(Number); const d = new Date(Date.UTC(a, m - 1 + n, 1)); return d.toISOString().slice(0, 7) }

/** Primeiro dia do período que termina hoje: este mês, os 3 ou os 12 meses mais recentes (contando o atual). */
export const inicioPeriodo = (p: Periodo, hoje: string) => `${somaMes(hoje.slice(0, 7), p === 'mes' ? 0 : p === '3m' ? -2 : -11)}-01`

export interface Mes { mes: string; pedidos: number; vendido: number; lucro: number }
export function ultimosMeses(l: Pedido[], hoje: string, n = 12): Mes[] {
  const meses = Array.from({ length: n }, (_, i) => somaMes(hoje.slice(0, 7), i - n + 1))
  const m = new Map(meses.map((k) => [k, { mes: k, pedidos: 0, vendido: 0, lucro: 0 }]))
  for (const p of l) {
    const o = conta(p) && m.get(p.data.slice(0, 7)); if (!o) continue
    const t = totais(p); o.pedidos++; o.vendido += t.total - t.freteCobrado; o.lucro += t.lucro
  }
  return meses.map((k) => m.get(k)!)
}

export interface PorProduto { nome: string; pecas: number; vendido: number; lucro: number; margem: number; horas: number | null; lucroHora: number | null }
export function lucroPorProduto(l: Pedido[], de: string, linhas: Linha[]): PorProduto[] {
  const calc = new Map(groupVersions(linhas).map((g) => [foldText(g.latest.name), g.latest]))
  const m = new Map<string, PorProduto & { semHora: boolean }>()
  for (const p of l) {
    if (!conta(p) || p.data < de) continue
    const t = totais(p)
    const bruto = p.itens.reduce((s, i) => s + i.qtd * i.precoCents, 0)
    for (const i of p.itens) {
      const parte = bruto > 0 ? (i.qtd * i.precoCents) / bruto : 1 / p.itens.length
      const k = foldText(i.nome.trim())
      const o = m.get(k) ?? { nome: i.nome.trim(), pecas: 0, vendido: 0, lucro: 0, margem: 0, horas: 0, lucroHora: null, semHora: false }
      o.pecas += i.qtd; o.vendido += (t.subtotal - p.descontoCents + t.cambio) * parte; o.lucro += t.lucro * parte
      const c = calc.get(k); const h = c ? horasPorPeca(c) : 0
      if (h > 0) o.horas = (o.horas ?? 0) + h * i.qtd; else o.semHora = true
      m.set(k, o)
    }
  }
  return [...m.values()].map(({ semHora, ...o }) => {
    const horas = semHora || !o.horas ? null : o.horas
    return { ...o, vendido: Math.round(o.vendido), lucro: Math.round(o.lucro), margem: o.vendido > 0 ? o.lucro / o.vendido : 0, horas, lucroHora: horas ? Math.round(o.lucro / horas) : null }
  }).sort((a, b) => b.lucro - a.lucro)
}

export interface PorCanal { canal: string; pedidos: number; vendido: number; taxas: number; lucro: number; margem: number }
export function lucroPorCanal(l: Pedido[], de: string): PorCanal[] {
  const m = new Map<string, PorCanal>()
  for (const p of l) {
    if (!conta(p) || p.data < de) continue
    const t = totais(p); const k = p.canalNome || 'Sem canal'
    const o = m.get(k) ?? { canal: k, pedidos: 0, vendido: 0, taxas: 0, lucro: 0, margem: 0 }
    o.pedidos++; o.vendido += t.total - t.freteCobrado; o.taxas += t.taxas; o.lucro += t.lucro; m.set(k, o)
  }
  return [...m.values()].map((o) => ({ ...o, margem: o.vendido > 0 ? o.lucro / o.vendido : 0 })).sort((a, b) => b.lucro - a.lucro)
}

/** Frases curtas para o topo: o produto que mais deu lucro, o melhor por hora de máquina e o canal que mais rendeu. */
export function destaques(prod: PorProduto[], canais: PorCanal[]): string[] {
  const out: string[] = []
  if (prod[0] && prod[0].lucro > 0) out.push(`Mais lucro: ${prod[0].nome}`)
  const porHora = prod.filter((x) => x.lucroHora !== null).sort((a, b) => (b.lucroHora as number) - (a.lucroHora as number))[0]
  if (porHora && porHora.nome !== prod[0]?.nome) out.push(`Melhor por hora de máquina: ${porHora.nome}`)
  else if (porHora) out.push(`${porHora.nome} também é o melhor por hora de máquina`)
  if (canais.length > 1 && canais[0].lucro > 0) out.push(`Canal que mais rendeu: ${canais[0].canal}`)
  const negativo = prod.find((x) => x.lucro < 0)
  if (negativo) out.push(`${negativo.nome} deu prejuízo no período: confira o preço`)
  return out
}

// Segundo bloco (05/12/2026): horas de máquina por impressora (da fila de Produção, itens feitos) e consumo por cor
// (o que saiu dos rolos: itens feitos da fila e produções registradas no Painel). Cor e preço vêm do rolo de onde saiu.
export interface PorImpressora { impressora: string; placas: number; pecas: number; horas: number }
export function horasPorImpressora(fila: ItemFila[], de: string): PorImpressora[] {
  const m = new Map<string, PorImpressora>()
  for (const f of fila) {
    if (f.status !== 'feito' || f.dia < de) continue
    const k = f.impressora.trim() || 'Sem impressora'
    const o = m.get(k) ?? { impressora: k, placas: 0, pecas: 0, horas: 0 }
    o.placas += f.impressoes; o.pecas += f.impressoes * f.pecasPorImpressao; o.horas += f.horas * f.impressoes; m.set(k, o)
  }
  return [...m.values()].sort((a, b) => b.horas - a.horas)
}

export interface PorCor { cor: string; g: number; custo: number; rolos: number }
/** `saidas`: o que saiu dos rolos em cada data (AAAA-MM-DD ou data e hora). */
export function consumoPorCor(saidas: { quando: string; descontos: Desconto[] }[], rolos: Filament[], de: string): PorCor[] {
  const porId = new Map(rolos.map((r) => [r.id, r]))
  const m = new Map<string, PorCor & { ids: Set<string> }>()
  for (const s of saidas) {
    if (s.quando.slice(0, 10) < de) continue
    for (const d of s.descontos) {
      const r = porId.get(d.id)
      const cor = r?.color.trim() ? titleCase(r.color.trim()) : 'Rolo apagado'
      const k = foldText(cor)
      const o = m.get(k) ?? { cor, g: 0, custo: 0, rolos: 0, ids: new Set<string>() }
      o.g += d.g; o.ids.add(d.id)
      if (r && r.weightG > 0) o.custo += (d.g * r.priceCents) / r.weightG
      m.set(k, o)
    }
  }
  return [...m.values()].map(({ ids, ...o }) => ({ ...o, custo: Math.round(o.custo), rolos: ids.size })).sort((a, b) => b.g - a.g)
}
export const saidasDaFila = (fila: ItemFila[]) => fila.filter((f) => f.status === 'feito' && f.descontos.length).map((f) => ({ quando: f.dia, descontos: f.descontos }))

// Terceiro bloco (05/12/2026): clientes. Pedido fechado = sem orçamento e cancelado. Cliente é o id do cadastro ou, sem ele, o nome.
export interface ResumoClientes { compraram: number; novos: number; voltaram: number; ticket: number; top: { cliente: string; pedidos: number; vendido: number }[]; sumidos: { cliente: string; ultimo: string; dias: number; vendido: number }[] }
export const DIAS_SUMIDO = 60
export function analiseClientes(l: Pedido[], de: string, hoje: string): ResumoClientes {
  const chave = (p: Pedido) => p.clienteId || `nome:${foldText(p.clienteNome.trim())}`
  const fechados = l.filter(conta).sort((a, b) => a.data.localeCompare(b.data))
  const primeiro = new Map<string, string>(), qtd = new Map<string, number>(), ultimo = new Map<string, string>(), nome = new Map<string, string>(), total = new Map<string, number>()
  for (const p of fechados) {
    const k = chave(p); const t = totais(p)
    if (!primeiro.has(k)) primeiro.set(k, p.data)
    qtd.set(k, (qtd.get(k) ?? 0) + 1); ultimo.set(k, p.data); nome.set(k, p.clienteNome.trim() || 'Sem nome'); total.set(k, (total.get(k) ?? 0) + t.total - t.freteCobrado)
  }
  const doPeriodo = fechados.filter((p) => p.data >= de)
  const top = new Map<string, { cliente: string; pedidos: number; vendido: number }>()
  for (const p of doPeriodo) {
    const k = chave(p); const t = totais(p)
    const o = top.get(k) ?? { cliente: nome.get(k)!, pedidos: 0, vendido: 0 }
    o.pedidos++; o.vendido += t.total - t.freteCobrado; top.set(k, o)
  }
  const ks = [...top.keys()]
  const vendido = [...top.values()].reduce((s, x) => s + x.vendido, 0)
  const dias = (d: string) => Math.round((Date.parse(hoje) - Date.parse(d)) / 86_400_000)
  return {
    compraram: ks.length,
    novos: ks.filter((k) => primeiro.get(k)! >= de).length,
    voltaram: ks.filter((k) => (qtd.get(k) ?? 0) > 1).length, // já compraram mais de uma vez (contando antes do período)
    ticket: doPeriodo.length ? Math.round(vendido / doPeriodo.length) : 0,
    top: [...top.values()].sort((a, b) => b.vendido - a.vendido).slice(0, 5),
    sumidos: [...ultimo.entries()].map(([k, u]) => ({ cliente: nome.get(k)!, ultimo: u, dias: dias(u), vendido: total.get(k)! }))
      .filter((x) => x.dias > DIAS_SUMIDO).sort((a, b) => b.vendido - a.vendido).slice(0, 8),
  }
}

// Painel de marketplaces (fase 1, 07/12/2026, docs/PLANO_MARKETPLACE.md): os mesmos números das Análises, só que de um canal.
// Reaproveita ultimosMeses, lucroPorProduto e lucroPorCanal com os pedidos do canal (mudou a conta lá, muda aqui).
export const SEM_CANAL = 'Sem canal'
const chaveCanal = (nome: string) => foldText(nome.trim() || SEM_CANAL)
/** Pedidos de um canal, pelo nome gravado no pedido (pedido antigo sem canal entra em "Sem canal"). */
export const pedidosDoCanal = (l: Pedido[], canal: string) => l.filter((p) => chaveCanal(p.canalNome) === chaveCanal(canal))
/** Nomes dos botões: os canais cadastrados e os que aparecem em pedidos (sem repetir), na ordem do cadastro. */
export function canaisDoPainel(cadastrados: string[], l: Pedido[]): string[] {
  const vistos = new Set<string>(); const out: string[] = []
  for (const n of [...cadastrados, ...l.filter(conta).map((p) => p.canalNome.trim() || SEM_CANAL)]) {
    const k = chaveCanal(n); if (!vistos.has(k)) { vistos.add(k); out.push(n.trim() || SEM_CANAL) }
  }
  return out
}
export interface ResumoCanal { pedidos: number; vendido: number; taxas: number; lucro: number; margem: number; ticket: number }
/** Números grandes do canal no período (tudo zero quando não vendeu). */
export function resumoCanal(l: Pedido[], de: string): ResumoCanal {
  const r = lucroPorCanal(l, de).reduce((s, c) => ({ pedidos: s.pedidos + c.pedidos, vendido: s.vendido + c.vendido, taxas: s.taxas + c.taxas, lucro: s.lucro + c.lucro }), { pedidos: 0, vendido: 0, taxas: 0, lucro: 0 })
  return { ...r, margem: r.vendido > 0 ? r.lucro / r.vendido : 0, ticket: r.pedidos ? Math.round(r.vendido / r.pedidos) : 0 }
}
