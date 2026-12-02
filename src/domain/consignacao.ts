// Consignação: você deixa peças prontas numa loja; elas continuam suas até o acerto. No acerto, a loja informa o que vendeu
// (você recebe o preço menos a comissão da loja) e o que devolve (volta ao estoque de produtos prontos).
// A loja é um canal do tipo "loja" (a comissão está na regra do canal). Cada acerto com venda vira um pedido entregue,
// para a venda da loja entrar nos relatórios por canal como as outras.
import { checar, mensagens, type Falta } from './faltas'
import { recebeItem, taxasPedido, type Canal, type Imposto } from './canais'
import { titleCase } from './texto'
import type { PedidoDraft } from './pedidos'

export interface ItemConsig { nome: string; qtd: number; precoCents: number; custoCents: number; vendidas: number; devolvidas: number }
export interface Lancamento { vendidas: number; devolvidas: number }
export interface Acerto { data: string; itens: (Lancamento & { nome: string })[]; recebidoCents: number }
export interface Consignacao {
  id: string; numero: number; canalId: string; canalNome: string
  data: string; acertoEm: string // entrega na loja e próximo acerto combinado (AAAA-MM-DD)
  status: 'aberta' | 'encerrada'
  itens: ItemConsig[]; acertos: Acerto[]; obs: string
}
export type ConsignacaoDraft = Omit<Consignacao, 'id'>
export const MAX_CONSIGNACOES = 500
export const DIAS_ACERTO = 30 // prazo comum de acerto
export const DIAS_PARADA = 60 // peça na loja há mais tempo que isso merece atenção

const ehData = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s))
export const somaDias = (iso: string, dias: number) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + dias); return d.toISOString().slice(0, 10) }
export const naLoja = (i: ItemConsig) => i.qtd - i.vendidas - i.devolvidas

export function faltasConsig(d: ConsignacaoDraft): Falta[] {
  const l: Falta[] = []; const e = checar(l)
  e('loja', !d.canalNome.trim(), 'Escolha a loja.')
  e('data', !ehData(d.data), 'Informe o dia em que deixou as peças.')
  e('acerto', !ehData(d.acertoEm) || (ehData(d.data) && d.acertoEm < d.data), 'A data do acerto não pode ser antes da entrega.')
  e('itens', !d.itens.length, 'Inclua pelo menos uma peça.')
  d.itens.forEach((i, n) => {
    e(`item-${n}-nome`, !i.nome.trim(), `Peça ${n + 1}: escolha o produto pronto.`)
    e(`item-${n}-qtd`, !Number.isInteger(i.qtd) || i.qtd < 1 || i.qtd > 100_000, `Peça ${n + 1}: quantidade inteira, 1 ou mais.`)
    e(`item-${n}-preco`, !Number.isInteger(i.precoCents) || i.precoCents < 0 || i.precoCents > 100_000_000, `Peça ${n + 1}: preço na loja, zero ou mais.`)
    e(`item-${n}-qtd`, Number.isInteger(i.vendidas) && Number.isInteger(i.devolvidas) && (i.vendidas < 0 || i.devolvidas < 0 || naLoja(i) < 0), `Peça ${n + 1}: vendidas e devolvidas passam do que foi deixado.`)
  })
  e('obs', d.obs.length > 300, 'Observações com até 300 letras.')
  return l
}
export const validarConsig = (d: ConsignacaoDraft) => mensagens(faltasConsig(d))
export const normalizarConsig = (d: ConsignacaoDraft): ConsignacaoDraft => ({ ...d, obs: d.obs.trim(), itens: d.itens.map((i) => ({ ...i, nome: titleCase(i.nome.trim()) })) })
export const proximoNumeroConsig = (l: Pick<Consignacao, 'numero'>[]) => l.reduce((m, c) => Math.max(m, c.numero), 0) + 1
export const ordenarConsig = (l: Consignacao[]) => [...l].sort((a, b) => (a.status === b.status ? a.acertoEm.localeCompare(b.acertoEm) || a.numero - b.numero : a.status === 'aberta' ? -1 : 1))
export function addConsig(l: Consignacao[], d: ConsignacaoDraft, id: string): Consignacao[] {
  const e = validarConsig(d)
  if (e.length) throw new Error(e[0])
  if (l.length >= MAX_CONSIGNACOES) throw new Error(`Limite de ${MAX_CONSIGNACOES} remessas.`)
  return ordenarConsig([...l, { id, ...normalizarConsig(d) }])
}

/** Situação de uma remessa: peças e valor (preço de venda) ainda na loja, vendido e recebido até agora. */
export function situacao(c: Consignacao) {
  return {
    pecasNaLoja: c.itens.reduce((t, i) => t + naLoja(i), 0),
    valorNaLoja: c.itens.reduce((t, i) => t + naLoja(i) * i.precoCents, 0),
    custoNaLoja: c.itens.reduce((t, i) => t + naLoja(i) * i.custoCents, 0),
    vendidas: c.itens.reduce((t, i) => t + i.vendidas, 0),
    recebido: c.acertos.reduce((t, a) => t + a.recebidoCents, 0),
  }
}
export const acertoVencido = (c: Consignacao, hoje: string) => c.status === 'aberta' && c.acertoEm < hoje
export const diasNaLoja = (c: Consignacao, hoje: string) => Math.round((Date.parse(hoje) - Date.parse(c.data)) / 86_400_000)
export const parada = (c: Consignacao, hoje: string) => c.status === 'aberta' && situacao(c).pecasNaLoja > 0 && diasNaLoja(c, hoje) > DIAS_PARADA

/** Prévia do acerto: confere os números, quanto você recebe (preço menos a comissão da loja), o que volta e o que fica. */
export function previaAcerto(c: Consignacao, canal: Canal | undefined, lanc: Lancamento[], imp?: Imposto) {
  const erros: string[] = []
  c.itens.forEach((i, n) => {
    const x = lanc[n] ?? { vendidas: 0, devolvidas: 0 }
    if (!Number.isInteger(x.vendidas) || !Number.isInteger(x.devolvidas) || x.vendidas < 0 || x.devolvidas < 0) erros.push(`${i.nome}: use números inteiros, zero ou mais.`)
    else if (x.vendidas + x.devolvidas > naLoja(i)) erros.push(`${i.nome}: só há ${naLoja(i)} na loja.`)
  })
  const ok = !erros.length
  const vendas = ok ? c.itens.reduce((t, i, n) => t + (lanc[n]?.vendidas ?? 0) * i.precoCents, 0) : 0
  const recebe = ok ? c.itens.reduce((t, i, n) => t + (lanc[n]?.vendidas ?? 0) * (canal ? recebeItem(canal, i.precoCents, imp) : i.precoCents), 0) : 0
  const devolve = ok ? c.itens.flatMap((i, n) => ((lanc[n]?.devolvidas ?? 0) > 0 ? [{ nome: i.nome, qtd: lanc[n].devolvidas }] : [])) : []
  const fica = ok ? c.itens.reduce((t, i, n) => t + naLoja(i) - (lanc[n]?.vendidas ?? 0) - (lanc[n]?.devolvidas ?? 0), 0) : 0
  return { erros, vendas, recebe, comissao: vendas - recebe, devolve, fica, nada: ok && vendas === 0 && !devolve.length }
}

/** Remessa depois do acerto: contadores atualizados, acerto registrado, próximo acerto (ou encerrada se não sobrou nada). */
export function aplicarAcerto(c: Consignacao, lanc: Lancamento[], data: string, recebidoCents: number, proximo = somaDias(data, DIAS_ACERTO)): Consignacao {
  const itens = c.itens.map((i, n) => ({ ...i, vendidas: i.vendidas + (lanc[n]?.vendidas ?? 0), devolvidas: i.devolvidas + (lanc[n]?.devolvidas ?? 0) }))
  const acabou = itens.every((i) => naLoja(i) === 0)
  return {
    ...c, itens, status: acabou ? 'encerrada' : 'aberta', acertoEm: acabou ? data : proximo,
    acertos: [...c.acertos, { data, recebidoCents, itens: c.itens.map((i, n) => ({ nome: i.nome, vendidas: lanc[n]?.vendidas ?? 0, devolvidas: lanc[n]?.devolvidas ?? 0 })) }],
  }
}

/** Pedido entregue com o que a loja vendeu: a comissão da loja entra como taxa do canal. */
export function pedidoDoAcerto(c: Consignacao, canal: Canal | undefined, lanc: Lancamento[], numero: number, data: string, imp?: Imposto): PedidoDraft | null {
  const itens = c.itens.flatMap((i, n) => ((lanc[n]?.vendidas ?? 0) > 0 ? [{ nome: i.nome, qtd: lanc[n].vendidas, precoCents: i.precoCents, custoCents: i.custoCents }] : []))
  if (!itens.length) return null
  const vendas = itens.reduce((t, i) => t + i.qtd * i.precoCents, 0)
  const tx = taxasPedido(canal, itens, vendas, imp)
  return {
    numero, clienteId: '', clienteNome: c.canalNome, data, entrega: data, status: 'entregue', itens, descontoCents: 0, freteCents: 0, freteGratis: false, moeda: '', valorMoedaCents: 0, cotacao: 0, valorFinalCents: 0, contaFinId: '',
    recebidoCents: vendas, obs: `Acerto da consignação #${c.numero}.`, baixas: [],
    canalId: c.canalId, canalNome: c.canalNome, origem: '', taxaCents: tx.taxa, impostoCents: tx.imposto,
  }
}

const ehItem = (i: any) => i && typeof i.nome === 'string' && ['qtd', 'precoCents', 'custoCents', 'vendidas', 'devolvidas'].every((k) => typeof i[k] === 'number')
const ehConsig = (x: any): x is Consignacao => !!x && typeof x.id === 'string' && typeof x.numero === 'number' && Array.isArray(x.itens) && x.itens.every(ehItem) &&
  Array.isArray(x.acertos) && (x.status === 'aberta' || x.status === 'encerrada') && validarConsig(x).length === 0
export function parseConsig(raw: string | null): Consignacao[] {
  try { const d = JSON.parse(raw ?? '[]'); return Array.isArray(d) ? ordenarConsig(d.filter(ehConsig)).slice(0, MAX_CONSIGNACOES) : [] } catch { return [] }
}
