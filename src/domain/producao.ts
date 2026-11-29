// Planejamento de produção: dado um trabalho salvo e uma quantidade, quanto tempo leva e quanto sobra de lucro.
// Valores em centavos. Considera só o tempo de máquina (o tempo seu já está no custo da peça).
import type { Linha } from './trabalhos'

export interface PlanoProducao {
  qty: number
  horasMaquina: number // total de horas de impressão
  pecasPorDia: number // com as horas por dia e as impressoras informadas
  dias: number // dias corridos para entregar tudo (arredondado para cima)
  custo: number; receita: number; lucro: number
  lucroPorDia: number // lucro ÷ dias
  margem: number // lucro ÷ receita
}

export const horasPorPeca = (l: Linha) => (l.pieces > 0 ? l.hours / l.pieces : 0)

export function validarPlano(qty: number, horasDia: number, impressoras: number): string[] {
  const e: string[] = []
  if (!Number.isInteger(qty) || qty < 1) e.push('Quantidade deve ser um número inteiro, 1 ou mais.')
  if (!(horasDia > 0 && horasDia <= 24)) e.push('Horas de impressão por dia devem ficar entre 1 e 24.')
  if (!Number.isInteger(impressoras) || impressoras < 1) e.push('Número de impressoras deve ser 1 ou mais.')
  return e
}

export function planoProducao(l: Linha, qty: number, horasDia: number, impressoras: number): PlanoProducao {
  const e = validarPlano(qty, horasDia, impressoras)
  if (e.length) throw new Error(e.join(' '))
  const hp = horasPorPeca(l)
  const horasMaquina = hp * qty
  const capacidadeDia = horasDia * impressoras
  const dias = hp > 0 ? Math.ceil(horasMaquina / capacidadeDia - 1e-9) : 0
  const custo = l.unit * qty
  const receita = l.price * qty
  const lucro = receita - custo
  return {
    qty, horasMaquina, pecasPorDia: hp > 0 ? Math.floor(capacidadeDia / hp + 1e-9) : 0, dias, custo, receita, lucro,
    lucroPorDia: dias > 0 ? Math.round(lucro / dias) : 0, margem: receita > 0 ? lucro / receita : 0,
  }
}

// ---- Respostas rápidas do Painel ----
export const GRAMAS_POR_ROLO = 1000

export function validarPrazo(dias: number): string[] {
  return Number.isInteger(dias) && dias >= 1 ? [] : ['Prazo deve ser um número inteiro de dias, 1 ou mais.']
}

/** Quantas peças saem em `dias` dias com as horas por dia e as impressoras informadas. */
export function pecasNoPrazo(l: Linha, dias: number, horasDia: number, impressoras: number): number {
  const hp = horasPorPeca(l)
  return hp > 0 ? Math.floor((dias * horasDia * impressoras) / hp + 1e-9) : 0
}

/** Quantas impressoras são necessárias para fazer `qty` peças em `dias` dias. */
export function impressorasNecessarias(l: Linha, qty: number, dias: number, horasDia: number): number {
  const hp = horasPorPeca(l)
  return hp > 0 ? Math.max(1, Math.ceil((hp * qty) / (dias * horasDia) - 1e-9)) : 1
}

/** Filamento para `qty` peças: gramas, kg e rolos de 1 kg (arredondado para cima). */
export function filamentoParaProduzir(l: Linha, qty: number) {
  const gramas = l.grams * qty
  return { gramas, kg: gramas / 1000, rolos: Math.ceil(gramas / GRAMAS_POR_ROLO - 1e-9) }
}

/** Energia para `qty` peças: kWh e custo (com a tarifa já contida no custo de energia da peça). */
export const energiaKwh = (l: Linha, qty: number) => (l.watts / 1000) * horasPorPeca(l) * qty

export interface Equilibrio { pecas: number; dias: number; investimento: number; porPeca: number }
/** Quando as impressoras se pagam. Cada peça vendida devolve o lucro mais o desgaste da máquina já descontado no custo
 *  (o desgaste é a parte do preço da impressora que a peça "devolve"). Sem retorno por peça, devolve null. */
export function pontoEquilibrio(l: Linha, impressoras: number, horasDia: number): Equilibrio | null {
  const desgaste = l.pieces > 0 ? l.comp.machine / l.pieces : 0
  const porPeca = l.profitPerUnit + desgaste
  const investimento = l.printerPrice * impressoras
  const hp = horasPorPeca(l)
  if (!(porPeca > 0) || !(hp > 0) || !(investimento > 0)) return null
  const pecas = Math.ceil(investimento / porPeca - 1e-9)
  return { pecas, dias: Math.ceil((pecas * hp) / (horasDia * impressoras) - 1e-9), investimento, porPeca }
}

const DIA_MS = 86_400_000
const soData = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
/** Dias de hoje até a data de entrega (AAAA-MM-DD). Data inválida ou de hoje/passada devolve 0. */
export function diasAte(entrega: string, hoje: Date): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entrega)) return 0
  const [a, m, d] = entrega.split('-').map(Number)
  const dias = Math.round((Date.UTC(a, m - 1, d) - soData(hoje)) / DIA_MS)
  return dias >= 1 ? dias : 0
}
/** Data (AAAA-MM-DD) daqui a `dias` dias. */
export function dataEmDias(dias: number, hoje: Date): string {
  return new Date(soData(hoje) + Math.max(0, Math.round(dias)) * DIA_MS).toISOString().slice(0, 10)
}
