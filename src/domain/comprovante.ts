// Leitura de comprovante de pagamento (Pix, TED, boleto, cartão) a partir do texto (PDF ou foto lida no aparelho).
// Guarda só os dados; o arquivo é descartado. O ID da transação (no Pix, o E2E "E..." de 32 caracteres) impede duplicar.
import { foldText } from './texto'

export type TipoComprovante = 'pix' | 'ted' | 'boleto' | 'cartao' | 'outro'
export interface DadosComprovante {
  valorCents: number; data: string; hora: string; tipo: TipoComprovante
  destino: string; origem: string; instituicaoOrigem: string; docOrigem: string; idTransacao: string
}
const MESES: Record<string, string> = { jan: '01', fev: '02', mar: '03', abr: '04', mai: '05', jun: '06', jul: '07', ago: '08', set: '09', out: '10', nov: '11', dez: '12' }

/** Valor depois do rótulo, na mesma linha ou na de baixo (comprovantes mudam de banco para banco). */
function campo(ls: string[], rotulo: RegExp): string {
  for (let i = 0; i < ls.length; i++) {
    const m = rotulo.exec(ls[i])
    if (!m) continue
    const resto = ls[i].slice(m.index + m[0].length).replace(/^[\s:|-]+/, '').trim()
    if (resto) return resto
    if (ls[i + 1]) return ls[i + 1].replace(/^[\s:|-]+/, '').trim()
  }
  return ''
}
/** Bloco "Destino"/"Origem" (ou "Para"/"De"): o "Nome" logo depois do título do bloco. */
const ROTULO = /^(nome|cnpj|cpf|institui|tipo|ag[êe]ncia|conta|chave|banco|valor|data|destino|origem|identificador|id )/i
function doBloco(ls: string[], titulo: RegExp, rotulo: RegExp): string {
  const i = ls.findIndex((l) => titulo.test(l))
  if (i < 0) return ''
  const bloco = ls.slice(i + 1, i + 8)
  const v = campo(bloco, rotulo)
  // Nome comprido quebrado em duas linhas na foto: "MAREE INSTITUICAO DE PAGAMENTO" / "Nome LTDA".
  const k = bloco.findIndex((l) => rotulo.test(l))
  return k > 0 && !ROTULO.test(bloco[k - 1]) ? `${bloco[k - 1]} ${v}`.trim() : v
}
const reais = (s: string) => { const m = /(\d{1,3}(?:\.\d{3})*|\d+),(\d{2})/.exec(s); return m ? Number(m[1].replace(/\./g, '')) * 100 + Number(m[2]) : NaN }

export function lerComprovante(texto: string): DadosComprovante | null {
  const ls = texto.split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').replace(/\s*\|\s*/g, ' ').trim()).filter(Boolean)
  const tudo = ls.join('\n')
  const f = foldText(tudo)
  if (!/comprovante|transferencia|pagamento|pix|recibo/.test(f)) return null
  const valorTxt = campo(ls, /^(valor( pago| da transfer[eê]ncia| total)?|total pago)\b/i) || (/R\$\s*[\d.]+,\d{2}/.exec(tudo)?.[0] ?? '')
  const valorCents = reais(valorTxt)
  // Datas: "03 DEZ 2026 - 20:01:07", "03/12/2026 às 20:01", "2026-12-03".
  let data = '', hora = ''
  const d1 = /(\d{1,2})\s+(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-z]*\.?\s+(\d{4})(?:\D{1,6}(\d{2}:\d{2}))?/i.exec(tudo)
  const d2 = /(\d{2})\/(\d{2})\/(\d{4})(?:\D{1,6}(\d{2}:\d{2}))?/.exec(tudo)
  if (d1) { data = `${d1[3]}-${MESES[d1[2].toLowerCase()]}-${d1[1].padStart(2, '0')}`; hora = d1[4] ?? '' }
  else if (d2) { data = `${d2[3]}-${d2[2]}-${d2[1]}`; hora = d2[4] ?? '' }
  const tipo: TipoComprovante = /\bpix\b/.test(f) ? 'pix' : /\bted\b|\bdoc\b/.test(f) ? 'ted' : /boleto|codigo de barras|linha digitavel/.test(f) ? 'boleto' : /cartao/.test(f) ? 'cartao' : 'outro'
  // ID da transação: o E2E do Pix ("E" + 31 caracteres) ou, na falta, o rótulo mais forte que aparecer.
  const e2e = /\bE\d[0-9A-Za-z]{29,31}\b/.exec(tudo)?.[0]
  const rotulos = [/^id da transa[çc][ãa]o\b/i, /^(c[óo]digo|n[úu]mero) da transa[çc][ãa]o\b/i, /^autentica[çc][ãa]o\b/i, /^identificador\b/i]
  const idTransacao = e2e ?? rotulos.map((r) => campo(ls, r).split(' ')[0]).find(Boolean) ?? ''
  const destino = doBloco(ls, /^(destino|para|recebedor|favorecido|benefici[áa]rio)\b/i, /^nome\b/i) || campo(ls, /^(favorecido|benefici[áa]rio|recebedor)\b/i)
  const origemBloco = (r: RegExp) => doBloco(ls, /^(origem|de|pagador)\b/i, r)
  if (!Number.isFinite(valorCents) || valorCents <= 0 || !data) return null
  return {
    valorCents, data, hora, tipo, destino, origem: origemBloco(/^nome\b/i).replace(/^[\d.]+\s+/, ''),
    instituicaoOrigem: origemBloco(/^institui[çc][ãa]o\b/i), docOrigem: origemBloco(/^(cnpj|cpf)\b/i).replace(/\D/g, ''), idTransacao: idTransacao.slice(0, 60),
  }
}

/** Conta cadastrada que bate com a instituição de origem do comprovante (ex.: "NU PAGAMENTOS" = Nubank). */
export function contaDoComprovante<C extends { id: string; tipo: string; banco: string; ativa: boolean }>(c: DadosComprovante, contas: C[]): C | undefined {
  const inst = foldText(c.instituicaoOrigem)
  const apelidos: Record<string, string[]> = { nubank: ['nu pagamentos', 'nubank'], inter: ['banco inter', 'inter'], itau: ['itau'], bradesco: ['bradesco'], santander: ['santander'], caixa: ['caixa economica', 'caixa'],
    'banco do brasil': ['banco do brasil', 'bco do brasil'], 'c6 bank': ['c6'], 'mercado pago': ['mercado pago', 'mercadopago'], picpay: ['picpay'], sicredi: ['sicredi'], sicoob: ['sicoob'], pagbank: ['pagseguro', 'pagbank'] }
  if (!inst) return undefined
  return contas.filter((x) => x.ativa && x.tipo === 'conta').find((x) => {
    const b = foldText(x.banco)
    return inst.includes(b) || (apelidos[b] ?? []).some((a) => inst.includes(a))
  })
}

/** Lançamentos que podem ser deste pagamento: mesmo valor, até 10 dias de diferença; os ainda a pagar primeiro. */
export function sugestoesVinculo<L extends { id: string; valorCents: number; data: string; aPagar: boolean; vence: string; tipo: string }>(c: DadosComprovante, lancs: L[], jaVinculados: Set<string>): L[] {
  const dias = (a: string, b: string) => Math.abs((Date.parse(a) - Date.parse(b)) / 86_400_000)
  return lancs
    .filter((l) => l.tipo !== 'receita' && l.tipo !== 'aporte' && l.valorCents === c.valorCents && !jaVinculados.has(l.id) && dias(l.aPagar && l.vence ? l.vence : l.data, c.data) <= 10)
    .sort((a, b) => Number(b.aPagar) - Number(a.aPagar) || dias(a.data, c.data) - dias(b.data, c.data))
    .slice(0, 5)
}

/** Comprovante guardado (só os dados). `lancamentoId` vazio = está na fila "a identificar". */
export interface Comprovante extends DadosComprovante { id: string; contaFinId: string; lancamentoId: string }
export type ComprovanteDraft = Omit<Comprovante, 'id'>
export const MAX_COMPROVANTES = 2000
export function validarComprovante(d: ComprovanteDraft): string[] {
  const e: string[] = []
  if (!(Number.isInteger(d.valorCents) && d.valorCents > 0 && d.valorCents <= 100_000_000)) e.push('Valor do comprovante inválido.')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.data)) e.push('Data do comprovante inválida.')
  if (d.idTransacao.length > 60 || d.destino.length > 120 || d.origem.length > 120) e.push('Dados do comprovante muito longos.')
  return e
}
const ehComprovante = (x: any): x is Comprovante => !!x && typeof x.id === 'string' && typeof x.valorCents === 'number' && typeof x.data === 'string' && validarComprovante({ contaFinId: '', lancamentoId: '', hora: '', tipo: 'outro', destino: '', origem: '', instituicaoOrigem: '', docOrigem: '', idTransacao: '', ...x }).length === 0
export function parseComprovantes(raw: string | null): Comprovante[] {
  try {
    const d = JSON.parse(raw ?? '[]')
    return Array.isArray(d) ? d.map((x) => ({ contaFinId: '', lancamentoId: '', hora: '', tipo: 'outro', destino: '', origem: '', instituicaoOrigem: '', docOrigem: '', idTransacao: '', ...x })).filter(ehComprovante).slice(0, MAX_COMPROVANTES) : []
  } catch { return [] }
}
export const addComprovante = (l: Comprovante[], d: ComprovanteDraft, id: string): Comprovante[] => {
  const e = validarComprovante(d); if (e.length) throw new Error(e[0])
  if (d.idTransacao && l.some((x) => x.idTransacao === d.idTransacao)) throw new Error('Esse comprovante já foi importado.')
  return [{ ...d, id }, ...l].slice(0, MAX_COMPROVANTES)
}

/** Comprovante anexado na Nova compra: fica ligado à compra (não a um lançamento só), fora da fila "A identificar". */
export const ligadoACompra = (ref: string) => `compra:${ref}`.slice(0, 60)
/** Aviso quando o valor do comprovante não bate com o que a compra diz que foi pago (vazio se bate). */
export function avisoValorComprovante(c: Pick<DadosComprovante, 'valorCents'>, pagoCents: number): string {
  if (!Number.isFinite(pagoCents) || pagoCents <= 0 || c.valorCents === pagoCents) return ''
  const dif = c.valorCents - pagoCents
  return `O comprovante tem ${(Math.abs(dif) / 100).toFixed(2).replace('.', ',')} ${dif > 0 ? 'a mais' : 'a menos'} que o total da compra. Confira frete e itens.`
}
