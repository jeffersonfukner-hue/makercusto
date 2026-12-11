// Anúncios (fase 1 do Estúdio, aprovada pelo dono em 10/12/2026; plano em docs/PLANO_ESTUDIO.md).
// Cada produto tem uma ficha (medidas, material, cuidados, STL) e um anúncio por canal (título, descrição, fotos).
// O app não chama IA (sem custo): monta o prompt com os números do app, a pessoa cola numa IA e cola a resposta de volta.
import { foldText } from './texto'

/** Canais da fase 1 (dono: Mercado Livre e Shopee). Limite do título conferido em 10/12/2026:
 * Mercado Livre 60 (várias fontes); Shopee aparece como 100 ou 120 conforme a fonte, então 100 (cabe nos dois). */
export const CANAIS_ANUNCIO = [
  { nome: 'Mercado Livre', limiteTitulo: 60 },
  { nome: 'Shopee', limiteTitulo: 100 },
] as const
export type CanalAnuncio = (typeof CANAIS_ANUNCIO)[number]['nome']
/** Registro da ficha do produto (não é canal). */
export const FICHA = 'ficha'

export interface FichaAnuncio { medidas: string; material: string; cuidados: string; linkStl: string }
export interface TextoAnuncio { titulo: string; descricao: string; fotos: string }
export interface Anuncio { id: string; produto: string; canal: typeof FICHA | CanalAnuncio; dados: FichaAnuncio | TextoAnuncio; atualizadoEm: string }
export type AnuncioDraft = Omit<Anuncio, 'id' | 'atualizadoEm'>

export const fichaVazia = (): FichaAnuncio => ({ medidas: '', material: '', cuidados: '', linkStl: '' })
export const textoVazio = (): TextoAnuncio => ({ titulo: '', descricao: '', fotos: '' })
export const MAX_DESCRICAO = 5000

const mesmo = (a: string, b: string) => foldText(a.trim()) === foldText(b.trim())
export const limiteTitulo = (c: CanalAnuncio) => CANAIS_ANUNCIO.find((x) => x.nome === c)!.limiteTitulo

/** Ficha e textos de um produto, já com os vazios no lugar do que não foi salvo. */
export function doProduto(l: Anuncio[], produto: string) {
  const deste = l.filter((a) => mesmo(a.produto, produto))
  const reg = (c: string) => deste.find((a) => a.canal === c)
  const ficha = { ...fichaVazia(), ...(reg(FICHA)?.dados as FichaAnuncio | undefined) }
  const textos = Object.fromEntries(CANAIS_ANUNCIO.map((c) => [c.nome, { ...textoVazio(), ...(reg(c.nome)?.dados as TextoAnuncio | undefined) }])) as Record<CanalAnuncio, TextoAnuncio>
  return { ficha, textos, registro: reg }
}

/** Canais que já têm título salvo, para a lista de produtos. */
export const canaisProntos = (l: Anuncio[], produto: string): CanalAnuncio[] =>
  CANAIS_ANUNCIO.filter((c) => l.some((a) => a.canal === c.nome && mesmo(a.produto, produto) && (a.dados as TextoAnuncio).titulo?.trim())).map((c) => c.nome)

/** Produtos diferentes com algum registro (é isso que o plano Grátis limita). */
export const produtosComAnuncio = (l: Anuncio[]) => [...new Set(l.map((a) => foldText(a.produto.trim())))]

export interface DadosPrompt {
  produto: string; canal: CanalAnuncio; ficha: FichaAnuncio
  gramas: number; custoCents: number | null; precoCents: number | null; sobraCents: number | null
}
const reais = (c: number) => `R$ ${(c / 100).toFixed(2).replace('.', ',')}`
/** O que falta vai entre [colchetes]: a tela marca em amarelo (mesmo componente das Dicas) e a pessoa troca antes de mandar. */
const ou = (s: string, falta: string) => s.trim() || `[${falta}]`

/** Prompt do passo 6 (anúncio), já com os números do app. A resposta volta num formato que o app separa sozinho (lerResposta). */
export function promptAnuncio(d: DadosPrompt): string {
  const lim = limiteTitulo(d.canal)
  const preco = d.precoCents !== null
    ? `Preço que pretendo cobrar no ${d.canal}: ${reais(d.precoCents)}${d.sobraCents !== null ? ` (com as taxas que tenho cadastradas, sobram ${reais(d.sobraCents)} por venda)` : ''}. Se achar esse preço fora do que o mercado pratica, me diga.`
    : `Preço que pretendo cobrar no ${d.canal}: [preço].`
  return [
    `Escreva o anúncio do produto "${d.produto}", uma peça impressa em 3D, para o ${d.canal}. Pesquise na web as regras atuais de título, descrição e fotos do ${d.canal} e siga.`,
    `O título pode ter no máximo ${lim} caracteres e deve começar pelas palavras que o comprador digita na busca. Não use marca, logo ou personagem de terceiros.`,
    '',
    'Dados do produto:',
    `- Medidas: ${ou(d.ficha.medidas, 'medidas em mm')}`,
    `- Material e cores: ${ou(d.ficha.material, 'material e cores')}`,
    `- Cuidados: ${ou(d.ficha.cuidados, 'cuidados de uso')}`,
    d.gramas > 0 ? `- Peso da peça: ${Math.round(d.gramas)} g` : '',
    d.custoCents !== null ? `- Custo de produção: ${reais(d.custoCents)}` : '',
    '',
    preco,
    '',
    'Responda exatamente neste formato, sem nada antes:',
    'TÍTULO: (uma linha só)',
    'DESCRIÇÃO:',
    '(o texto da descrição, pronto para colar no anúncio)',
    'FOTOS:',
    '(7 fotos que devo tirar, uma por linha, dizendo o que cada uma mostra)',
  ].filter((x, i, a) => x !== '' || a[i - 1] !== '').join('\n')
}

/** Link que abre uma conversa nova no Claude com o prompt já escrito (hipótese: conferir no app do celular). */
export const linkClaude = (prompt: string) => `https://claude.ai/new?q=${encodeURIComponent(prompt)}`

/** Separa a resposta colada em título, descrição e fotos. Aceita com ou sem acento, com negrito (**) e com ":" ou não. */
export function lerResposta(txt: string): TextoAnuncio | null {
  const limpo = txt.replace(/\r/g, '').replace(/\*\*/g, '').replace(/^#+\s*/gm, '')
  const marca = /^\s*(t[ií]tulo|descri[cç][aã]o|fotos)\s*:?\s*/i
  const partes: Record<string, string[]> = {}
  let atual = ''
  for (const linha of limpo.split('\n')) {
    const m = linha.match(marca)
    if (m) {
      atual = foldText(m[1]).startsWith('t') ? 'titulo' : foldText(m[1]).startsWith('d') ? 'descricao' : 'fotos'
      partes[atual] = [linha.slice(m[0].length)]
    } else if (atual) partes[atual].push(linha)
  }
  if (!partes.titulo && !partes.descricao) return null
  const junta = (k: string) => (partes[k] ?? []).join('\n').trim()
  return { titulo: junta('titulo').split('\n')[0].trim().replace(/^["“]|["”]$/g, ''), descricao: junta('descricao'), fotos: junta('fotos') }
}

export function validarTexto(c: CanalAnuncio, t: TextoAnuncio): string[] {
  const e: string[] = []
  if (!t.titulo.trim()) e.push('Escreva o título.')
  if (t.titulo.trim().length > limiteTitulo(c)) e.push(`O título passou de ${limiteTitulo(c)} caracteres (limite do ${c}).`)
  if (t.descricao.length > MAX_DESCRICAO) e.push(`A descrição passou de ${MAX_DESCRICAO} caracteres.`)
  return e
}

/** Junta um registro novo à lista local (sem conta): substitui o do mesmo produto e canal. */
export function gravarLocal(l: Anuncio[], d: AnuncioDraft, id: string): Anuncio[] {
  const agora = new Date().toISOString()
  const resto = l.filter((a) => !(a.canal === d.canal && mesmo(a.produto, d.produto)))
  return [{ id, ...d, produto: d.produto.trim(), atualizadoEm: agora }, ...resto]
}

export function parseAnuncios(s: string | null): Anuncio[] {
  if (!s) return []
  try {
    const v = JSON.parse(s)
    if (!Array.isArray(v)) return []
    return v.filter((a) => a && typeof a.id === 'string' && typeof a.produto === 'string' && (a.canal === FICHA || CANAIS_ANUNCIO.some((c) => c.nome === a.canal)) && a.dados && typeof a.dados === 'object')
      .map((a) => ({ id: a.id, produto: a.produto, canal: a.canal, dados: a.dados, atualizadoEm: typeof a.atualizadoEm === 'string' ? a.atualizadoEm : '' }))
  } catch { return [] }
}
