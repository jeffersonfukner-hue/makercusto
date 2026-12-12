// Lê o texto que o banco escreve em cada linha do extrato (12/12/2026, pedido do dono): forma (Pix, TED, boleto...),
// quem pagou ou recebeu e o CPF/CNPJ quando vem inteiro. Serve para preencher o lançamento e montar relatórios e a DRE.
// Funciona com os formatos mais comuns (Bradesco, Nubank, Itaú, Inter, Caixa, BB, Mercado Pago); o que não reconhece fica vazio.
import { foldText, titleCase } from '../texto'

export type FormaMov = '' | 'pix' | 'ted' | 'doc' | 'boleto' | 'cartao_credito' | 'cartao_debito' | 'dinheiro' | 'deposito' | 'transferencia' | 'tarifa' | 'rendimento' | 'outro'
export const FORMAS: { value: Exclude<FormaMov, ''>; label: string }[] = [
  { value: 'pix', label: 'Pix' }, { value: 'boleto', label: 'Boleto' }, { value: 'ted', label: 'TED' }, { value: 'doc', label: 'DOC' },
  { value: 'transferencia', label: 'Transferência' }, { value: 'cartao_credito', label: 'Cartão de crédito' }, { value: 'cartao_debito', label: 'Cartão de débito' },
  { value: 'dinheiro', label: 'Dinheiro' }, { value: 'deposito', label: 'Depósito' }, { value: 'tarifa', label: 'Tarifa do banco' },
  { value: 'rendimento', label: 'Rendimento' }, { value: 'outro', label: 'Outro' },
]
export const rotuloForma = (f: string) => FORMAS.find((x) => x.value === f)?.label ?? ''
export const ehForma = (f: string): f is FormaMov => f === '' || FORMAS.some((x) => x.value === f)

export interface LidoDoBanco { forma: FormaMov; contraparte: string; documento: string }

const REGRAS: [RegExp, FormaMov][] = [
  [/\bpix\b/, 'pix'], [/\bted\b/, 'ted'], [/\bdoc\b/, 'doc'],
  [/\b(tarifa|tar\b|pacote de servicos|anuidade|iof\b|cesta de servicos|manutencao de conta)/, 'tarifa'],
  [/\b(rend|rendimento|rendimentos|rende facil|aplic|resgate)/, 'rendimento'],
  [/\b(boleto|bloqueto|titulo|cobranca|pag bol|pagto bol)/, 'boleto'],
  [/\b(debito|compra no debito|visa electron|maestro|elo debito)\b/, 'cartao_debito'],
  [/\b(fatura|credito parcelado|compra no credito)\b/, 'cartao_credito'],
  [/\b(saque|dinheiro)\b/, 'dinheiro'], [/\bdeposito\b/, 'deposito'], [/\b(transf|transferencia)/, 'transferencia'],
]
export function formaDoTexto(texto: string): FormaMov {
  const t = foldText(texto)
  return REGRAS.find(([re]) => re.test(t))?.[1] ?? ''
}

const RE_CNPJ = /\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/
const RE_CPF = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/
export function documentoDoTexto(texto: string): string {
  const m = texto.match(RE_CNPJ) ?? texto.match(RE_CPF)
  return m ? m[0].replace(/\D/g, '') : ''
}

// Pedaços que não são o nome de quem pagou: o tipo da operação, banco, agência, documento (inteiro ou mascarado), datas e códigos.
const NAO_NOME = /\b(pix|ted|doc|transf\w*|recebid\w*|enviad\w*|pagamento|pagto|pag|boleto|efetuad\w*|compra|debito|credito|qrs?|qr code|bco|banco|s\.?a\.?|instituicao|ip\b|agencia|conta|ag\b|cc\b|tarifa|rendimento\w*|saldo|cp)\b/
const LIXO = /(•|\*{2,}|\(\d{3,4}\)|\b\d{2}\/\d{2}(\/\d{2,4})?\b|\b\d{2}:\d{2}\b)/
const SUFIXOS = /\b(ltda|me|epp|eireli|sa|s\/a|mei|cia)\b/gi

function limparNome(s: string): string {
  const n = s.replace(/\s{2,}/g, ' ').replace(/^[\s:"'-]+|[\s:"'-]+$/g, '').trim()
  if (!/\p{L}{2,}/u.test(n)) return ''
  return titleCase(n).replace(SUFIXOS, (m) => m.toUpperCase()).slice(0, 120)
}

export function contraparteDoTexto(texto: string): string {
  const semDoc = texto.replace(RE_CNPJ, ' ').replace(RE_CPF, ' ')
  // Formato com " - " (Bradesco, Nubank, Mercado Pago): o primeiro pedaço que parece nome.
  const partes = semDoc.split(/\s+-\s+|\s*\|\s*/).map((p) => p.trim()).filter(Boolean)
  if (partes.length > 1) {
    for (const p of partes) {
      const f = foldText(p)
      if (LIXO.test(p) || /agencia|conta:/.test(f) || /^(bco|banco)\b/.test(f) || /\b(s\.?a\.?|ip|instituicao de pagamento)\s*$/.test(f)) continue
      if (NAO_NOME.test(f) && f.split(/\s+/).every((w) => NAO_NOME.test(w) || w.length < 3)) continue
      if (/^(transferencia|pagamento|pix|compra|ted|doc)\b/.test(f)) continue
      const nome = limparNome(p.replace(/\d{6,}/g, ''))
      if (nome) return nome
    }
  }
  // Inter: "Cp :18236120-NOME DA PESSOA"
  const inter = semDoc.match(/cp\s*:\s*\d+-(.+)$/i)
  if (inter) return limparNome(inter[1])
  // Itaú, Caixa, BB: "PIX TRANSF FULANO DE TAL 10/12", "Pix - Recebido 10/12 13:45 00012345678 FULANO"
  const palavras = semDoc.replace(/(\p{L})(\d)/gu, '$1 $2').replace(new RegExp(LIXO.source, 'g'), ' ').replace(/\b\d+\b/g, ' ').split(/\s+/).filter(Boolean)
  const resto = palavras.filter((w) => !NAO_NOME.test(foldText(w)) && !/^(enviado|recebido|transferencia|outra|if|de|para|-)$/i.test(foldText(w)))
  return resto.length ? limparNome(resto.join(' ')) : ''
}

export function lerDescricao(texto: string): LidoDoBanco {
  const forma = formaDoTexto(texto)
  const semNome = forma === 'tarifa' || forma === 'rendimento'
  return { forma, contraparte: semNome ? '' : contraparteDoTexto(texto), documento: documentoDoTexto(texto) }
}
