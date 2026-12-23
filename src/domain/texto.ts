// Padrão de escrita: todo nome (filamento, cor, marca, fornecedor, item...) fica em "Título".
// Descrições e observações não passam por aqui.
const CONNECTORS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'com', 'em', 'no', 'na', 'nos', 'nas', 'para', 'ou'])
// Siglas de material e de uso comum no hobby: sempre em maiúsculas.
const ACRONYMS = new Set(['pla', 'petg', 'abs', 'asa', 'tpu', 'pva', 'hips', 'pa', 'pc', 'cf', 'gf', 'led', 'usb', 'uv', 'rgb'])

// Sem acento e sem diferença de maiúscula: serve para comparar e buscar.
export const foldText = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

const upperFirstLetter = (w: string) => {
  const lower = w.toLowerCase()
  const i = lower.search(/\p{L}/u)
  return i < 0 ? w : lower.slice(0, i) + lower[i].toLocaleUpperCase('pt-BR') + lower.slice(i + 1)
}

function cap(w: string, first: boolean): string {
  if (!w) return w
  const core = w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  if (ACRONYMS.has(core)) return w.toUpperCase()
  // Medida com número e unidade (500ml, 1kg, 10cm, 1,75mm, 2l): unidade sempre em minúsculas.
  if (/^\d+([.,]\d+)?(ml|l|g|kg|mg|mm|cm|m|w|v)$/i.test(w)) return w.toLowerCase()
  if (!first && CONNECTORS.has(core)) return w.toLowerCase()
  const hasLower = w !== w.toUpperCase()
  const hasUpper = w !== w.toLowerCase()
  // Maiúscula no meio da palavra (eSun, GTMax3D): foi escrito assim de propósito.
  if (hasLower && hasUpper && w.slice(1) !== w.slice(1).toLowerCase()) return w
  // Tudo em maiúsculas: até 3 letras é sigla ou modelo (SE, V3, CRF); acima disso é só caps lock.
  if (!hasLower && w.replace(/[^\p{L}]/gu, '').length <= 3) return w
  return upperFirstLetter(w)
}

// "preto fosco", "PRETO FOSCO" e "Preto fosco" viram "Preto Fosco". "de", "da", "e"... ficam em minúscula.
export function titleCase(s: string): string {
  // Texto todo em maiúsculas com palavra longa (COR DE ROSA) é caps lock: trata como minúsculas (siglas conhecidas voltam).
  if (s === s.toUpperCase() && /\p{L}{4,}/u.test(s)) s = s.toLowerCase()
  return s.trim().split(/\s+/).filter(Boolean)
    .map((w, i) => w.split(/([-/])/).map((p, j) => (/^[-/]$/.test(p) ? p : cap(p, i === 0 && j === 0))).join(''))
    .join(' ')
}

// Botão "Aa": a pessoa escolhe a escrita de um texto livre (nome na peça, observação). Diferente do `titleCase`, não protege siglas:
// faz exatamente o que a opção diz. Só "de", "da", "e"... ficam em minúscula no meio do nome (Maria da Silva).
export type Caixa = 'inicial' | 'iniciais' | 'maiusculas' | 'minusculas'
export const OPCOES_CAIXA: { value: Caixa; label: string }[] = [
  { value: 'inicial', label: 'Inicial maiúscula' },
  { value: 'iniciais', label: 'Todas Iniciais Maiúsculas' },
  { value: 'maiusculas', label: 'TUDO MAIÚSCULO' },
  { value: 'minusculas', label: 'tudo minúsculo' },
]
const maiuscula = (s: string) => s.toLocaleUpperCase('pt-BR')
export function mudarCaixa(texto: string, caixa: Caixa): string {
  if (caixa === 'maiusculas') return maiuscula(texto)
  const t = texto.toLocaleLowerCase('pt-BR')
  if (caixa === 'minusculas') return t
  // Começo de cada linha (lista de nomes) e de cada frase.
  if (caixa === 'inicial') return t.replace(/(^|\n|[.!?]\s)([^\p{L}\p{N}\n]*)(\p{L})/gu, (_, a: string, b: string, c: string) => a + b + maiuscula(c))
  return t.split('\n').map((linha) => {
    let primeira = true
    return linha.replace(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu, (p, i: number) => {
      const inicio = primeira; primeira = false
      if (!inicio && (CONNECTORS.has(p) || (p.length === 1 && /['’]/.test(linha[i - 1] ?? '')))) return p
      return maiuscula(p[0]) + p.slice(1)
    })
  }).join('\n')
}
