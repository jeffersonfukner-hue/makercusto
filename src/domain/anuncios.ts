// Anúncios (fase 1 do Estúdio, aprovada pelo dono em 10/12/2026; plano em docs/PLANO_ESTUDIO.md).
// Cada produto tem uma ficha (medidas, material, cuidados, STL) e um anúncio por canal (título, descrição, fotos).
// O app não chama IA (sem custo): monta o prompt com os números do app, a pessoa cola numa IA e cola a resposta de volta.
import { foldText } from './texto'

/** Canais da fase 1 (dono: Mercado Livre e Shopee). Limite do título conferido em 10/12/2026:
 * Mercado Livre 60 (várias fontes); Shopee aparece como 100, 120 ou 256 conforme a fonte, então 100 (cabe em todos).
 * Fotos por anúncio (27/12/2026, fontes não oficiais): 12 no Mercado Livre, 9 na Shopee. */
export const CANAIS_ANUNCIO = [
  { nome: 'Mercado Livre', limiteTitulo: 60, maxFotos: 12, de: 'do', em: 'no' },
  { nome: 'Shopee', limiteTitulo: 100, maxFotos: 9, de: 'da', em: 'na' },
] as const
export type CanalAnuncio = (typeof CANAIS_ANUNCIO)[number]['nome']
/** Registro da ficha do produto (não é canal). */
export const FICHA = 'ficha'

/** Foto guardada: `id` é o caminho no Storage (na demonstração, a própria imagem em data:). Medida e fundo são lidos ao enviar. */
export interface ImagemAnuncio { id: string; l: number; a: number; branco: boolean }
/** `imagens`: as fotos do produto, as mesmas em todos os canais. */
export interface FichaAnuncio { medidas: string; material: string; cuidados: string; linkStl: string; imagens?: ImagemAnuncio[] }
/** `fotos` é a lista sugerida pela IA (texto). `ordem`: ordem das imagens neste canal (a primeira é a capa). `margem`: em %, null = a do preço salvo no produto. */
export interface TextoAnuncio { titulo: string; descricao: string; fotos: string; ordem?: string[]; margem?: number | null }
export interface Anuncio { id: string; produto: string; canal: typeof FICHA | CanalAnuncio; dados: FichaAnuncio | TextoAnuncio; atualizadoEm: string }
export type AnuncioDraft = Omit<Anuncio, 'id' | 'atualizadoEm'>

export const fichaVazia = (): FichaAnuncio => ({ medidas: '', material: '', cuidados: '', linkStl: '' })
export const textoVazio = (): TextoAnuncio => ({ titulo: '', descricao: '', fotos: '' })
export const MAX_DESCRICAO = 5000

const mesmo = (a: string, b: string) => foldText(a.trim()) === foldText(b.trim())
export const limiteTitulo = (c: CanalAnuncio) => CANAIS_ANUNCIO.find((x) => x.nome === c)!.limiteTitulo
export const maxFotos = (c: CanalAnuncio) => CANAIS_ANUNCIO.find((x) => x.nome === c)!.maxFotos
/** Nome com o artigo certo: "do Mercado Livre", "na Shopee". */
export const comArtigo = (c: CanalAnuncio, qual: 'de' | 'em') => `${CANAIS_ANUNCIO.find((x) => x.nome === c)![qual]} ${c}`
/** Teto de fotos por produto: o maior dos canais. */
export const MAX_IMAGENS = Math.max(...CANAIS_ANUNCIO.map((c) => c.maxFotos))

/** Fotos na ordem do canal. Foto nova, que o canal ainda não ordenou, entra no fim. */
export function imagensDoCanal(ficha: FichaAnuncio, texto?: TextoAnuncio): ImagemAnuncio[] {
  const todas = Array.isArray(ficha.imagens) ? ficha.imagens.filter((i) => i && typeof i.id === 'string') : []
  const ordem = Array.isArray(texto?.ordem) ? texto.ordem : []
  const pos = (i: ImagemAnuncio) => { const p = ordem.indexOf(i.id); return p < 0 ? ordem.length + todas.indexOf(i) : p }
  return [...todas].sort((a, b) => pos(a) - pos(b))
}
/** Leva um item para outra posição (0 = capa). */
export function moverPara<T>(l: T[], de: number, para: number): T[] {
  if (de < 0 || de >= l.length) return l
  const r = [...l]; const [x] = r.splice(de, 1); r.splice(Math.max(0, Math.min(l.length - 1, para)), 0, x)
  return r
}

/** Lado menor recomendado para a foto (Mercado Livre: 1200 px, para o comprador dar zoom). */
export const LADO_FOTO = 1200
const LADO_MAXIMO = 1920
/** Tamanho para guardar: lado menor até 1200 px e lado maior até 1920 px. Nunca aumenta a foto. */
export function tamanhoFoto(l: number, a: number): { l: number; a: number } {
  const f = Math.min(1, LADO_FOTO / Math.min(l, a), LADO_MAXIMO / Math.max(l, a))
  return { l: Math.max(1, Math.round(l * f)), a: Math.max(1, Math.round(a * f)) }
}
/** Fundo branco: pelo menos 85% da borda da foto quase branca. `px` em RGBA. */
export function fundoBranco(px: ArrayLike<number>, l: number, a: number): boolean {
  let total = 0, brancos = 0
  const ver = (x: number, y: number) => { const i = (y * l + x) * 4; total++; if (px[i] >= 240 && px[i + 1] >= 240 && px[i + 2] >= 240) brancos++ }
  for (let x = 0; x < l; x++) { ver(x, 0); ver(x, a - 1) }
  for (let y = 1; y < a - 1; y++) { ver(0, y); ver(l - 1, y) }
  return total > 0 && brancos / total >= 0.85
}

/** Fotos que servem para quase toda peça, quando ainda não há lista feita para o produto. */
export const FOTOS_PADRAO = [
  'Capa: a peça inteira, de frente, em fundo branco',
  'A peça de lado ou na diagonal, para mostrar o volume',
  'O detalhe mais bonito, bem de perto',
  'A peça aberta, ou a parte de dentro ou de trás',
  'Em uso, no lugar onde o comprador vai colocar',
  'Na mão ou ao lado de um objeto comum, para mostrar o tamanho',
  'As cores disponíveis, ou tudo o que vai na caixa',
]
export const COMO_FOTOGRAFAR = [
  { titulo: 'Limpe a peça e a lente.', texto: 'Tire fiapos e restos de suporte. Pano macio na lente do celular.' },
  { titulo: 'Use luz de janela.', texto: 'De dia, sem sol direto, com a janela ao lado da peça. Apague a lâmpada e desligue o flash.' },
  { titulo: 'Monte o fundo branco.', texto: 'Uma cartolina branca encostada na parede e curvada até a mesa, sem dobra. Assim não aparece linha atrás.' },
  { titulo: 'Clareie o lado escuro.', texto: 'Um papel branco em pé, do lado oposto ao da janela.' },
  { titulo: 'Afaste e aproxime.', texto: 'Fique a um metro e use o zoom 2x. De muito perto, a peça entorta.' },
  { titulo: 'Firme o celular.', texto: 'Apoie na altura da peça e use o temporizador de 3 segundos.' },
  { titulo: 'Toque na peça para focar.', texto: 'Se o branco sair cinza, suba um pouco a claridade.' },
]
/** Lista de fotos do produto: a sugerida pela IA (uma por linha, sem o número da frente) ou a padrão. */
export function listaDeFotos(fotos: string): { itens: string[]; daIA: boolean } {
  const itens = [...new Set(fotos.split('\n').map((x) => x.replace(/^\s*(?:\d+\s*[.):-]|[-*•])\s*/, '').trim()).filter(Boolean))]
  return itens.length ? { itens, daIA: true } : { itens: FOTOS_PADRAO, daIA: false }
}

export interface ItemConferir { ok: boolean; texto: string }
/** "Antes de publicar": o que está pronto e o que falta para o canal. */
export function conferirAnuncio(c: CanalAnuncio, ficha: FichaAnuncio, t: TextoAnuncio): ItemConferir[] {
  const fotos = imagensDoCanal(ficha, t); const capa = fotos[0]; const n = t.titulo.trim().length; const lim = limiteTitulo(c); const max = maxFotos(c)
  const r: ItemConferir[] = []
  if (!capa) r.push({ ok: false, texto: 'Colocar as fotos da peça impressa' })
  else {
    r.push({ ok: capa.branco, texto: capa.branco ? 'Capa com fundo branco' : 'Usar uma capa com fundo branco' })
    const grande = Math.min(capa.l, capa.a) >= LADO_FOTO
    r.push({ ok: grande, texto: grande ? `Capa com ${LADO_FOTO} px ou mais` : `Usar uma capa maior: ${LADO_FOTO} px de cada lado (tem ${capa.l} x ${capa.a})` })
    if (fotos.length > max) r.push({ ok: false, texto: `São ${fotos.length} fotos e o canal aceita ${max}: só as primeiras entram` })
  }
  r.push(!n ? { ok: false, texto: 'Escrever o título' } : n > lim ? { ok: false, texto: `Encurtar o título para ${lim} letras` } : { ok: true, texto: `Título dentro de ${lim} letras` })
  r.push(t.descricao.trim() ? { ok: true, texto: 'Descrição preenchida' } : { ok: false, texto: 'Escrever a descrição' })
  const ficou = !!ficha.medidas.trim() && !!ficha.material.trim()
  r.push({ ok: ficou, texto: ficou ? 'Medidas e material na Ficha' : 'Preencher medidas e material na Ficha' })
  return r
}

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
