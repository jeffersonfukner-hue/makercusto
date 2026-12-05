// Teste guiado dentro do app. As perguntas vêm do docs/QA.md (um lugar só: mudou o roteiro, muda a tela).
// Cada resposta guarda a pergunta e a seção junto, para quem ler depois (o agente) entender mesmo se o roteiro mudar.
import { foldText } from './texto'

export interface ItemQA { id: string; texto: string }
export interface SecaoQA { titulo: string; nota: string; itens: ItemQA[] }
export type StatusQA = '' | 'ok' | 'falhou'
export interface RespostaQA { id: string; secao: string; pergunta: string; status: StatusQA; nota: string; atualizadoEm?: string }

export const MAX_NOTA = 2000
export const ID_GERAL = 'geral'

// id estável: seção + texto, sem acento e sem pontuação (cortado em 80). Mudar o texto da pergunta cria outro item.
export const idItem = (secao: string, texto: string) =>
  `${foldText(secao)}--${foldText(texto)}`.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80)

export function parseQA(md: string): SecaoQA[] {
  const out: SecaoQA[] = []
  let atual: SecaoQA | null = null
  for (const raw of md.split('\n')) {
    const l = raw.trim()
    const h = /^##\s+(.+)$/.exec(l)
    if (h) { atual = { titulo: h[1].trim(), nota: '', itens: [] }; out.push(atual); continue }
    if (!atual) continue
    const it = /^- \[[ xX]\]\s+(.+)$/.exec(l)
    if (it) atual.itens.push({ id: idItem(atual.titulo, it[1]), texto: it[1].trim() })
    else if (l && !l.startsWith('#')) atual.nota = atual.nota ? `${atual.nota} ${l}` : l
  }
  return out.filter((s) => s.itens.length)
}

export function validarResposta(r: RespostaQA): string[] {
  const e: string[] = []
  if (!r.id || r.id.length > 120) e.push('Item inválido.')
  if (!['', 'ok', 'falhou'].includes(r.status)) e.push('Situação inválida.')
  if (r.nota.length > MAX_NOTA) e.push(`Observação com até ${MAX_NOTA} letras.`)
  return e
}

export function resumoQA(secoes: SecaoQA[], resp: Map<string, RespostaQA>) {
  const ids = secoes.flatMap((s) => s.itens.map((i) => i.id))
  const r = ids.map((id) => resp.get(id))
  return {
    total: ids.length,
    ok: r.filter((x) => x?.status === 'ok').length,
    falhou: r.filter((x) => x?.status === 'falhou').length,
    comNota: [...resp.values()].filter((x) => x.nota.trim()).length,
    /** Anotações só dos itens deste roteiro (as tarefas e o teste guiado dividem a mesma tabela). */
    comNotaAqui: r.filter((x) => x?.nota.trim()).length,
  }
}

export function parseRespostas(raw: string | null): RespostaQA[] {
  try {
    const l = JSON.parse(raw ?? '[]')
    return Array.isArray(l) ? l.filter((x) => x && typeof x.id === 'string' && typeof x.nota === 'string' && validarResposta(x).length === 0) : []
  } catch { return [] }
}

// Grava uma resposta na lista (troca a do mesmo item). Item sem situação e sem nota sai da lista.
export function gravar(l: RespostaQA[], r: RespostaQA): RespostaQA[] {
  const resto = l.filter((x) => x.id !== r.id)
  return r.status || r.nota.trim() ? [...resto, r] : resto
}
