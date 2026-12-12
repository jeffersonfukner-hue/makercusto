// Achados: anúncios de marketplace que alguém achou interessantes, com o link do STL (MakerWorld, Printables...) ao lado.
// Pedido do dono em 06/12/2026: a esposa garimpa no Mercado Livre e guarda os links para ele analisar depois.
// Os dois links são opcionais, mas pelo menos um é obrigatório. Semente da aba "Pesquisar anúncio" (docs/PLANO_MARKETPLACE.md).
import { checar, mensagens, type Falta } from './faltas'
import { foldText } from './texto'
import { calculateCost, type CostInput } from './cost'
import { precoParaMargem, recebeItem, sinalMargem, taxaItem, type Canal, type Imposto, type Sinal } from './canais'

// Quadro (Kanban) de 10/12/2026: as colunas são as situações, na ordem do caminho de um achado até virar produto.
export type SituacaoAchado = 'nova' | 'analisando' | 'boa' | 'testando' | 'catalogo' | 'descartada'
export const SITUACOES_ACHADO: { value: SituacaoAchado; label: string }[] = [
  { value: 'nova', label: 'Novos' }, { value: 'analisando', label: 'Analisando' }, { value: 'boa', label: 'Vale produzir' },
  { value: 'testando', label: 'Testando' }, { value: 'catalogo', label: 'No catálogo' }, { value: 'descartada', label: 'Descartados' },
]
/** Coluna ao lado (-1 volta, +1 avança). Nas pontas, fica onde está. */
export function moverSituacao(s: SituacaoAchado, passo: -1 | 1): SituacaoAchado {
  const i = SITUACOES_ACHADO.findIndex((x) => x.value === s)
  return SITUACOES_ACHADO[Math.max(0, Math.min(SITUACOES_ACHADO.length - 1, i + passo))].value
}
/** Achados de cada coluna, na ordem das colunas (os mais novos primeiro dentro da coluna). */
export function colunasAchados(l: Achado[]): { situacao: SituacaoAchado; label: string; itens: Achado[] }[] {
  return SITUACOES_ACHADO.map((c) => ({ situacao: c.value, label: c.label, itens: l.filter((a) => a.situacao === c.value) }))
}
/** precoCentavos, vendidos e foto vêm da leitura do anúncio (função ler-anuncio); ficam vazios se não deu para ler. */
export interface Achado { id: string; nome: string; linkAnuncio: string; linkStl: string; obs: string; situacao: SituacaoAchado; criadoEm: string; precoCentavos: number | null; vendidos: string; foto: string
  /** Fase 3: para saber se vale produzir. Gramas e horas de uma peça, ou um produto parecido já calculado (id da linha). */
  gramas: number | null; horas: number | null; produtoId: string }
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
  if (a.linkAnuncio) return tituloDoLink(a.linkAnuncio) || [siteDoLink(a.linkAnuncio), codigoML(a.linkAnuncio)].filter(Boolean).join(' ')
  return tituloDoStl(a.linkStl) || `STL no ${siteDoLink(a.linkStl)}`
}

export function faltasAchado(d: AchadoDraft): Falta[] {
  const l: Falta[] = []; const e = checar(l)
  const an = normalizarLink(d.linkAnuncio), stl = normalizarLink(d.linkStl)
  e('linkAnuncio', !an && !stl, 'Cole pelo menos um link: o do anúncio ou o do STL.')
  e('linkAnuncio', !!an && (!linkValido(an) || an.length > MAX_LINK), 'Link do anúncio inválido. Copie o endereço inteiro.')
  e('linkStl', !!stl && (!linkValido(stl) || stl.length > MAX_LINK), 'Link do STL inválido. Copie o endereço inteiro.')
  e('nome', d.nome.trim().length > 80, 'Nome com até 80 letras.')
  e('obs', d.obs.length > 500, 'Observação com até 500 letras.')
  e('linkAnuncio', d.precoCentavos !== null && (!Number.isInteger(d.precoCentavos) || d.precoCentavos < 0 || d.precoCentavos > 100_000_000), 'Preço do anúncio inválido.')
  e('linkAnuncio', d.vendidos.length > 20 || (!!d.foto && (!/^https:\/\//.test(d.foto) || d.foto.length > MAX_LINK)), 'Dados do anúncio inválidos. Busque de novo.')
  e('gramas', d.gramas !== null && (!Number.isFinite(d.gramas) || d.gramas <= 0 || d.gramas > 100_000), 'Gramas de 1 a 100.000.')
  e('horas', d.horas !== null && (!Number.isFinite(d.horas) || d.horas <= 0 || d.horas > 2_000), 'Horas de máquina maiores que zero.')
  e('produtoId', d.produtoId.length > 60, 'Produto parecido inválido.')
  e('situacao', !SITUACOES_ACHADO.some((x) => x.value === d.situacao), 'Escolha a situação.')
  return l
}
export const validarAchado = (d: AchadoDraft) => mensagens(faltasAchado(d))
export const normalizarAchado = (d: AchadoDraft): AchadoDraft => ({
  nome: d.nome.trim().replace(/\s+/g, ' '), linkAnuncio: normalizarLink(d.linkAnuncio), linkStl: normalizarLink(d.linkStl), obs: d.obs.trim(), situacao: d.situacao,
  precoCentavos: d.precoCentavos, vendidos: d.vendidos.trim(), foto: d.foto.trim(),
  gramas: d.gramas, horas: d.horas, produtoId: d.produtoId.trim(),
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
/** Achados guardados antes da leitura do anúncio não têm preço, vendidos e foto. */
const completar = (x: any) => (x && typeof x === 'object' ? { precoCentavos: null, vendidos: '', foto: '', gramas: null, horas: null, produtoId: '', ...x } : x)
const ehAchado = (x: any): x is Achado => !!x && typeof x.id === 'string' && typeof x.criadoEm === 'string' && typeof x.nome === 'string'
  && typeof x.linkAnuncio === 'string' && typeof x.linkStl === 'string' && typeof x.obs === 'string' && validarAchado(x).length === 0
export function parseAchados(raw: string | null): Achado[] {
  try { const d = JSON.parse(raw ?? '[]'); return Array.isArray(d) ? ordenarAchados(d.map(completar).filter(ehAchado)).slice(0, MAX_ACHADOS) : [] } catch { return [] }
}

/** Título que vem no próprio link completo do Mercado Livre (o texto entre o código e o "_JM", ou antes de /p/ e /up/). Link curto não tem. */
export function tituloDoLink(s: string): string {
  let path = ''
  try { const u = new URL(s); if (siteDoLink(s) !== 'Mercado Livre') return ''; path = decodeURIComponent(u.pathname) } catch { return '' }
  const m = path.match(/MLB-?\d+-(.+?)(?:-_JM|_JM|$)/i) ?? path.match(/^\/([^/]+)\/u?p\/MLB/i)
  if (!m) return ''
  const t = m[1].replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim()
  return t.length < 4 ? '' : (t.charAt(0).toUpperCase() + t.slice(1)).slice(0, 80)
}
/** "45,90" ou "1.234,56" em centavos. */
export function centavosDoTexto(s: string): number | null {
  const m = s.trim().match(/^(\d{1,3}(?:\.\d{3})*|\d+),(\d{2})$/)
  return m ? Number(m[1].replace(/\./g, '')) * 100 + Number(m[2]) : null
}
/** parcial: só o nome, tirado do próprio link (o ML não liberou o anúncio pela API). */
export interface AnuncioLido { titulo: string; preco: string; vendidos: string; foto: string; parcial?: boolean }
/** Junta o que a leitura do anúncio trouxe no rascunho, sem apagar o nome que a pessoa já escreveu. */
export function aplicarLeitura(d: AchadoDraft, l: AnuncioLido): AchadoDraft {
  return { ...d, nome: d.nome.trim() ? d.nome : l.titulo.slice(0, 80), precoCentavos: centavosDoTexto(l.preco), vendidos: l.vendidos.slice(0, 20),
    foto: /^https:\/\//.test(l.foto) && l.foto.length <= MAX_LINK ? l.foto : '' }
}
/** Dá para buscar os dados: link do Mercado Livre. */
export const podeLerAnuncio = (s: string) => siteDoLink(normalizarLink(s)) === 'Mercado Livre'

/** Nome do modelo que vem no próprio link do site de STL (MakerWorld, Printables, Cults...). Os sites bloqueiam a leitura pelo servidor
 *  (testado em 07/12/2026: 403), então o nome sai do endereço. Thingiverse não põe o nome no link. */
export function tituloDoStl(s: string): string {
  let path = ''
  try { path = decodeURIComponent(new URL(s).pathname) } catch { return '' }
  const site = siteDoLink(s)
  const pedacos = path.split('/').filter(Boolean)
  let slug = ''
  if (site === 'MakerWorld' || site === 'Printables') slug = pedacos[pedacos.findIndex((p) => /^models?$/i.test(p)) + 1] ?? ''
  else if (site === 'Cults' || site === 'Thangs' || site === 'MyMiniFactory') slug = pedacos[pedacos.length - 1] ?? ''
  slug = slug.replace(/^\d+-/, '').replace(/-\d+$/, '').replace(/^3d-print-/, '')
  const t = slug.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim()
  return t.length < 3 || /^\d+$/.test(t) ? '' : (t.charAt(0).toUpperCase() + t.slice(1)).slice(0, 80)
}

// ---------- Fase 3 (07/12/2026): vale produzir este anúncio? ----------
/** Oficina de exemplo (os mesmos valores iniciais da calculadora), para quem ainda não salvou nenhum cálculo. */
export const OFICINA_EXEMPLO: CostInput = { grams: 50, pricePerKg: 100, hours: 3, watts: 150, tariff: 1.03, printerPrice: 3500, lifetimeHours: 3000,
  laborMinutes: 10, laborRate: 20, failurePct: 10, quantity: 1, marginPct: 50 }
/** A oficina do último cálculo salvo (filamento, energia, impressora, mão de obra, falhas). */
export const oficinaBase = (salvos: { savedAt: string; input: CostInput }[]): { base: CostInput; exemplo: boolean } => {
  const ult = [...salvos].sort((a, b) => b.savedAt.localeCompare(a.savedAt))[0]
  return ult ? { base: ult.input, exemplo: false } : { base: OFICINA_EXEMPLO, exemplo: true }
}
/** Custo de UMA peça só com gramas e horas, usando o resto da oficina (filamento, energia, impressora, mão de obra, falhas) do cálculo base. */
export function custoEstimado(base: CostInput, gramas: number, horas: number): number {
  return calculateCost({ ...base, grams: gramas, hours: horas, quantity: 1, soldPrice: undefined, bought: [], lines: undefined }).unit
}
/** Canal para comparar: o cadastrado com o nome do site do anúncio (Mercado Livre, Shopee...). */
export function canalDoAchado(a: Pick<Achado, 'linkAnuncio'>, canais: Canal[]): Canal | undefined {
  const site = foldText(siteDoLink(a.linkAnuncio))
  return site ? canais.find((c) => foldText(c.nome) === site) : undefined
}
export interface AnaliseAchado { preco: number; custo: number; taxa: number; imposto: number; recebe: number; lucro: number; margem: number; sinal: Sinal; precoMeta: number | null; origemCusto: 'produto' | 'estimado' }
/** Cobrando o preço do anúncio, quanto sobra no canal dele. Sem preço, sem custo ou sem canal: null (a tela diz o que falta). */
export function analisarAchado(a: Pick<Achado, 'precoCentavos' | 'gramas' | 'horas' | 'produtoId'>, canal: Canal | undefined, custoProduto: number | undefined,
  base: CostInput, metaPct: number, imp: Imposto): AnaliseAchado | null {
  if (!canal || a.precoCentavos === null || a.precoCentavos <= 0) return null
  const origemCusto = custoProduto !== undefined ? 'produto' : a.gramas !== null && a.horas !== null ? 'estimado' : null
  if (!origemCusto) return null
  const custo = origemCusto === 'produto' ? custoProduto! : custoEstimado(base, a.gramas!, a.horas!)
  const preco = a.precoCentavos, taxa = taxaItem(canal, preco), recebe = recebeItem(canal, preco, imp)
  const lucro = recebe - custo, margem = lucro / preco
  return { preco, custo, taxa, imposto: preco - taxa - recebe, recebe, lucro, margem, sinal: sinalMargem(margem, metaPct), precoMeta: precoParaMargem(canal, custo, metaPct, imp), origemCusto }
}
