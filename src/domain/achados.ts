// Achados: anúncios de marketplace que alguém achou interessantes, com o link do STL (MakerWorld, Printables...) ao lado.
// Pedido do dono em 06/12/2026: a esposa garimpa no Mercado Livre e guarda os links para ele analisar depois.
// Os dois links são opcionais, mas pelo menos um é obrigatório. Semente da aba "Pesquisar anúncio" (docs/PLANO_MARKETPLACE.md).
import { checar, mensagens, type Falta } from './faltas'
import { foldText } from './texto'

export type SituacaoAchado = 'nova' | 'boa' | 'descartada'
export const SITUACOES_ACHADO: { value: SituacaoAchado; label: string }[] = [
  { value: 'nova', label: 'Analisar' }, { value: 'boa', label: 'Vale produzir' }, { value: 'descartada', label: 'Descartada' },
]
export interface Achado { id: string; nome: string; linkAnuncio: string; linkStl: string; obs: string; situacao: SituacaoAchado; criadoEm: string }
export type AchadoDraft = Omit<Achado, 'id' | 'criadoEm'>
export const MAX_ACHADOS = 500
export const MAX_LINK = 500

/** Link colado: tira espaços e põe https:// se faltar. Vazio continua vazio. */
export function normalizarLink(s: string): string {
  const t = s.trim().replace(/\s+/g, '')
  if (!t) return ''
  return /^https?:\/\//i.test(t) ? t : `https://${t}`
}
export function linkValido(s: string): boolean {
  if (!s) return true
  try { const u = new URL(s); return (u.protocol === 'https:' || u.protocol === 'http:') && u.hostname.includes('.') } catch { return false }
}

// Site de cada link, pelo endereço. A lista cobre os marketplaces e os sites de STL mais usados no Brasil.
const SITES: [RegExp, string][] = [
  [/(^|\.)mercadoli(vre|bre)\.com(\.br)?$|(^|\.)meli\.la$/, 'Mercado Livre'],
  [/(^|\.)shopee\.com\.br$|(^|\.)shp\.ee$/, 'Shopee'],
  [/(^|\.)tiktok\.com$/, 'TikTok Shop'],
  [/(^|\.)amazon\.com(\.br)?$|(^|\.)amzn\.to$/, 'Amazon'],
  [/(^|\.)magazineluiza\.com\.br$|(^|\.)magalu\.com$/, 'Magalu'],
  [/(^|\.)elo7\.com\.br$/, 'Elo7'],
  [/(^|\.)aliexpress\.com$/, 'AliExpress'],
  [/(^|\.)etsy\.com$/, 'Etsy'],
  [/(^|\.)makerworld\.com(\.cn)?$/, 'MakerWorld'],
  [/(^|\.)printables\.com$/, 'Printables'],
  [/(^|\.)thingiverse\.com$/, 'Thingiverse'],
  [/(^|\.)cults3d\.com$/, 'Cults'],
  [/(^|\.)thangs\.com$/, 'Thangs'],
  [/(^|\.)myminifactory\.com$/, 'MyMiniFactory'],
]
export function siteDoLink(s: string): string {
  if (!s) return ''
  try {
    const h = new URL(s).hostname.toLowerCase().replace(/^www\./, '')
    return SITES.find(([re]) => re.test(h))?.[1] ?? h
  } catch { return '' }
}
/** Código do anúncio do Mercado Livre (MLB...), quando o link traz. Link curto de compartilhar não traz. */
export function codigoML(s: string): string {
  const m = s.toUpperCase().match(/MLB-?(\d{6,})/)
  return m ? `MLB${m[1]}` : ''
}
/** Chave para não repetir o mesmo anúncio: o código do ML ou o endereço sem a parte de rastreio. */
export function chaveAnuncio(s: string): string {
  if (!s) return ''
  const c = codigoML(s)
  if (c) return c
  try { const u = new URL(s); return `${u.hostname.replace(/^www\./, '')}${u.pathname}`.toLowerCase().replace(/\/$/, '') } catch { return s.toLowerCase() }
}
/** Nome para mostrar: o que a pessoa escreveu ou o site e o código. */
export function tituloAchado(a: Pick<Achado, 'nome' | 'linkAnuncio' | 'linkStl'>): string {
  if (a.nome.trim()) return a.nome.trim()
  if (a.linkAnuncio) return [siteDoLink(a.linkAnuncio), codigoML(a.linkAnuncio)].filter(Boolean).join(' ')
  return `STL no ${siteDoLink(a.linkStl)}`
}

export function faltasAchado(d: AchadoDraft): Falta[] {
  const l: Falta[] = []; const e = checar(l)
  const an = normalizarLink(d.linkAnuncio), stl = normalizarLink(d.linkStl)
  e('linkAnuncio', !an && !stl, 'Cole pelo menos um link: o do anúncio ou o do STL.')
  e('linkAnuncio', !!an && (!linkValido(an) || an.length > MAX_LINK), 'Link do anúncio inválido. Copie o endereço inteiro.')
  e('linkStl', !!stl && (!linkValido(stl) || stl.length > MAX_LINK), 'Link do STL inválido. Copie o endereço inteiro.')
  e('nome', d.nome.trim().length > 80, 'Nome com até 80 letras.')
  e('obs', d.obs.length > 500, 'Observação com até 500 letras.')
  e('situacao', !SITUACOES_ACHADO.some((x) => x.value === d.situacao), 'Escolha a situação.')
  return l
}
export const validarAchado = (d: AchadoDraft) => mensagens(faltasAchado(d))
export const normalizarAchado = (d: AchadoDraft): AchadoDraft => ({
  nome: d.nome.trim().replace(/\s+/g, ' '), linkAnuncio: normalizarLink(d.linkAnuncio), linkStl: normalizarLink(d.linkStl), obs: d.obs.trim(), situacao: d.situacao,
})
/** Outro achado com o mesmo anúncio (para avisar antes de repetir). */
export function repetido(l: Achado[], d: AchadoDraft, ignorarId?: string): Achado | undefined {
  const k = chaveAnuncio(normalizarLink(d.linkAnuncio))
  if (!k) return undefined
  return l.find((a) => a.id !== ignorarId && chaveAnuncio(a.linkAnuncio) === k)
}
/** Mais novos primeiro. */
export const ordenarAchados = (l: Achado[]) => [...l].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
export function addAchado(l: Achado[], d: AchadoDraft, id: string, agora = new Date().toISOString()): Achado[] {
  const e = validarAchado(d)
  if (e.length) throw new Error(e[0])
  if (l.length >= MAX_ACHADOS) throw new Error(`Limite de ${MAX_ACHADOS} achados. Exclua os descartados.`)
  if (repetido(l, d)) throw new Error('Esse anúncio já está na lista.')
  return ordenarAchados([...l, { id, criadoEm: agora, ...normalizarAchado(d) }])
}
/** Busca por nome, site, código, link ou observação, sem diferença de acento. */
export function filtrarAchados(l: Achado[], busca: string, situacao: SituacaoAchado | 'todas'): Achado[] {
  const q = foldText(busca.trim())
  return l.filter((a) => (situacao === 'todas' || a.situacao === situacao)
    && (!q || foldText([tituloAchado(a), a.linkAnuncio, a.linkStl, a.obs, siteDoLink(a.linkAnuncio), siteDoLink(a.linkStl)].join(' ')).includes(q)))
}
const ehAchado = (x: any): x is Achado => !!x && typeof x.id === 'string' && typeof x.criadoEm === 'string' && typeof x.nome === 'string'
  && typeof x.linkAnuncio === 'string' && typeof x.linkStl === 'string' && typeof x.obs === 'string' && validarAchado(x).length === 0
export function parseAchados(raw: string | null): Achado[] {
  try { const d = JSON.parse(raw ?? '[]'); return Array.isArray(d) ? ordenarAchados(d.filter(ehAchado)).slice(0, MAX_ACHADOS) : [] } catch { return [] }
}
