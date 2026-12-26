// Contas do layout "palco" (26/12/2026): o que desenha o preço em camadas, o caminho do dinheiro, os dias de entrega e a fila por impressora.
// Só organiza números que já vêm prontos das outras funções (custo, resultadoMes, fila). Dinheiro em centavos.
import { horasDoItem, type ItemFila } from './fila'
import type { Pedido } from './pedidos'
import type { Composicao } from './trabalhos'

export type ChaveCamada = keyof Composicao | 'lucro'
export interface Camada { chave: ChaveCamada; rotulo: string; valor: number }
const ORDEM: [keyof Composicao, string][] = [['material', 'Material'], ['bought', 'Itens comprados'], ['waste', 'Purga e torre'], ['energy', 'Energia'], ['machine', 'Máquina'], ['labor', 'Seu tempo'], ['failure', 'Falhas']]

/** Preço de uma peça em camadas, de baixo para cima: cada custo e, no topo, o lucro. No prejuízo não há camada de lucro. */
export function camadasDoPreco(comp: Composicao, pecas: number, lucro: number): Camada[] {
  const l: Camada[] = ORDEM.flatMap(([chave, rotulo]) => { const valor = (comp[chave] ?? 0) / Math.max(1, pecas); return valor > 0 ? [{ chave, rotulo, valor }] : [] })
  return lucro > 0 ? [...l, { chave: 'lucro', rotulo: 'Seu lucro', valor: lucro }] : l
}

/** Altura de cada camada: um mínimo para todas aparecerem e o resto proporcional ao valor. Soma sempre `total`. */
export function alturas(valores: number[], total: number, minimo: number): number[] {
  const soma = valores.reduce((a, b) => a + b, 0)
  if (!valores.length || soma <= 0) return valores.map(() => 0)
  const min = Math.min(minimo, total / valores.length)
  const livre = total - min * valores.length
  return valores.map((v) => min + (v / soma) * livre)
}

export interface BarraMes { rotulo: string; valor: number; base: number; altura: number; tipo: 'entra' | 'sai' | 'sobra' | 'ficou' }
/** Caminho do dinheiro no mês. `base` e `altura` de 0 a 1; `zero` é onde fica a linha do zero (mês no vermelho desce abaixo dela). */
export function caminhoDoMes(r: { entrou: number; saiu: number; sobrou: number; retiradas: number; ficou: number }): { barras: BarraMes[]; zero: number } {
  const lo = Math.min(0, r.sobrou, r.ficou); const hi = Math.max(1, r.entrou, r.sobrou)
  const p = (v: number) => (v - lo) / (hi - lo)
  const barra = (rotulo: string, valor: number, a: number, b: number, tipo: BarraMes['tipo']): BarraMes => ({ rotulo, valor, base: p(Math.min(a, b)), altura: Math.abs(p(a) - p(b)), tipo })
  return { zero: p(0), barras: [
    barra('Entrou', r.entrou, 0, r.entrou, 'entra'), barra('Saiu', -r.saiu, r.entrou, r.sobrou, 'sai'), barra('Sobrou', r.sobrou, 0, r.sobrou, 'sobra'),
    ...(r.retiradas ? [barra('Retiradas', -r.retiradas, r.sobrou, r.ficou, 'sai'), barra('Ficou no negócio', r.ficou, 0, r.ficou, 'ficou')] : []),
  ] }
}

const somarDias = (iso: string, n: number) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
/** Os próximos dias, com os pedidos que vencem em cada um. Só dias da janela; atrasados, depois dela e sem data ficam à parte. */
export function agendaEntregas(pedidos: Pedido[], hoje: string, dias = 11): { dias: { dia: string; pedidos: Pedido[] }[]; fora: Pedido[] } {
  const lista = Array.from({ length: dias }, (_, i) => somarDias(hoje, i)).map((dia) => ({ dia, pedidos: pedidos.filter((p) => p.entrega === dia) }))
  const dentro = new Set(lista.flatMap((d) => d.pedidos.map((p) => p.id)))
  return { dias: lista, fora: pedidos.filter((p) => !dentro.has(p.id)).sort((a, b) => (a.entrega || '9999').localeCompare(b.entrega || '9999')) }
}

export interface Trilha { id: string; nome: string; horas: number; itens: { item: ItemFila; horas: number; largura: number }[] }
/** Fila de cada impressora, com a largura de cada impressão (0 a 1) na mesma régua de horas. Impressora apagada com fila continua aparecendo. */
export function trilhas(impressoras: { id: string; name: string }[], fila: ItemFila[]): { trilhas: Trilha[]; regua: number } {
  const abertos = fila.filter((x) => x.status !== 'feito')
  const nomes = new Map(impressoras.map((p) => [p.id, p.name]))
  for (const x of abertos) if (!nomes.has(x.impressoraId)) nomes.set(x.impressoraId, x.impressora)
  const base = [...nomes].map(([id, nome]) => { const itens = abertos.filter((x) => x.impressoraId === id).map((item) => ({ item, horas: horasDoItem(item) })); return { id, nome, itens, horas: itens.reduce((t, x) => t + x.horas, 0) } })
  const regua = Math.max(12, Math.ceil(Math.max(0, ...base.map((t) => t.horas)) / 6) * 6)
  return { regua, trilhas: base.map((t) => ({ ...t, itens: t.itens.map((x) => ({ ...x, largura: x.horas / regua })) })) }
}
