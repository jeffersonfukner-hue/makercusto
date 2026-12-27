// Histórico de anúncios (27/12/2026, pedido do dono): cópia do que foi publicado, para a pessoa avaliar o que deu certo.
// O período de cada um vai até a próxima publicação do mesmo produto no mesmo canal. As vendas saem dos Pedidos.
import { CANAIS_ANUNCIO, type CanalAnuncio } from './anuncios'
import type { Pedido } from './pedidos'
import { foldText } from './texto'

export type Avaliacao = '' | 'certo' | 'medio' | 'errado'
export const AVALIACOES: { id: Exclude<Avaliacao, ''>; nome: string }[] = [{ id: 'certo', nome: 'Deu certo' }, { id: 'medio', nome: 'Mais ou menos' }, { id: 'errado', nome: 'Não deu certo' }]
export const nomeAvaliacao = (a: Avaliacao) => AVALIACOES.find((x) => x.id === a)?.nome ?? 'A avaliar'

export interface Publicado {
  id: string; produto: string; canal: CanalAnuncio; publicadoEm: string // AAAA-MM-DD
  titulo: string; descricao: string; precoCents: number | null; sobraCents: number | null; capa: string; link: string
  avaliacao: Avaliacao; vendasInformadas: number | null; nota: string; criadoEm: string
}
export type PublicadoDraft = Omit<Publicado, 'id' | 'criadoEm'>

const chave = (s: string) => foldText(s.trim())
const maisNovo = (a: Publicado, b: Publicado) => b.publicadoEm.localeCompare(a.publicadoEm) || b.criadoEm.localeCompare(a.criadoEm)
export const ordenarHistorico = (l: Publicado[]) => [...l].sort(maisNovo)
export const historicoDoProduto = (l: Publicado[], produto: string) => ordenarHistorico(l.filter((p) => chave(p.produto) === chave(produto)))

/** Dia em que entrou o anúncio seguinte do mesmo produto e canal. Null = é o que está no ar. */
export function fimDoAnuncio(l: Publicado[], p: Publicado): string | null {
  const serie = historicoDoProduto(l, p.produto).filter((x) => x.canal === p.canal)
  const i = serie.findIndex((x) => x.id === p.id)
  return i > 0 ? serie[i - 1].publicadoEm : null
}
/** Peças vendidas nos Pedidos (sem orçamento e cancelado) enquanto este anúncio estava no ar. No dia da troca, contam para o novo. */
export function vendasDoAnuncio(l: Publicado[], p: Publicado, pedidos: Pedido[]): number {
  const fim = fimDoAnuncio(l, p)
  return pedidos.filter((x) => x.status !== 'cancelado' && x.status !== 'orcamento' && chave(x.canalNome) === chave(p.canal) && x.data >= p.publicadoEm && (!fim || x.data < fim))
    .reduce((s, x) => s + x.itens.filter((i) => chave(i.nome) === chave(p.produto)).reduce((n, i) => n + i.qtd, 0), 0)
}
/** O número que a pessoa digitou vale mais que o contado nos Pedidos. */
export const vendasParaMostrar = (l: Publicado[], p: Publicado, pedidos: Pedido[]) => p.vendasInformadas ?? vendasDoAnuncio(l, p, pedidos)
export const textoVendas = (n: number) => `${n} ${n === 1 ? 'venda' : 'vendas'}`

/** Igual ao que já está no ar: não precisa entrar de novo no histórico. */
export function jaEstaNoAr(l: Publicado[], d: PublicadoDraft): boolean {
  const atual = historicoDoProduto(l, d.produto).find((x) => x.canal === d.canal)
  return !!atual && atual.titulo === d.titulo && atual.descricao === d.descricao && atual.precoCents === d.precoCents && atual.capa === d.capa
}
export function validarPublicado(d: PublicadoDraft): string[] {
  const e: string[] = []
  if (!d.titulo.trim()) e.push('Escreva o título antes de marcar como publicado.')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.publicadoEm) || Number.isNaN(Date.parse(d.publicadoEm))) e.push('Informe o dia em que o anúncio foi publicado.')
  if (d.link.trim() && !/^https?:\/\//i.test(d.link.trim())) e.push('O link do anúncio precisa começar com https://')
  if (d.vendasInformadas !== null && !(Number.isInteger(d.vendasInformadas) && d.vendasInformadas >= 0 && d.vendasInformadas <= 100000)) e.push('Vendas: use um número inteiro, ou deixe vazio.')
  return e
}
export const addPublicado = (l: Publicado[], d: PublicadoDraft, id: string): Publicado[] => [{ id, ...d, criadoEm: new Date().toISOString() }, ...l]

const inteiro = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : null)
const txt = (v: unknown) => (typeof v === 'string' ? v : '')
export function parsePublicados(s: string | null): Publicado[] {
  if (!s) return []
  try {
    const v = JSON.parse(s)
    if (!Array.isArray(v)) return []
    return v.filter((p) => p && typeof p.id === 'string' && typeof p.produto === 'string' && typeof p.titulo === 'string' && typeof p.publicadoEm === 'string' && CANAIS_ANUNCIO.some((c) => c.nome === p.canal))
      .map((p) => ({ id: p.id, produto: p.produto, canal: p.canal, publicadoEm: p.publicadoEm, titulo: p.titulo, descricao: txt(p.descricao), precoCents: inteiro(p.precoCents), sobraCents: inteiro(p.sobraCents), capa: txt(p.capa),
        link: txt(p.link), avaliacao: AVALIACOES.some((a) => a.id === p.avaliacao) ? p.avaliacao : '', vendasInformadas: inteiro(p.vendasInformadas), nota: txt(p.nota), criadoEm: txt(p.criadoEm) }))
  } catch { return [] }
}
