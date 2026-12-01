// Controle financeiro (plano Pro). Decisões do dono em 01/12/2026, plano em docs/PLANO_FINANCEIRO.md:
// - resultado do mês em dinheiro real: o que entrou dos pedidos (já sem as taxas dos canais) menos tudo o que foi pago;
// - despesa conta no mês em que foi paga; compras de filamento entram sozinhas, pela data da compra;
// - contas fixas aparecem todo mês com o vencimento e o "Paguei"; retirada (pró-labore) fica separada das despesas.
// Dinheiro em centavos. Datas AAAA-MM-DD; mês AAAA-MM.
import { checar, mensagens, type Falta } from './faltas'
import { titleCase } from './texto'
import { totais, type Pedido } from './pedidos'
import type { Filament } from './filament'

export type TipoLancamento = 'despesa' | 'retirada'
export interface Lancamento {
  id: string; data: string; descricao: string; categoria: string; valorCents: number; tipo: TipoLancamento
  contaId: string; referente: string // pagamento de conta fixa: id da conta e mês a que se refere (AAAA-MM); avulsa: vazios
}
export type LancamentoDraft = Omit<Lancamento, 'id'>
export interface ContaFixa { id: string; nome: string; categoria: string; valorCents: number; dia: number; ativa: boolean; desde: string }
export type ContaFixaDraft = Omit<ContaFixa, 'id'>
export const MAX_LANCAMENTOS = 5000
export const MAX_CONTAS = 50

/** Categorias sugeridas; a pessoa pode digitar outras (aparecem como sugestão depois). */
export const CATEGORIAS = ['Energia', 'Internet e telefone', 'Impostos (DAS)', 'Aluguel', 'Assinaturas', 'Manutenção', 'Peças e ferramentas', 'Embalagem', 'Frete', 'Marketing', 'Taxas bancárias', 'Outros'] as const
export const CATEGORIA_FILAMENTO = 'Filamento'
export const CATEGORIA_RETIRADA = 'Retirada'

const ehData = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s))
const ehMes = (s: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(s)
const centavos = (n: number) => Number.isInteger(n) && n > 0 && n <= 100_000_000
export const mesDe = (data: string) => data.slice(0, 7)

export function faltasLancamento(d: LancamentoDraft): Falta[] {
  const l: Falta[] = []; const e = checar(l)
  e('tipo', d.tipo !== 'despesa' && d.tipo !== 'retirada', 'Escolha despesa ou retirada.')
  e('data', !ehData(d.data), 'Informe a data do pagamento.')
  e('valor', !centavos(d.valorCents), 'Informe o valor, maior que zero.')
  e('descricao', d.descricao.trim().length > 80, 'Descrição com até 80 letras.')
  e('categoria', d.tipo === 'despesa' && !d.categoria.trim(), 'Escolha a categoria.')
  e('categoria', d.categoria.trim().length > 40, 'Categoria com até 40 letras.')
  e('referente', !!d.referente && !ehMes(d.referente), 'Mês da conta inválido.')
  return l
}
export const validarLancamento = (d: LancamentoDraft) => mensagens(faltasLancamento(d))
export const normalizarLancamento = (d: LancamentoDraft): LancamentoDraft => ({
  ...d, descricao: d.descricao.trim(), categoria: d.tipo === 'retirada' ? CATEGORIA_RETIRADA : titleCase(d.categoria.trim()),
})
export const ordenarLancamentos = (l: Lancamento[]) => [...l].sort((a, b) => b.data.localeCompare(a.data) || a.descricao.localeCompare(b.descricao, 'pt-BR'))
export function addLancamento(l: Lancamento[], d: LancamentoDraft, id: string): Lancamento[] {
  const e = validarLancamento(d)
  if (e.length) throw new Error(e[0])
  if (l.length >= MAX_LANCAMENTOS) throw new Error(`Limite de ${MAX_LANCAMENTOS} lançamentos.`)
  return ordenarLancamentos([...l, { id, ...normalizarLancamento(d) }])
}
const ehLancamento = (x: any): x is Lancamento => !!x && typeof x.id === 'string' && ['data', 'descricao', 'categoria', 'tipo', 'contaId', 'referente'].every((k) => typeof x[k] === 'string') &&
  typeof x.valorCents === 'number' && validarLancamento(x).length === 0
export function parseLancamentos(raw: string | null): Lancamento[] {
  try { const d = JSON.parse(raw ?? '[]'); return Array.isArray(d) ? ordenarLancamentos(d.filter(ehLancamento)).slice(0, MAX_LANCAMENTOS) : [] } catch { return [] }
}

export function faltasConta(d: ContaFixaDraft): Falta[] {
  const l: Falta[] = []; const e = checar(l)
  e('nome', !d.nome.trim() || d.nome.trim().length > 40, 'Dê um nome à conta (até 40 letras).')
  e('categoria', !d.categoria.trim() || d.categoria.trim().length > 40, 'Escolha a categoria.')
  e('valor', !(Number.isInteger(d.valorCents) && d.valorCents >= 0 && d.valorCents <= 100_000_000), 'Valor previsto, zero ou mais.')
  e('dia', !(Number.isInteger(d.dia) && d.dia >= 1 && d.dia <= 31), 'Dia do vencimento entre 1 e 31.')
  e('desde', !ehMes(d.desde), 'Mês de início inválido.')
  return l
}
export const validarConta = (d: ContaFixaDraft) => mensagens(faltasConta(d))
export const normalizarConta = (d: ContaFixaDraft): ContaFixaDraft => ({ ...d, nome: titleCase(d.nome.trim()), categoria: titleCase(d.categoria.trim()) })
export const ordenarContas = (l: ContaFixa[]) => [...l].sort((a, b) => a.dia - b.dia || a.nome.localeCompare(b.nome, 'pt-BR'))
export function addConta(l: ContaFixa[], d: ContaFixaDraft, id: string): ContaFixa[] {
  const e = validarConta(d)
  if (e.length) throw new Error(e[0])
  if (l.length >= MAX_CONTAS) throw new Error(`Limite de ${MAX_CONTAS} contas fixas.`)
  return ordenarContas([...l, { id, ...normalizarConta(d) }])
}
const ehConta = (x: any): x is ContaFixa => !!x && typeof x.id === 'string' && typeof x.nome === 'string' && typeof x.categoria === 'string' &&
  typeof x.ativa === 'boolean' && typeof x.desde === 'string' && validarConta(x).length === 0
export function parseContas(raw: string | null): ContaFixa[] {
  try { const d = JSON.parse(raw ?? '[]'); return Array.isArray(d) ? ordenarContas(d.filter(ehConta)).slice(0, MAX_CONTAS) : [] } catch { return [] }
}

// ---------- Meses ----------
export function somarMes(mes: string, n: number): string {
  const [a, m] = mes.split('-').map(Number)
  const t = a * 12 + (m - 1) + n
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`
}
const NOMES_MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
export const nomeMes = (mes: string) => `${NOMES_MES[Number(mes.slice(5, 7)) - 1]} de ${mes.slice(0, 4)}`
/** Vencimento no mês: dia 31 em fevereiro vira o último dia. */
export function vencimento(dia: number, mes: string): string {
  const [a, m] = mes.split('-').map(Number)
  const ultimo = new Date(Date.UTC(a, m, 0)).getUTCDate()
  return `${mes}-${String(Math.min(dia, ultimo)).padStart(2, '0')}`
}

// ---------- Contas fixas do mês ----------
export interface ContaDoMes { conta: ContaFixa; venc: string; pago: Lancamento | null; atrasada: boolean }
/** Contas ativas que valem no mês (desde o mês de início), com o pagamento achado e se está atrasada. */
export function contasDoMes(contas: ContaFixa[], lancs: Lancamento[], mes: string, hoje: string): ContaDoMes[] {
  return ordenarContas(contas.filter((c) => c.ativa && c.desde <= mes)).map((conta) => {
    const venc = vencimento(conta.dia, mes)
    const pago = lancs.find((l) => l.contaId === conta.id && l.referente === mes) ?? null
    return { conta, venc, pago, atrasada: !pago && venc < hoje }
  })
}

// ---------- Resultado do mês ----------
export interface Linha { categoria: string; valor: number }
export interface Resultado {
  recebido: number; taxas: number; entrou: number // dos pedidos, pela data do pedido; taxas do canal na proporção do recebido
  porCategoria: Linha[]; saiu: number // compras de filamento + despesas pagas
  sobrou: number; retiradas: number; ficou: number
  lucroPedidos: number // estimado: pedidos entregues no mês (o mesmo do Painel)
  aReceber: number; contasAbertas: number // pedidos com saldo a receber; contas fixas ainda não pagas no mês
}
/** Parte das taxas do canal que corresponde ao que já foi recebido (marketplace já paga sem a comissão). Imposto fica de fora: é pago no DAS. */
export function taxaRecebida(p: Pedido): number {
  const t = totais(p)
  if (t.total <= 0 || p.recebidoCents <= 0) return 0
  return Math.round(p.taxaCents * Math.min(1, p.recebidoCents / t.total))
}
export function resultadoMes(o: { pedidos: Pedido[]; filamentos: Filament[]; lancs: Lancamento[]; contas: ContaFixa[]; mes: string; hoje: string }): Resultado {
  const ped = o.pedidos.filter((p) => p.status !== 'cancelado' && mesDe(p.data) === o.mes)
  const recebido = ped.reduce((t, p) => t + p.recebidoCents, 0)
  const taxas = ped.reduce((t, p) => t + taxaRecebida(p), 0)
  const cat = new Map<string, number>()
  const soma = (k: string, v: number) => cat.set(k, (cat.get(k) ?? 0) + v)
  for (const f of o.filamentos) if (mesDe(f.boughtAt) === o.mes) soma(CATEGORIA_FILAMENTO, f.priceCents)
  const doMes = o.lancs.filter((l) => mesDe(l.data) === o.mes)
  for (const l of doMes) if (l.tipo === 'despesa') soma(l.categoria, l.valorCents)
  const porCategoria = [...cat].map(([categoria, valor]) => ({ categoria, valor })).sort((a, b) => b.valor - a.valor || a.categoria.localeCompare(b.categoria, 'pt-BR'))
  const saiu = porCategoria.reduce((t, x) => t + x.valor, 0)
  const entrou = recebido - taxas
  const retiradas = doMes.filter((l) => l.tipo === 'retirada').reduce((t, l) => t + l.valorCents, 0)
  const entregues = o.pedidos.filter((p) => p.status === 'entregue' && mesDe(p.entrega || p.data) === o.mes)
  const aReceber = o.pedidos.filter((p) => p.status !== 'cancelado').reduce((t, p) => t + totais(p).aReceber, 0)
  const contasAbertas = contasDoMes(o.contas, o.lancs, o.mes, o.hoje).filter((c) => !c.pago).reduce((t, c) => t + c.conta.valorCents, 0)
  return {
    recebido, taxas, entrou, porCategoria, saiu, sobrou: entrou - saiu, retiradas, ficou: entrou - saiu - retiradas,
    lucroPedidos: entregues.reduce((t, p) => t + totais(p).lucro, 0), aReceber, contasAbertas,
  }
}

/** Categorias para sugerir: as sugeridas, as das contas e as já usadas (sem repetir). */
export function categoriasUsadas(lancs: Lancamento[], contas: ContaFixa[]): string[] {
  const s = new Set<string>(CATEGORIAS)
  for (const c of contas) s.add(c.categoria)
  for (const l of lancs) if (l.tipo === 'despesa') s.add(l.categoria)
  return [...s]
}
