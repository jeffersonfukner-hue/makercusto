// Perguntas e respostas (Mais > Ajuda). O texto fica em docs/AJUDA.md para o dono editar sem mexer em código.
import { foldText } from './texto'

export type Bloco = { tipo: 'p'; texto: string } | { tipo: 'lista'; itens: string[] }
export interface Pergunta { id: string; pergunta: string; resposta: Bloco[]; busca: string }
export interface Assunto { titulo: string; perguntas: Pergunta[] }

export const idPergunta = (p: string) => foldText(p).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)

export function parseFaq(md: string): Assunto[] {
  const out: Assunto[] = []
  let a: Assunto | null = null
  let q: Pergunta | null = null
  for (const raw of md.split('\n')) {
    const l = raw.trim()
    const h2 = /^##\s+(.+)$/.exec(l)
    const h3 = /^###\s+(.+)$/.exec(l)
    if (h3 && a) { q = { id: idPergunta(h3[1]), pergunta: h3[1].trim(), resposta: [], busca: '' }; a.perguntas.push(q); continue }
    if (h2) { a = { titulo: h2[1].trim(), perguntas: [] }; out.push(a); q = null; continue }
    if (!q || !l) continue
    const it = /^- (.+)$/.exec(l)
    const ult = q.resposta.at(-1)
    if (it) { if (ult?.tipo === 'lista') ult.itens.push(it[1]); else q.resposta.push({ tipo: 'lista', itens: [it[1]] }) }
    else q.resposta.push({ tipo: 'p', texto: l })
  }
  for (const s of out) for (const p of s.perguntas) p.busca = foldText([p.pergunta, ...p.resposta.flatMap((b) => (b.tipo === 'p' ? [b.texto] : b.itens))].join(' '))
  return out.filter((s) => s.perguntas.length)
}

/** Perguntas que têm todas as palavras buscadas (sem acento, sem maiúscula). */
export function buscarFaq(assuntos: Assunto[], termo: string): Assunto[] {
  const palavras = foldText(termo).split(/\s+/).filter((w) => w.length > 1)
  if (!palavras.length) return assuntos
  return assuntos.map((a) => ({ ...a, perguntas: a.perguntas.filter((p) => palavras.every((w) => p.busca.includes(w))) })).filter((a) => a.perguntas.length)
}

/** Texto com **negrito** em pedaços (sem HTML). */
export const pedacos = (t: string) => t.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((x) => (x.startsWith('**') ? { forte: true, texto: x.slice(2, -2) } : { forte: false, texto: x }))
