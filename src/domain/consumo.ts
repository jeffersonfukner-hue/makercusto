// Desconto de consumo por rolo. Regra do dono (29/11/2026): ao registrar uma produção, o filamento gasto sai do rolo
// "em uso" daquela cor. Quando o rolo zera ele vira "acabou" e o próximo da mesma cor assume (reserva primeiro, depois
// o mais antigo). Sem rolo para a cor, nada é descontado e o app avisa. Gramas inteiras, arredondadas para cima.
import { foldText } from './texto'
import { statusDe, type Filament, type StatusRolo } from './filament'

export interface Uso { cor: string; g: number }
export interface Desconto { id: string; nome: string; g: number; restante: number; acabou: boolean; antes: StatusRolo }
export interface ResultadoConsumo { rolos: Filament[]; descontos: Desconto[]; faltou: Uso[] }

export const restanteG = (f: Pick<Filament, 'weightG' | 'usedG'>) => Math.max(0, f.weightG - (f.usedG ?? 0))

const mesmaCor = (f: Filament, cor: string) => {
  const c = foldText(cor.trim())
  return c === '' ? true : !!f.color && foldText(f.color).startsWith(c)
}
const ordem = { em_uso: 0, reserva: 1, novo: 2, acabou: 9 } as const

// Rolos da cor que ainda têm filamento: em uso, depois reserva, depois novo; dentro de cada grupo, o mais antigo primeiro.
export function candidatos(rolos: Filament[], cor: string): Filament[] {
  return rolos.filter((f) => statusDe(f) !== 'acabou' && restanteG(f) > 0 && mesmaCor(f, cor))
    .sort((a, b) => ordem[statusDe(a)] - ordem[statusDe(b)] || a.boughtAt.localeCompare(b.boughtAt))
}

export function consumir(rolos: Filament[], usos: Uso[]): ResultadoConsumo {
  const mapa = new Map(rolos.map((f) => [f.id, { ...f }]))
  const feitos = new Map<string, Desconto>()
  const faltou: Uso[] = []
  for (const u of usos) {
    let falta = Math.ceil(u.g - 1e-9)
    if (!(falta > 0)) continue
    for (const c of candidatos([...mapa.values()], u.cor)) {
      if (falta <= 0) break
      const f = mapa.get(c.id)!
      const antes = statusDe(f)
      const tira = Math.min(falta, restanteG(f))
      f.usedG = (f.usedG ?? 0) + tira
      f.status = restanteG(f) <= 0 ? 'acabou' : 'em_uso'
      falta -= tira
      const d = feitos.get(f.id) ?? { id: f.id, nome: f.name, g: 0, restante: 0, acabou: false, antes }
      d.g += tira; d.restante = restanteG(f); d.acabou = f.status === 'acabou'
      feitos.set(f.id, d)
    }
    if (falta > 0) faltou.push({ cor: u.cor, g: falta })
  }
  const mudou = new Set(feitos.keys())
  return { rolos: rolos.map((f) => (mudou.has(f.id) ? mapa.get(f.id)! : f)), descontos: [...feitos.values()], faltou }
}

// Registro de uma produção, guardado neste aparelho para poder desfazer.
// insumos: o que saiu do estoque de insumos; pronto: peças que entraram no estoque de produtos prontos (para desfazer).
export interface Registro { id: string; quando: string; nome: string; qtd: number; descontos: Desconto[]; insumos?: { nome: string; qtd: number }[]; pronto?: { nome: string; qtd: number } }
export const MAX_REGISTROS = 20

// Devolve os gramas aos rolos e o status que eles tinham antes. Rolo que não existe mais é ignorado.
export function desfazer(rolos: Filament[], r: Registro): Filament[] {
  const por = new Map(r.descontos.map((d) => [d.id, d]))
  return rolos.map((f) => {
    const d = por.get(f.id)
    if (!d) return f
    const usedG = Math.max(0, (f.usedG ?? 0) - d.g)
    const { status: _s, ...resto } = f
    return { ...resto, usedG, ...(d.antes !== 'novo' ? { status: d.antes } : {}) }
  })
}

export function parseRegistros(raw: string | null, max = MAX_REGISTROS): Registro[] {
  try {
    const l = JSON.parse(raw ?? '[]')
    return Array.isArray(l) ? l.filter((x) => x && typeof x.id === 'string' && Array.isArray(x.descontos)).slice(0, max) : []
  } catch { return [] }
}

// Preço por rolo com validade (29/11/2026): o preço que vale para uma cor é o do rolo que está sendo gasto.
// A ordem é a mesma do desconto de consumo (em uso, reserva, novo; o mais antigo primeiro). Quando ele acaba,
// o próximo da fila assume e o preço dele passa a valer. Trabalhos já salvos guardam o preço da época.
export function roloVigente(rolos: Filament[], cor: string): Filament | undefined {
  return cor.trim() ? candidatos(rolos, cor)[0] : undefined
}

export type Vigencia = 'agora' | 'proximo' | 'fila' | 'encerrado'
export const VIGENCIA_LABEL: Record<Vigencia, string> = { agora: 'Vale agora', proximo: 'Vale depois', fila: 'Na fila', encerrado: 'Encerrado' }

// Situação do preço de cada rolo, agrupando por cor (mesma escrita, sem acento e sem maiúscula).
export function vigencias(rolos: Filament[]): Map<string, Vigencia> {
  const out = new Map<string, Vigencia>()
  const grupos = new Map<string, Filament[]>()
  for (const f of rolos) {
    if (statusDe(f) === 'acabou' || restanteG(f) <= 0) { out.set(f.id, 'encerrado'); continue }
    const k = foldText(f.color.trim())
    grupos.set(k, [...(grupos.get(k) ?? []), f])
  }
  for (const l of grupos.values()) {
    l.sort((a, b) => ordem[statusDe(a)] - ordem[statusDe(b)] || a.boughtAt.localeCompare(b.boughtAt))
      .forEach((f, i) => out.set(f.id, i === 0 ? 'agora' : i === 1 ? 'proximo' : 'fila'))
  }
  return out
}

// Depois de um desconto: para cada rolo que acabou, qual rolo assume a cor e se o preço por kg muda.
export interface TrocaPreco { acabou: string; cor: string; antes: number; proximo?: { nome: string; precoKg: number } }
export function trocasDePreco(r: ResultadoConsumo, precoKg: (f: Filament) => number): TrocaPreco[] {
  return r.descontos.filter((d) => d.acabou).map((d) => {
    const f = r.rolos.find((x) => x.id === d.id)!
    const prox = f.color.trim() ? candidatos(r.rolos, f.color).find((x) => foldText(x.color) === foldText(f.color)) : undefined
    return { acabou: f.name, cor: f.color, antes: precoKg(f), ...(prox ? { proximo: { nome: prox.name, precoKg: precoKg(prox) } } : {}) }
  })
}
