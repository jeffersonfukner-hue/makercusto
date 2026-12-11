// Pedidos de clientes: o que foi vendido, para quando, quanto custa, quanto entra e quanto já foi pago.
// Dinheiro em centavos inteiros. O custo de cada item é o da época do pedido (não muda se o produto mudar depois).
// Frete é repasse: entra no total cobrado, mas não no lucro.
import { checar, mensagens, type Falta } from './faltas'
import { acharPronto, comQtd, type Pronto } from './prontos'
import { titleCase } from './texto'

export type StatusPedido = 'orcamento' | 'confirmado' | 'producao' | 'pronto' | 'entregue' | 'cancelado'
export const STATUS_PEDIDO: { value: StatusPedido; label: string }[] = [
  { value: 'orcamento', label: 'Orçamento' }, { value: 'confirmado', label: 'Confirmado' }, { value: 'producao', label: 'Em produção' },
  { value: 'pronto', label: 'Pronto' }, { value: 'entregue', label: 'Entregue' }, { value: 'cancelado', label: 'Cancelado' },
]
export const rotuloStatus = (s: StatusPedido) => STATUS_PEDIDO.find((x) => x.value === s)?.label ?? s
const ORDEM: StatusPedido[] = ['orcamento', 'confirmado', 'producao', 'pronto', 'entregue']
/** Próxima etapa do pedido (Orçamento → Confirmado → Em produção → Pronto → Entregue). Entregue e cancelado não avançam. */
export const proximoStatus = (s: StatusPedido): StatusPedido | null => { const i = ORDEM.indexOf(s); return i >= 0 && i < ORDEM.length - 1 ? ORDEM[i + 1] : null }
export const aberto = (s: StatusPedido) => s !== 'entregue' && s !== 'cancelado'

export interface ItemPedido {
  nome: string; qtd: number; precoCents: number; custoCents: number // preço e custo de cada unidade
  // Personalização (07/12/2026, pedido do dono): texto que vai na peça (ex.: o nome na caneca), que pode ser de outra pessoa (presente).
  // Etapas: a montar (pôr o texto no arquivo da peça) → montado → impresso. Sem texto, não há etapa.
  personalizacao?: string; etapa?: EtapaPerson
}
export type EtapaPerson = 'montar' | 'montado' | 'impresso'
export const ROTULO_ETAPA: Record<EtapaPerson, string> = { montar: 'A montar', montado: 'Montado', impresso: 'Impresso' }
export const VERBO_ETAPA: Record<EtapaPerson, string> = { montar: 'Voltar para a montar', montado: 'Marcar montado', impresso: 'Marcar impresso' }
export const proximaEtapa = (e: EtapaPerson | undefined): EtapaPerson | null => (e === 'montar' || !e ? 'montado' : e === 'montado' ? 'impresso' : null)
/** Itens personalizados que ainda não foram impressos, nos pedidos em aberto. */
export const personalizacoesPendentes = (l: Pedido[]) => l.filter((p) => aberto(p.status)).flatMap((p) => p.itens.filter((i) => i.personalizacao && i.etapa !== 'impresso').map((i) => ({ pedido: p, item: i })))
export const temPersonalizacaoPendente = (p: Pedido) => aberto(p.status) && p.itens.some((i) => i.personalizacao && i.etapa !== 'impresso')
const normItem = (i: ItemPedido): ItemPedido => {
  const { personalizacao: pz, etapa, ...base } = i
  const texto = (pz ?? '').trim().slice(0, 200)
  return texto ? { ...base, nome: titleCase(base.nome.trim()), personalizacao: texto, etapa: etapa ?? 'montar' } : { ...base, nome: titleCase(base.nome.trim()) }
}
export interface Baixa { prontoId: string; nome: string; qtd: number } // saída do estoque de produtos prontos, para poder devolver
export interface Pedido {
  id: string; numero: number
  clienteId: string; clienteNome: string
  data: string; entrega: string // AAAA-MM-DD; entrega vazia = sem data combinada
  status: StatusPedido
  itens: ItemPedido[]
  descontoCents: number; freteCents: number; recebidoCents: number
  freteGratis: boolean // frete grátis para o cliente: a oficina paga (sai do lucro e não entra no total); senão o cliente paga
  // Venda em moeda estrangeira (pedido do dono, 02/12/2026): os preços seguem em reais (estimados pela cotação); quando a conversão cai na conta,
  // valorFinalCents (em reais) vira o total e a diferença do câmbio entra no lucro. moeda '' = real.
  moeda: Moeda; valorMoedaCents: number; cotacao: number; valorFinalCents: number
  contaFinId: string // conta onde o dinheiro do pedido entra ('' = não informada)
  obs: string
  baixas: Baixa[]
  canalId: string; canalNome: string; origem: string // canal de venda e, na venda direta, de onde veio o cliente
  taxaCents: number; impostoCents: number // taxas do canal e imposto, gravados com os valores da época
}
export type PedidoDraft = Omit<Pedido, 'id'>
export type Moeda = '' | 'USD' | 'EUR'
export const MOEDAS: { value: Moeda; label: string; simbolo: string }[] = [{ value: '', label: 'Real', simbolo: 'R$' }, { value: 'USD', label: 'Dólar', simbolo: 'US$' }, { value: 'EUR', label: 'Euro', simbolo: '€' }]
export const MAX_PEDIDOS = 2000

const ehData = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s))
const centavos = (n: number) => Number.isInteger(n) && n >= 0 && n <= 100_000_000

export function totais(p: Pick<Pedido, 'itens' | 'descontoCents' | 'freteCents' | 'recebidoCents'> & Partial<Pick<Pedido, 'taxaCents' | 'impostoCents' | 'freteGratis' | 'moeda' | 'valorFinalCents'>>) {
  const subtotal = p.itens.reduce((t, i) => t + i.qtd * i.precoCents, 0)
  const custo = p.itens.reduce((t, i) => t + i.qtd * i.custoCents, 0)
  const freteCobrado = p.freteGratis ? 0 : p.freteCents // frete grátis: a oficina paga, o cliente não
  const freteOficina = p.freteGratis ? p.freteCents : 0
  const base = subtotal - p.descontoCents + freteCobrado
  const cambio = p.moeda && (p.valorFinalCents ?? 0) > 0 ? (p.valorFinalCents as number) - base : 0 // diferença entre o estimado e o que caiu em reais
  const total = base + cambio
  const vendas = subtotal - p.descontoCents + cambio // o que é do produto (sem frete), já com o câmbio
  const taxas = (p.taxaCents ?? 0) + (p.impostoCents ?? 0)
  const lucro = vendas - custo - taxas - freteOficina
  const aReceber = Math.max(0, total - p.recebidoCents)
  const pagamento: 'pendente' | 'parcial' | 'pago' = p.recebidoCents <= 0 ? (total > 0 ? 'pendente' : 'pago') : aReceber > 0 ? 'parcial' : 'pago'
  return { subtotal, custo, taxas, total, lucro, margem: vendas > 0 ? lucro / vendas : 0, aReceber, pagamento, pecas: p.itens.reduce((t, i) => t + i.qtd, 0), freteCobrado, freteOficina, cambio }
}
export const ROTULO_PAGAMENTO = { pendente: 'A receber', parcial: 'Pago em parte', pago: 'Pago' } as const

export function faltasPedido(d: PedidoDraft): Falta[] {
  const l: Falta[] = []; const e = checar(l)
  e('cliente', !d.clienteNome.trim(), 'Escolha ou cadastre o cliente.')
  e('cliente', d.clienteNome.trim().length > 60, 'Nome do cliente com até 60 letras.')
  e('data', !ehData(d.data), 'Informe a data do pedido.')
  e('entrega', !!d.entrega && !ehData(d.entrega), 'Data de entrega inválida.')
  e('entrega', ehData(d.entrega) && ehData(d.data) && d.entrega < d.data, 'A entrega não pode ser antes do pedido.')
  e('itens', !d.itens.length, 'Inclua pelo menos um item.')
  d.itens.forEach((i, n) => {
    e(`item-${n}-nome`, !i.nome.trim() || i.nome.length > 80, `Item ${n + 1}: dê o nome do produto.`)
    e(`item-${n}-qtd`, !Number.isInteger(i.qtd) || i.qtd < 1 || i.qtd > 100_000, `Item ${n + 1}: quantidade inteira, 1 ou mais.`)
    e(`item-${n}-preco`, !centavos(i.precoCents), `Item ${n + 1}: preço de cada, zero ou mais.`)
    e(`item-${n}-custo`, !centavos(i.custoCents), `Item ${n + 1}: custo de cada, zero ou mais.`)
  })
  const sub = d.itens.reduce((t, i) => t + (i.qtd || 0) * (i.precoCents || 0), 0)
  e('desconto', !centavos(d.descontoCents) || d.descontoCents > sub, 'Desconto: zero ou mais, até o valor dos itens.')
  e('moeda', !MOEDAS.some((m) => m.value === d.moeda), 'Moeda inválida.')
  e('valorMoeda', !!d.moeda && !(centavos(d.valorMoedaCents) && d.valorMoedaCents > 0), 'Informe o valor combinado na moeda da venda.')
  e('cotacao', !!d.moeda && !(Number.isFinite(d.cotacao) && d.cotacao > 0 && d.cotacao < 100), 'Informe a cotação (quantos reais vale 1 unidade da moeda).')
  e('valorFinal', !centavos(d.valorFinalCents), 'Valor final em reais: zero ou mais.')
  e('frete', !centavos(d.freteCents), 'Frete: zero ou mais.')
  e('recebido', !centavos(d.recebidoCents), 'Valor recebido: zero ou mais.')
  e('recebido', centavos(d.recebidoCents) && d.recebidoCents > (d.moeda && d.valorFinalCents > 0 ? d.valorFinalCents : sub - (d.descontoCents || 0) + (d.freteGratis ? 0 : d.freteCents || 0)), 'Valor recebido maior que o total do pedido.')
  e('obs', d.obs.length > 500, 'Observações com até 500 letras.')
  e('canal', d.canalNome.length > 40 || d.origem.length > 40, 'Canal e origem com até 40 letras.')
  e('taxa', !centavos(d.taxaCents) || !centavos(d.impostoCents), 'Taxas do canal inválidas.')
  return l
}
export const validarPedido = (d: PedidoDraft) => mensagens(faltasPedido(d))

export const normalizarPedido = (d: PedidoDraft): PedidoDraft => ({
  ...d, clienteNome: titleCase(d.clienteNome.trim()), obs: d.obs.trim(), itens: d.itens.map(normItem),
})
export const proximoNumero = (l: Pick<Pedido, 'numero'>[]) => l.reduce((m, p) => Math.max(m, p.numero), 0) + 1

// Abertos primeiro, pela entrega mais próxima (sem data por último); depois os fechados, do mais novo para o mais antigo.
export function ordenarPedidos(l: Pedido[]): Pedido[] {
  return [...l].sort((a, b) => {
    const fa = aberto(a.status) ? 0 : 1; const fb = aberto(b.status) ? 0 : 1
    if (fa !== fb) return fa - fb
    if (!fa) return (a.entrega || '9999').localeCompare(b.entrega || '9999') || a.numero - b.numero
    return b.numero - a.numero
  })
}

export function addPedido(l: Pedido[], d: PedidoDraft, id: string): Pedido[] {
  const e = validarPedido(d)
  if (e.length) throw new Error(e[0])
  if (l.length >= MAX_PEDIDOS) throw new Error(`Limite de ${MAX_PEDIDOS} pedidos.`)
  return ordenarPedidos([...l, { id, ...normalizarPedido(d) }])
}

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const hojeISO = (d = new Date()) => iso(d)
export const atrasado = (p: Pick<Pedido, 'status' | 'entrega'>, hoje = hojeISO()) => aberto(p.status) && !!p.entrega && p.entrega < hoje
export function diasParaEntrega(p: Pick<Pedido, 'entrega'>, hoje = hojeISO()): number | null {
  if (!p.entrega) return null
  return Math.round((Date.parse(p.entrega) - Date.parse(hoje)) / 86_400_000)
}

/** Números do topo da tela: abertos, a receber, atrasados, entregas nos próximos 7 dias e vendido no mês (entregues). */
export function resumoPedidos(l: Pedido[], hoje = hojeISO()) {
  const validos = l.filter((p) => p.status !== 'cancelado')
  const abertos = l.filter((p) => aberto(p.status))
  const mes = hoje.slice(0, 7)
  const entreguesMes = l.filter((p) => p.status === 'entregue' && (p.entrega || p.data).slice(0, 7) === mes)
  return {
    abertos: abertos.length,
    aReceber: validos.reduce((t, p) => t + totais(p).aReceber, 0),
    atrasados: abertos.filter((p) => atrasado(p, hoje)).length,
    semana: abertos.filter((p) => { const d = diasParaEntrega(p, hoje); return d !== null && d >= 0 && d <= 7 }).length,
    vendidoMes: entreguesMes.reduce((t, p) => t + totais(p).total - totais(p).freteCobrado, 0),
    lucroMes: entreguesMes.reduce((t, p) => t + totais(p).lucro, 0),
  }
}

/** Histórico de um cliente: quantos pedidos, quanto comprou (sem cancelados) e a data do último. */
/** Pedidos de um cliente (pelo id, ou pelo nome nos pedidos sem cliente ligado), do mais novo para o mais antigo. */
export function pedidosDoCliente(l: Pedido[], clienteId: string, clienteNome: string) {
  return l.filter((p) => (clienteId && p.clienteId === clienteId) || (!p.clienteId && p.clienteNome === clienteNome)).sort((a, b) => b.data.localeCompare(a.data))
}

export function historicoCliente(l: Pedido[], clienteId: string, clienteNome: string) {
  const meus = pedidosDoCliente(l, clienteId, clienteNome)
  const validos = meus.filter((p) => p.status !== 'cancelado')
  return { pedidos: meus.length, comprado: validos.reduce((t, p) => t + totais(p).total, 0), ultimo: meus.map((p) => p.data).sort().at(-1) ?? '',
    aReceber: validos.filter((p) => p.status !== 'orcamento').reduce((t, p) => t + totais(p).aReceber, 0) }
}

// Saída do estoque de produtos prontos: cada item sai do produto pronto de mesmo nome, até onde houver.
export function previaBaixa(p: Pick<Pedido, 'itens'>, prontos: Pronto[]) {
  const pedido = new Map<string, { nome: string; qtd: number }>()
  for (const i of p.itens) { const k = i.nome.trim().toLowerCase(); const o = pedido.get(k); if (o) o.qtd += i.qtd; else pedido.set(k, { nome: i.nome, qtd: i.qtd }) }
  const sai: Baixa[] = []; const falta: { nome: string; qtd: number }[] = []
  for (const { nome, qtd } of pedido.values()) {
    const pr = acharPronto(prontos, nome)
    const n = Math.min(qtd, pr?.qtd ?? 0)
    if (pr && n > 0) sai.push({ prontoId: pr.id, nome: pr.nome, qtd: n })
    if (qtd > n) falta.push({ nome, qtd: qtd - n })
  }
  return { sai, falta }
}
/** Produtos prontos que mudam com a baixa (só os alterados). */
export const aplicarBaixa = (prontos: Pronto[], sai: Baixa[]) =>
  sai.flatMap((b) => { const p = prontos.find((x) => x.id === b.prontoId); return p ? [comQtd(p, p.qtd - b.qtd)] : [] })
/** Devolve ao estoque o que saiu (pedido cancelado ou baixa desfeita). Produto que não existe mais é ignorado. */
export const devolverBaixa = (prontos: Pronto[], baixas: Baixa[]) =>
  baixas.flatMap((b) => { const p = prontos.find((x) => x.id === b.prontoId); return p ? [comQtd(p, p.qtd + b.qtd)] : [] })

const ehItem = (i: any) => i && typeof i.nome === 'string' && typeof i.qtd === 'number' && typeof i.precoCents === 'number' && typeof i.custoCents === 'number'
  && (i.personalizacao === undefined || typeof i.personalizacao === 'string') && (i.etapa === undefined || ['montar', 'montado', 'impresso'].includes(i.etapa))
const ehPedido = (x: any): x is Pedido => !!x && typeof x.id === 'string' && typeof x.numero === 'number' && typeof x.clienteNome === 'string' &&
  Array.isArray(x.itens) && x.itens.every(ehItem) && Array.isArray(x.baixas) && STATUS_PEDIDO.some((s) => s.value === x.status) && validarPedido(x).length === 0
// Pedidos de antes dos canais não tinham canal nem taxas: entram como venda sem canal e sem taxas.
const comPadroes = (x: any) => (x && typeof x === 'object' ? { canalId: '', canalNome: '', origem: '', taxaCents: 0, impostoCents: 0, freteGratis: false, moeda: '', valorMoedaCents: 0, cotacao: 0, valorFinalCents: 0, contaFinId: '', ...x } : x)
export function parsePedidos(raw: string | null): Pedido[] {
  try { const d = JSON.parse(raw ?? '[]'); return Array.isArray(d) ? ordenarPedidos(d.map(comPadroes).filter(ehPedido)).slice(0, MAX_PEDIDOS) : [] } catch { return [] }
}

/** Vendas por canal num mês (pedidos não cancelados, pela data do pedido): pedidos, vendido (sem frete), taxas e lucro. */
export function resumoPorCanal(l: Pedido[], mes: string) {
  const m = new Map<string, { canal: string; pedidos: number; vendido: number; taxas: number; lucro: number }>()
  for (const p of l) {
    if (p.status === 'cancelado' || p.data.slice(0, 7) !== mes) continue
    const k = p.canalNome || 'Sem canal'
    const t = totais(p)
    const o = m.get(k) ?? { canal: k, pedidos: 0, vendido: 0, taxas: 0, lucro: 0 }
    o.pedidos++; o.vendido += t.total - t.freteCobrado; o.taxas += t.taxas; o.lucro += t.lucro
    m.set(k, o)
  }
  return [...m.values()].sort((a, b) => b.vendido - a.vendido)
}

/** Relatório por período (pela data do pedido, sem cancelados nem orçamentos), um total por cliente. de/ate: AAAA-MM-DD, inclusive. */
export interface LinhaRelatorio { cliente: string; pedidos: number; pecas: number; vendido: number; lucro: number; aReceber: number }
export function relatorioPedidos(l: Pedido[], de: string, ate: string): { linhas: LinhaRelatorio[]; total: LinhaRelatorio } {
  const m = new Map<string, LinhaRelatorio>()
  const total: LinhaRelatorio = { cliente: 'Total', pedidos: 0, pecas: 0, vendido: 0, lucro: 0, aReceber: 0 }
  for (const p of l) {
    if (p.status === 'cancelado' || p.status === 'orcamento' || (de && p.data < de) || (ate && p.data > ate)) continue
    const t = totais(p)
    const k = p.clienteId || `nome:${p.clienteNome.trim().toLowerCase()}`
    const o = m.get(k) ?? { cliente: p.clienteNome.trim() || 'Sem nome', pedidos: 0, pecas: 0, vendido: 0, lucro: 0, aReceber: 0 }
    for (const x of [o, total]) { x.pedidos++; x.pecas += t.pecas; x.vendido += t.total - t.freteCobrado; x.lucro += t.lucro; x.aReceber += t.aReceber }
    m.set(k, o)
  }
  return { linhas: [...m.values()].sort((a, b) => b.vendido - a.vendido), total }
}

/** Entregas que pedem atenção: pedidos abertos atrasados ou com entrega nos próximos `dias` dias. Atrasados primeiro. */
export function entregasPerto(l: Pedido[], hoje = hojeISO(), dias = 3) {
  return l.filter((p) => aberto(p.status) && p.status !== 'orcamento' && !!p.entrega)
    .map((p) => ({ pedido: p, dias: diasParaEntrega(p, hoje) as number }))
    .filter((x) => x.dias <= dias)
    .sort((a, b) => a.dias - b.dias || a.pedido.numero - b.pedido.numero)
}
