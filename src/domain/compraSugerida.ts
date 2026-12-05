// Sugestão de compra (parte 2 do plano financeiro, 04/12/2026).
// Filamento: soma o que a fila (não feito) e os pedidos abertos ainda vão gastar por cor e compara com o que resta nos rolos.
// Sem falta, mas com a cor no fim (menos de 150 g somando todos os rolos), sugere 1 rolo.
// Insumo: quantidade no "Avisar em" ou abaixo; sugere repor até o dobro do aviso (hipótese, ajustável depois).
// Preço e loja vêm da última compra da mesma cor (filamento) ou do cadastro (insumo).
import { candidatos, restanteG } from './consumo'
import { statusDe, type Filament } from './filament'
import { impressoesPara, usosDoItem, type FaltaImprimir, type ItemFila } from './fila'
import type { Supply } from './supply'
import { foldText, titleCase } from './texto'

export const POUCO_G = 150
export interface SugestaoFilamento { tipo: 'filamento'; cor: string; precisa: number; resta: number; rolos: number; motivo: string; loja: string; custo: number | null }
export interface SugestaoInsumo { tipo: 'insumo'; nome: string; tem: number; minimo: number; comprar: number; motivo: string; loja: string; custo: number | null }
export type Sugestao = SugestaoFilamento | SugestaoInsumo
export interface CompraSugerida { itens: Sugestao[]; total: number; semPreco: number }

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

/** Gramas por cor que ainda vão sair dos rolos: fila não feita + peças dos pedidos que ainda nem entraram na fila. */
export function gramasPorCor(fila: ItemFila[], faltas: FaltaImprimir[]): Map<string, { cor: string; g: number }> {
  const out = new Map<string, { cor: string; g: number }>()
  const somar = (cor: string, g: number) => {
    const k = foldText(cor.trim()); if (!k || !(g > 0)) return
    const o = out.get(k) ?? { cor: titleCase(cor.trim()), g: 0 }
    o.g += g; out.set(k, o)
  }
  for (const f of fila) if (f.status !== 'feito') for (const u of usosDoItem(f)) somar(u.cor, u.g)
  for (const f of faltas) {
    const placas = impressoesPara(f.falta, f.parte.pecasPorImpressao)
    for (const c of f.parte.cores) somar(c.cor, c.g * placas)
  }
  return out
}

/** Rolo mais recente da cor (qualquer status), para saber loja, preço e peso da última compra. */
function ultimoRolo(rolos: Filament[], cor: string): Filament | undefined {
  const c = foldText(cor.trim())
  return rolos.filter((f) => f.color && foldText(f.color).startsWith(c)).sort((a, b) => b.boughtAt.localeCompare(a.boughtAt))[0]
}

export function compraSugerida(p: { rolos: Filament[]; fila: ItemFila[]; faltas: FaltaImprimir[]; insumos: Supply[] }): CompraSugerida {
  const itens: Sugestao[] = []
  const precisa = gramasPorCor(p.fila, p.faltas)
  const cores = new Map(precisa)
  for (const f of p.rolos) if (statusDe(f) !== 'acabou' && f.color.trim()) {
    const k = foldText(f.color.trim()); if (!cores.has(k)) cores.set(k, { cor: titleCase(f.color.trim()), g: 0 })
  }
  for (const { cor, g } of cores.values()) {
    const resta = candidatos(p.rolos, cor).reduce((t, r) => t + restanteG(r), 0)
    const ult = ultimoRolo(p.rolos, cor)
    const peso = ult && ult.weightG > 0 ? ult.weightG : 1000
    let rolos = 0, motivo = ''
    if (g > resta + 0.5) {
      rolos = Math.ceil((g - resta) / peso)
      motivo = `Fila e pedidos gastam ${Math.round(g)} g; restam ${Math.round(resta)} g`
    } else if (resta - g < POUCO_G) {
      rolos = 1
      motivo = g > 0 ? `Depois da fila e dos pedidos sobram ${Math.round(resta - g)} g` : `Restam só ${Math.round(resta)} g`
    }
    if (rolos) itens.push({ tipo: 'filamento', cor, precisa: Math.round(g), resta: Math.round(resta), rolos, motivo, loja: ult?.supplier ?? '', custo: ult && ult.priceCents > 0 ? ult.priceCents * rolos : null })
  }
  for (const s of p.insumos) {
    if (!(s.min > 0) || s.qty > s.min) continue
    const comprar = Math.max(1, s.min * 2 - s.qty)
    itens.push({ tipo: 'insumo', nome: s.name, tem: s.qty, minimo: s.min, comprar, motivo: `Tem ${s.qty}, avisar em ${s.min}`, loja: s.supplier, custo: s.costCents > 0 ? s.costCents * comprar : null })
  }
  // Primeiro o que falta para a fila e os pedidos, depois o resto.
  const peso = (x: Sugestao) => (x.tipo === 'filamento' && x.precisa > x.resta ? 0 : x.tipo === 'filamento' ? 1 : 2)
  itens.sort((a, b) => peso(a) - peso(b))
  return { itens, total: itens.reduce((t, x) => t + (x.custo ?? 0), 0), semPreco: itens.filter((x) => x.custo === null).length }
}

export const tituloSugestao = (x: Sugestao) => x.tipo === 'filamento' ? `${x.cor}: ${plural(x.rolos, 'rolo', 'rolos')}` : `${x.nome}: ${x.comprar} un`
