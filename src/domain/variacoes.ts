// Variações de um produto (docs/PLANO_PRODUTO.md, fase 3). Decisão do dono (04/12/2026): o nome mostra "Família · Variação"
// (ex.: "Caneca do Flamengo · CRF", "Presépio · Em partes"). Sem tabela nova: a família é o começo do nome, até o " · ".
// A comparação mostra custo, preço, lucro, lucro por hora, tempo de máquina, seu tempo e o filamento jogado fora (g e R$).
// Hoje o desperdício é purga e torre (o que o app já lê); o suporte entra quando o leitor de G-code separar o suporte.
import { calculateProduct, parteACalcular, type SavedProduct } from './product'
import { foldText } from './texto'
import type { Linha } from './trabalhos'
import { groupVersions } from './versions'

export const SEP = ' · '
export const familiaDe = (nome: string) => nome.split(SEP)[0].trim()
export const variacaoDe = (nome: string) => (nome.includes(SEP) ? nome.slice(nome.indexOf(SEP) + SEP.length).trim() : 'Original')
export const nomeVariacao = (familia: string, variacao: string) => `${familiaDe(familia)}${SEP}${variacao.trim()}`

export interface Comparacao {
  id: string; nome: string; variacao: string
  custo: number; preco: number; lucro: number; margem: number; lucroHora: number // centavos; margem 0 a 1
  horas: number // horas de máquina por produto
  minutosSeus: number | null // acabamento + montagem (só produto por partes)
  desperdicioG: number | null; desperdicio: number // purga e torre por produto: gramas (só por partes) e centavos
  faltam: string[] // partes ainda a calcular (custo incompleto)
}

/** Versão mais nova de cada variação da mesma família do produto `nome`. */
export function variacoesDe(nome: string, linhas: Linha[], produtos: SavedProduct[]): Comparacao[] {
  const fam = foldText(familiaDe(nome))
  return groupVersions(linhas).map((g) => g.latest).filter((l) => l.kind === 'produto' && foldText(familiaDe(l.name)) === fam).map((l) => {
    const p = l.origem === 'produto' ? produtos.find((x) => x.id === l.id) : undefined
    let minutos: number | null = null, g: number | null = null
    if (p) {
      try { g = calculateProduct(p.input).grams.waste } catch { g = null }
      minutos = p.input.laborMinutes + p.input.parts.filter((x) => !parteACalcular(x)).reduce((t, x) => t + (x.finishMinutes ?? 0) * x.perProduct, 0)
    }
    return { id: l.id, nome: l.name, variacao: variacaoDe(l.name), custo: l.unit, preco: l.price, lucro: l.profitPerUnit, margem: l.price > 0 ? l.profitPerUnit / l.price : 0,
      lucroHora: l.profitPerHour, horas: l.pieces > 0 ? l.hours / l.pieces : l.hours, minutosSeus: minutos, desperdicioG: g, desperdicio: l.comp.waste ?? 0, faltam: l.faltam }
  }).sort((a, b) => a.variacao.localeCompare(b.variacao, 'pt-BR'))
}

const reais = (c: number) => `R$ ${(c / 100).toFixed(2).replace('.', ',')}`
const gramas = (g: number) => `${Math.round(g)} g`
const horas = (h: number) => { const m = Math.round(h * 60); return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min` }

/** Resumo em frases: qual dá mais lucro, qual rende mais por hora de máquina e qual joga menos filamento fora. */
export function frasesComparacao(l: Comparacao[]): string[] {
  const ok = l.filter((x) => !x.faltam.length)
  if (ok.length < 2) return []
  const out: string[] = []
  const porLucro = [...ok].sort((a, b) => b.lucro - a.lucro)
  const [melhor, seg] = porLucro
  if (melhor.lucro > seg.lucro) out.push(`${melhor.variacao} dá mais lucro por produto: ${reais(melhor.lucro - seg.lucro)} a mais que ${seg.variacao}.`)
  const porHora = [...ok].sort((a, b) => b.lucroHora - a.lucroHora)
  if (porHora[0].id !== melhor.id && porHora[0].lucroHora > porHora[1].lucroHora) {
    out.push(`Por hora de máquina, ${porHora[0].variacao} rende mais (${reais(porHora[0].lucroHora)} por hora): bom para quando as impressoras estão cheias.`)
  }
  const comG = ok.filter((x) => x.desperdicioG !== null)
  if (comG.length >= 2) {
    const s = [...comG].sort((a, b) => a.desperdicioG! - b.desperdicioG!)
    const menos = s[0], mais = s[s.length - 1]
    if (mais.desperdicioG! - menos.desperdicioG! >= 1) out.push(`${menos.variacao} joga ${gramas(mais.desperdicioG! - menos.desperdicioG!)} a menos de filamento fora (purga e torre) que ${mais.variacao}: ${reais(mais.desperdicio - menos.desperdicio)} por produto.`)
  }
  const s2 = [...ok].sort((a, b) => a.horas - b.horas)
  if (s2[s2.length - 1].horas - s2[0].horas >= 0.25) out.push(`${s2[s2.length - 1].variacao} leva ${horas(s2[s2.length - 1].horas - s2[0].horas)} a mais de máquina que ${s2[0].variacao}.`)
  const comMin = ok.filter((x) => x.minutosSeus !== null)
  if (comMin.length >= 2) {
    const s3 = [...comMin].sort((a, b) => a.minutosSeus! - b.minutosSeus!)
    if (s3[s3.length - 1].minutosSeus! - s3[0].minutosSeus! >= 1) out.push(`${s3[s3.length - 1].variacao} pede ${Math.round(s3[s3.length - 1].minutosSeus! - s3[0].minutosSeus!)} min a mais do seu tempo (acabamento e montagem).`)
  }
  return out
}
