// Contas e cartões (Financeiro, plano Pro). Aprovado pelo dono em 02/12/2026: controlar conta e cartão da empresa centavo por centavo.
// - Conta (banco): saldo inicial numa data; o saldo de hoje = inicial + entradas − saídas registradas desde essa data.
// - Cartão: da empresa ou de um sócio. Guarda só banco, bandeira e os 4 últimos números (nunca o número inteiro).
//   Com o dia de fechamento e o de vencimento, o app sabe em qual fatura cai cada compra.
// - Entradas: recebimentos de pedidos na conta e aportes em dinheiro. Saídas: despesas, retiradas e devoluções pagas pela conta
//   e faturas/boletos pagos com ela. Lançamento "a pagar" ainda não mexe no saldo.
// Dinheiro em centavos.
import { checar, mensagens, type Falta } from './faltas'
import { foldText, titleCase } from './texto'
import type { Lancamento } from './financeiro'
import type { Pedido } from './pedidos'

export type TipoContaFin = 'conta' | 'cartao'
export interface ContaFin {
  id: string; tipo: TipoContaFin; nome: string; banco: string; dono: string // dono: '' = empresa, senão id do sócio
  bandeira: string; final: string; fechamento: number; vencimento: number // cartão (fechamento/vencimento 0 = não informado)
  saldoInicialCents: number; saldoDesde: string // conta
  bancoCodigo: string; agencia: string; numero: string // conta: para reconhecer o extrato (OFX). Código do banco (ex.: 260), agência e conta com dígito
  ativa: boolean
}
export type ContaFinDraft = Omit<ContaFin, 'id'>
export const MAX_CONTAS_FIN = 30
export const BANCOS = ['Nubank', 'Itaú', 'Bradesco', 'Banco do Brasil', 'Caixa', 'Santander', 'Inter', 'C6 Bank', 'Mercado Pago', 'PicPay', 'PagBank',
  'Sicredi', 'Sicoob', 'Neon', 'BTG Pactual', 'Banrisul', 'Cora', 'Stone', 'InfinitePay']
/** Código de compensação dos bancos da lista (preenche sozinho o código ao escolher o banco). */
export const CODIGO_BANCO: Record<string, string> = { Nubank: '260', 'Itaú': '341', Bradesco: '237', 'Banco do Brasil': '001', Caixa: '104', Santander: '033', Inter: '077',
  'C6 Bank': '336', 'Mercado Pago': '323', 'PicPay': '380', PagBank: '290', Sicredi: '748', Sicoob: '756', Neon: '536', 'BTG Pactual': '208', Banrisul: '041', Cora: '403', Stone: '197', InfinitePay: '542' }
export const codigoDoBanco = (banco: string) => Object.entries(CODIGO_BANCO).find(([n]) => foldText(n) === foldText(banco.trim()))?.[1] ?? ''
export const BANDEIRAS = ['Visa', 'Mastercard', 'Elo', 'American Express', 'Hipercard']
export const contaFinVazia = (tipo: TipoContaFin = 'conta'): ContaFinDraft => ({ tipo, nome: '', banco: '', dono: '', bandeira: '', final: '', fechamento: 0, vencimento: 0, saldoInicialCents: 0, saldoDesde: '', bancoCodigo: '', agencia: '', numero: '', ativa: true })

const ehData = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s))
const dia = (n: number, vazio: boolean) => (vazio && n === 0) || (Number.isInteger(n) && n >= 1 && n <= 31)
export function faltasContaFin(d: ContaFinDraft): Falta[] {
  const l: Falta[] = []; const e = checar(l)
  e('banco', !d.banco.trim() || d.banco.trim().length > 40, 'Informe o banco (até 40 letras).')
  e('nome', d.nome.trim().length > 40, 'Apelido com até 40 letras.')
  if (d.tipo === 'cartao') {
    e('final', !/^\d{4}$/.test(d.final), 'Informe só os 4 últimos números do cartão.')
    e('bandeira', d.bandeira.trim().length > 30, 'Bandeira com até 30 letras.')
    e('fechamento', !dia(d.fechamento, true), 'Dia do fechamento entre 1 e 31.')
    e('vencimento', !dia(d.vencimento, true), 'Dia do vencimento entre 1 e 31.')
    e('vencimento', (d.fechamento > 0) !== (d.vencimento > 0), 'Informe os dois dias (fechamento e vencimento) ou nenhum.')
  } else {
    e('saldoInicial', !(Number.isInteger(d.saldoInicialCents) && Math.abs(d.saldoInicialCents) <= 1_000_000_000), 'Informe o saldo inicial (pode ser zero ou negativo).')
    e('saldoDesde', !ehData(d.saldoDesde), 'Informe a data do saldo inicial.')
    e('bancoCodigo', !/^\d{0,5}$/.test(d.bancoCodigo ?? ''), 'Código do banco só com números (ex.: 260).')
    e('agencia', (d.agencia ?? '').length > 12, 'Agência com até 12 caracteres.')
    e('numero', (d.numero ?? '').length > 20, 'Conta com até 20 caracteres.')
  }
  return l
}
export const validarContaFin = (d: ContaFinDraft) => mensagens(faltasContaFin(d))
export function normalizarContaFin(d: ContaFinDraft): ContaFinDraft {
  const cartao = d.tipo === 'cartao'
  return {
    ...d, nome: d.nome.trim(), banco: titleCase(d.banco.trim()), bandeira: cartao ? titleCase(d.bandeira.trim()) : '', final: cartao ? d.final : '',
    fechamento: cartao ? d.fechamento : 0, vencimento: cartao ? d.vencimento : 0, saldoInicialCents: cartao ? 0 : d.saldoInicialCents, saldoDesde: cartao ? '' : d.saldoDesde,
    bancoCodigo: cartao ? '' : (d.bancoCodigo ?? '').trim(), agencia: cartao ? '' : (d.agencia ?? '').trim(), numero: cartao ? '' : (d.numero ?? '').trim(),
  }
}
/** Nome para mostrar: "Nubank Visa final 2734" (cartão) ou "Nubank" (conta); o apelido vem primeiro, se houver. */
export function nomeContaFin(c: Pick<ContaFin, 'tipo' | 'nome' | 'banco' | 'bandeira' | 'final'>): string {
  const base = c.tipo === 'cartao' ? `${c.banco}${c.bandeira ? ` ${c.bandeira}` : ''} final ${c.final}` : `Conta ${c.banco}`
  return c.nome ? `${c.nome} (${base})` : base
}
export const ordenarContasFin = (l: ContaFin[]) => [...l].sort((a, b) => (a.dono === '' ? 0 : 1) - (b.dono === '' ? 0 : 1) || (a.tipo === 'conta' ? 0 : 1) - (b.tipo === 'conta' ? 0 : 1) || nomeContaFin(a).localeCompare(nomeContaFin(b), 'pt-BR'))
export function addContaFin(l: ContaFin[], d: ContaFinDraft, id: string): ContaFin[] {
  const e = validarContaFin(d)
  if (e.length) throw new Error(e[0])
  if (l.length >= MAX_CONTAS_FIN) throw new Error(`Limite de ${MAX_CONTAS_FIN} contas e cartões.`)
  return ordenarContasFin([...l, { id, ...normalizarContaFin(d) }])
}
const comDadosBanco = (x: any) => (x && typeof x === 'object' ? { bancoCodigo: '', agencia: '', numero: '', ...x } : x)
const ehContaFin = (x: any): x is ContaFin => !!x && typeof x.id === 'string' && (x.tipo === 'conta' || x.tipo === 'cartao') && typeof x.ativa === 'boolean' && validarContaFin(x).length === 0
export function parseContasFin(raw: string | null): ContaFin[] {
  try { const d = JSON.parse(raw ?? '[]'); return Array.isArray(d) ? ordenarContasFin(d.map(comDadosBanco).filter(ehContaFin)).slice(0, MAX_CONTAS_FIN) : [] } catch { return [] }
}

const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate()
/**
 * Vencimento da fatura em que cai uma compra no cartão. Compra antes do dia do fechamento entra na fatura que fecha
 * naquele mês; no dia do fechamento ou depois, na seguinte. A fatura vence no dia do vencimento do mesmo mês do fechamento
 * (se o vencimento vem depois do fechamento) ou do mês seguinte.
 */
export function vencimentoFatura(dataCompra: string, fechamento: number, vencimento: number): string {
  const [y, m, d] = dataCompra.split('-').map(Number)
  let t = y * 12 + (m - 1) + (d >= fechamento ? 1 : 0) // mês em que a fatura fecha
  if (vencimento <= fechamento) t += 1
  const ano = Math.floor(t / 12), mes = (t % 12) + 1
  return `${ano}-${String(mes).padStart(2, '0')}-${String(Math.min(vencimento, daysIn(ano, mes))).padStart(2, '0')}`
}

export interface Movimento { data: string; descricao: string; valor: number } // valor > 0 entra, < 0 sai
/** Movimentos de uma conta desde a data do saldo inicial (o que já foi pago ou recebido). */
export function movimentosConta(conta: ContaFin, lancs: Lancamento[], pedidos: Pedido[]): Movimento[] {
  const desde = conta.saldoDesde
  const out: Movimento[] = []
  for (const l of lancs) {
    if (l.aPagar) continue
    const daConta = l.contaFinId === conta.id || l.pagoComId === conta.id
    if (!daConta || l.data < desde) continue
    const entra = l.tipo === 'aporte' || l.tipo === 'receita'
    if (l.tipo === 'aporte' && l.categoria !== 'Dinheiro') continue // material e equipamento não passam pela conta
    out.push({ data: l.data, descricao: l.descricao || l.categoria, valor: entra ? l.valorCents : -l.valorCents })
  }
  for (const p of pedidos) if (p.contaFinId === conta.id && p.recebidoCents > 0 && p.status !== 'cancelado' && p.data >= desde)
    out.push({ data: p.data, descricao: `Pedido #${p.numero} (${p.clienteNome || 'cliente'})`, valor: p.recebidoCents })
  return out.sort((a, b) => a.data.localeCompare(b.data))
}
export const saldoConta = (conta: ContaFin, lancs: Lancamento[], pedidos: Pedido[]) =>
  conta.saldoInicialCents + movimentosConta(conta, lancs, pedidos).reduce((t, x) => t + x.valor, 0)
