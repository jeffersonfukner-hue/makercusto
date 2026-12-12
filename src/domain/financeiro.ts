// Controle financeiro (plano Pro). Decisões do dono em 01/12/2026, plano em docs/PLANO_FINANCEIRO.md:
// - resultado do mês em dinheiro real: o que entrou dos pedidos (já sem as taxas dos canais) menos tudo o que foi pago;
// - despesa conta no mês em que foi paga; compras de filamento entram sozinhas, pela data da compra;
// - contas fixas aparecem todo mês com o vencimento e o "Paguei"; retirada (pró-labore) fica separada das despesas.
// Sócios (01/12/2026, pedido do dono; contas do saldo em domain/socios.ts):
// - despesa pode ser "paga por" um sócio: entra no custo do mês igual e vira crédito dele;
// - aporte = dinheiro, material ou equipamento que o sócio põe na empresa: não é receita nem despesa, não muda o resultado;
// - cada crédito "volta" para o sócio (a devolver, com data) ou "fica" como investimento (capital);
// - devolução paga o que a empresa deve ao sócio: não é despesa (o custo já entrou quando foi gasto);
// - retirada é pró-labore (trabalho) ou divisão de lucro, e pode dizer qual sócio retirou.
// Dinheiro em centavos. Datas AAAA-MM-DD; mês AAAA-MM.
import { checar, mensagens, type Falta } from './faltas'
import { foldText, titleCase } from './texto'
import { totais, type Pedido } from './pedidos'
import type { Filament } from './filament'
import { proximoDiaUtil } from './feriados'

export type TipoLancamento = 'despesa' | 'retirada' | 'aporte' | 'devolucao' | 'receita' // receita: dinheiro que entrou sem pedido (07/12/2026)
import { ehForma, type FormaMov } from './conciliacao/lerDescricao'
export interface Lancamento {
  id: string; data: string; descricao: string; categoria: string; valorCents: number; tipo: TipoLancamento
  contaId: string; referente: string // pagamento de conta fixa: id da conta e mês a que se refere (AAAA-MM); avulsa: vazios
  socioId: string // despesa: quem pagou ('' = caixa da empresa); aporte e devolução: o sócio; retirada: quem retirou ('' = não informado)
  devolver: boolean; vence: string // despesa paga por sócio ou aporte: volta para o sócio (true) ou fica como investimento; vence = devolver até (AAAA-MM-DD ou '')
  aPagar: boolean // conta a pagar (parcela de cartão ou boleto de uma compra): só entra no resultado quando marca "Paguei"; vence = vencimento
  compraId: string // lançamento gerado por uma "Nova compra" (ref da compra)
  contaFinId: string // conta ou cartão por onde o dinheiro passou ('' = não informado); ver contasFin.ts
  pagoComId: string // parcela de cartão (ou boleto) paga: a conta que pagou
  // Detalhe (12/12/2026): lido do extrato ou informado; vazio = não informado. Base dos relatórios por forma e por quem pagou/recebeu.
  forma?: FormaMov; contraparte?: string; documento?: string // CPF (11) ou CNPJ (14), só dígitos
  clienteId?: string; fornecedorId?: string
}
export type LancamentoDraft = Omit<Lancamento, 'id'>
export interface ContaFixa { id: string; nome: string; categoria: string; valorCents: number; dia: number; ativa: boolean; desde: string
  diaUtil: boolean } // se o dia cair em fim de semana ou feriado nacional, vence no próximo dia útil (ex.: DAS do MEI, boletos)
export type ContaFixaDraft = Omit<ContaFixa, 'id'>
export const MAX_LANCAMENTOS = 5000
export const MAX_CONTAS = 50

/** Categorias sugeridas; a pessoa pode digitar outras (aparecem como sugestão depois). */
export const CATEGORIAS = ['Energia', 'Internet e telefone', 'Impostos (DAS)', 'Aluguel', 'Assinaturas', 'Manutenção', 'Peças e ferramentas', 'Embalagem', 'Frete', 'Marketing', 'Taxas bancárias', 'Equipamentos', 'Outros'] as const
/** Decisão do dono (04/12/2026): compra de impressora e outro equipamento é investimento, fica fora do resultado do mês. */
export const CATEGORIA_EQUIPAMENTO = 'Equipamentos'
export const ehInvestimento = (categoria: string) => /^equipamento/.test(foldText(categoria.trim()))
export const CATEGORIA_FILAMENTO = 'Filamento'
export const CATEGORIA_FRETE_GRATIS = 'Frete grátis (pedidos)'
export const CATEGORIA_RETIRADA = 'Retirada' // retiradas antigas, sem o tipo
export const RETIRADAS = ['Pró-labore', 'Divisão de lucro'] as const
export const APORTES = ['Dinheiro', 'Material', 'Equipamento'] as const
export const CATEGORIA_DEVOLUCAO = 'Devolução ao sócio'
export const TIPOS: TipoLancamento[] = ['despesa', 'receita', 'aporte', 'retirada', 'devolucao']
export const CATEGORIA_RECEITA = 'Venda avulsa'
/** Origens de uma entrada lançada à mão (dinheiro que entrou sem pedido). */
export const ENTRADAS = [CATEGORIA_RECEITA, 'Venda em feira ou evento', 'Reembolso', 'Rendimento', 'Outra entrada']

const ehData = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s))
const ehMes = (s: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(s)
const centavos = (n: number) => Number.isInteger(n) && n > 0 && n <= 100_000_000
export const mesDe = (data: string) => data.slice(0, 7)

export function faltasLancamento(d: LancamentoDraft): Falta[] {
  const l: Falta[] = []; const e = checar(l)
  e('tipo', !TIPOS.includes(d.tipo), 'Escolha o tipo do lançamento.')
  e('socio', (d.tipo === 'aporte' || d.tipo === 'devolucao') && !d.socioId, 'Escolha o sócio.')
  e('categoria', d.tipo === 'aporte' && !(APORTES as readonly string[]).includes(d.categoria), 'Escolha o que o sócio colocou.')
  e('vence', !!d.vence && !ehData(d.vence), 'Data para devolver inválida.')
  e('data', !ehData(d.data), 'Informe a data do pagamento.')
  e('valor', !centavos(d.valorCents), 'Informe o valor, maior que zero.')
  e('descricao', d.descricao.trim().length > 80, 'Descrição com até 80 letras.')
  e('categoria', (d.tipo === 'despesa' || d.tipo === 'receita') && !d.categoria.trim(), 'Escolha a categoria.')
  e('categoria', d.categoria.trim().length > 40, 'Categoria com até 40 letras.')
  e('referente', !!d.referente && !ehMes(d.referente), 'Mês da conta inválido.')
  e('forma', !ehForma(d.forma ?? ''), 'Forma de pagamento inválida.')
  e('contraparte', (d.contraparte ?? '').trim().length > 120, 'Nome de quem pagou ou recebeu com até 120 letras.')
  e('documento', !/^(\d{11}|\d{14})?$/.test(d.documento ?? ''), 'CPF ou CNPJ incompleto.')
  return l
}
export const validarLancamento = (d: LancamentoDraft) => mensagens(faltasLancamento(d))
const categoriaDe = (d: LancamentoDraft) =>
  d.tipo === 'retirada' ? ((RETIRADAS as readonly string[]).includes(d.categoria) ? d.categoria : CATEGORIA_RETIRADA)
    : d.tipo === 'devolucao' ? CATEGORIA_DEVOLUCAO : d.tipo === 'aporte' ? d.categoria : titleCase(d.categoria.trim())
export const normalizarLancamento = (d: LancamentoDraft): LancamentoDraft => {
  const credito = (d.tipo === 'despesa' && !!d.socioId) || d.tipo === 'aporte'
  if (d.tipo === 'receita') d = { ...d, socioId: '' }
  const devolver = credito && !!d.devolver
  const aPagar = d.tipo === 'despesa' && !d.socioId && !!d.aPagar
  return { ...d, forma: d.forma ?? '', contraparte: (d.contraparte ?? '').trim(), documento: (d.documento ?? '').replace(/\D/g, ''), clienteId: d.clienteId ?? '', fornecedorId: d.fornecedorId ?? '',
    descricao: d.descricao.trim(), categoria: categoriaDe(d), devolver, vence: devolver || aPagar || (d.tipo === 'despesa' && !!d.compraId) ? d.vence : '', aPagar }
}
export const ordenarLancamentos = (l: Lancamento[]) => [...l].sort((a, b) => b.data.localeCompare(a.data) || a.descricao.localeCompare(b.descricao, 'pt-BR'))
export function addLancamento(l: Lancamento[], d: LancamentoDraft, id: string): Lancamento[] {
  const e = validarLancamento(d)
  if (e.length) throw new Error(e[0])
  if (l.length >= MAX_LANCAMENTOS) throw new Error(`Limite de ${MAX_LANCAMENTOS} lançamentos.`)
  return ordenarLancamentos([...l, { id, ...normalizarLancamento(d) }])
}
const ehLancamento = (x: any): x is Lancamento => !!x && typeof x.id === 'string' && ['data', 'descricao', 'categoria', 'tipo', 'contaId', 'referente', 'socioId', 'vence', 'compraId', 'contaFinId', 'pagoComId'].every((k) => typeof x[k] === 'string') &&
  typeof x.valorCents === 'number' && typeof x.devolver === 'boolean' && typeof x.aPagar === 'boolean' && validarLancamento(x).length === 0
/** Lançamentos de antes dos sócios não têm os campos novos: entram como pagos pelo caixa da empresa. */
const comPadroes = (x: any) => (x && typeof x === 'object' ? { socioId: '', devolver: false, vence: '', aPagar: false, compraId: '', contaFinId: '', pagoComId: '', forma: '', contraparte: '', documento: '', clienteId: '', fornecedorId: '', ...x } : x)
export function parseLancamentos(raw: string | null): Lancamento[] {
  try { const d = JSON.parse(raw ?? '[]'); return Array.isArray(d) ? ordenarLancamentos(d.map(comPadroes).filter(ehLancamento)).slice(0, MAX_LANCAMENTOS) : [] } catch { return [] }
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
  typeof x.ativa === 'boolean' && typeof x.desde === 'string' && typeof x.diaUtil === 'boolean' && validarConta(x).length === 0
export function parseContas(raw: string | null): ContaFixa[] {
  try { const d = JSON.parse(raw ?? '[]'); return Array.isArray(d) ? ordenarContas(d.map((x: any) => (x && typeof x === 'object' ? { diaUtil: false, ...x } : x)).filter(ehConta)).slice(0, MAX_CONTAS) : [] } catch { return [] }
}

// ---------- Meses ----------
export function somarMes(mes: string, n: number): string {
  const [a, m] = mes.split('-').map(Number)
  const t = a * 12 + (m - 1) + n
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`
}
const NOMES_MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
export const nomeMes = (mes: string) => `${NOMES_MES[Number(mes.slice(5, 7)) - 1]} de ${mes.slice(0, 4)}`
/** Vencimento no mês: dia 31 em fevereiro vira o último dia. Com `diaUtil`, fim de semana ou feriado nacional passa para o próximo dia útil. */
export function vencimento(dia: number, mes: string, diaUtil = false): string {
  const [a, m] = mes.split('-').map(Number)
  const ultimo = new Date(Date.UTC(a, m, 0)).getUTCDate()
  const d = `${mes}-${String(Math.min(dia, ultimo)).padStart(2, '0')}`
  return diaUtil ? proximoDiaUtil(d) : d
}

// ---------- Contas fixas do mês ----------
export interface ContaDoMes { conta: ContaFixa; venc: string; pago: Lancamento | null; atrasada: boolean }
/** Contas ativas que valem no mês (desde o mês de início), com o pagamento achado e se está atrasada. */
export function contasDoMes(contas: ContaFixa[], lancs: Lancamento[], mes: string, hoje: string): ContaDoMes[] {
  return ordenarContas(contas.filter((c) => c.ativa && c.desde <= mes)).map((conta) => {
    const venc = vencimento(conta.dia, mes, conta.diaUtil)
    const pago = lancs.find((l) => l.contaId === conta.id && l.referente === mes) ?? null
    return { conta, venc, pago, atrasada: !pago && venc < hoje }
  })
}

// ---------- Resultado do mês ----------
export interface Linha { categoria: string; valor: number }
export interface Resultado {
  recebido: number; taxas: number; entrou: number // dos pedidos, pela data do pedido; taxas do canal na proporção do recebido
  outrasEntradas: number // entradas lançadas à mão (tipo receita), já somadas em entrou
  porCategoria: Linha[]; saiu: number // compras de filamento + despesas pagas
  investimento: number // equipamento comprado e pago no mês: fora do resultado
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
  for (const f of o.filamentos) if (!f.compraId && mesDe(f.boughtAt) === o.mes) soma(CATEGORIA_FILAMENTO, f.priceCents) // rolo de uma compra entra pelo lançamento dela
  const doMes = o.lancs.filter((l) => !l.aPagar && mesDe(l.data) === o.mes)
  let investimento = 0
  for (const l of doMes) if (l.tipo === 'despesa') { if (ehInvestimento(l.categoria)) investimento += l.valorCents; else soma(l.categoria, l.valorCents) }
  for (const p of ped) if (p.freteGratis && p.freteCents) soma(CATEGORIA_FRETE_GRATIS, p.freteCents) // frete grátis que a oficina pagou
  const porCategoria = [...cat].map(([categoria, valor]) => ({ categoria, valor })).sort((a, b) => b.valor - a.valor || a.categoria.localeCompare(b.categoria, 'pt-BR'))
  const saiu = porCategoria.reduce((t, x) => t + x.valor, 0)
  const outrasEntradas = doMes.filter((l) => l.tipo === 'receita').reduce((t, l) => t + l.valorCents, 0)
  const entrou = recebido - taxas + outrasEntradas
  const retiradas = doMes.filter((l) => l.tipo === 'retirada').reduce((t, l) => t + l.valorCents, 0)
  const entregues = o.pedidos.filter((p) => p.status === 'entregue' && mesDe(p.entrega || p.data) === o.mes)
  const aReceber = o.pedidos.filter((p) => p.status !== 'cancelado').reduce((t, p) => t + totais(p).aReceber, 0)
  const contasAbertas = contasDoMes(o.contas, o.lancs, o.mes, o.hoje).filter((c) => !c.pago).reduce((t, c) => t + c.conta.valorCents, 0)
    + o.lancs.filter((l) => l.aPagar && mesDe(l.vence) === o.mes).reduce((t, l) => t + l.valorCents, 0)
  return {
    recebido, taxas, outrasEntradas, entrou, porCategoria, saiu, investimento, sobrou: entrou - saiu, retiradas, ficou: entrou - saiu - retiradas,
    lucroPedidos: entregues.reduce((t, p) => t + totais(p).lucro, 0), aReceber, contasAbertas,
  }
}

/** Categorias para sugerir: as sugeridas, as das contas e as já usadas (sem repetir). */
export function categoriasUsadas(lancs: Lancamento[], contas: ContaFixa[]): string[] {
  const s = new Set<string>(CATEGORIAS)
  for (const c of contas) s.add(c.categoria)
  for (const l of lancs) if (l.tipo === 'despesa' && !l.compraId) s.add(l.categoria)
  return [...s]
}

// ---------- Contas a pagar das compras (cartão e boleto) ----------
export interface ParcelaAPagar { chave: string; compraId: string; descricao: string; vence: string; valor: number; lancs: Lancamento[]; atrasada: boolean; cartaoId: string }
/**
 * Parcelas ainda não pagas, por vencimento. No cartão cadastrado, tudo que vence no mesmo dia vira uma fatura só
 * (`cartoes`: id → nome); fora dele, junta as categorias de uma mesma parcela.
 */
export function parcelasAPagar(lancs: Lancamento[], hoje: string, cartoes: Record<string, string> = {}): ParcelaAPagar[] {
  const m = new Map<string, ParcelaAPagar>()
  for (const l of lancs.filter((x) => x.aPagar)) {
    const cartao = cartoes[l.contaFinId] ? l.contaFinId : ''
    const chave = cartao ? `fatura|${cartao}|${l.vence}` : `${l.compraId || l.id}|${l.vence}`
    const descricao = cartao ? `Fatura ${cartoes[cartao]}` : l.descricao
    const p = m.get(chave) ?? { chave, compraId: cartao ? '' : l.compraId, descricao, vence: l.vence, valor: 0, lancs: [], atrasada: l.vence < hoje, cartaoId: cartao }
    p.valor += l.valorCents; p.lancs.push(l); m.set(chave, p)
  }
  return [...m.values()].sort((a, b) => a.vence.localeCompare(b.vence) || a.descricao.localeCompare(b.descricao, 'pt-BR'))
}

/** Aportes dos sócios no mês (só informação: não entram no resultado). */
export function aportesDoMes(lancs: Lancamento[], mes: string): number {
  return lancs.filter((l) => l.tipo === 'aporte' && mesDe(l.data) === mes).reduce((t, l) => t + l.valorCents, 0)
}

/** Cartões do topo da aba Contas: quanto falta pagar no mês (contas fixas e parcelas, atrasadas de antes incluídas), quanto já foi pago e o que está atrasado. */
export function resumoContasMes(doMes: ContaDoMes[], parcelas: ParcelaAPagar[], mes: string) {
  const abertas = doMes.filter((x) => !x.pago)
  const parcMes = parcelas.filter((p) => p.vence.slice(0, 7) <= mes)
  const atrasadas = [...abertas.filter((x) => x.atrasada).map((x) => x.conta.valorCents), ...parcMes.filter((p) => p.atrasada).map((p) => p.valor)]
  return {
    faltaPagar: abertas.reduce((s, x) => s + x.conta.valorCents, 0) + parcMes.reduce((s, p) => s + p.valor, 0),
    contasAbertas: abertas.length + parcMes.length,
    pago: doMes.reduce((s, x) => s + (x.pago ? x.pago.valorCents : 0), 0),
    atrasadas: atrasadas.length, atrasadoValor: atrasadas.reduce((s, v) => s + v, 0),
  }
}
