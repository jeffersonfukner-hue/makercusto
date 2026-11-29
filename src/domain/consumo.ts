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
export interface Registro { id: string; quando: string; nome: string; qtd: number; descontos: Desconto[] }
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

export function parseRegistros(raw: string | null): Registro[] {
  try {
    const l = JSON.parse(raw ?? '[]')
    return Array.isArray(l) ? l.filter((x) => x && typeof x.id === 'string' && Array.isArray(x.descontos)).slice(0, MAX_REGISTROS) : []
  } catch { return [] }
}
