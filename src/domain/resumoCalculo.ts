// Resumo do cálculo para mandar no WhatsApp ou exportar em CSV e planilha (pedido do dono, 05/12/2026).
// Uma lista de seções e linhas serve aos três formatos: o texto do WhatsApp, o CSV (separado por ";", padrão do Excel em português) e o .xlsx.
import { money, pct } from '../format'
import { resumoLinhas, type CostInput, type CostResult } from './cost'

export type Valor = { tipo: 'moeda'; centavos: number } | { tipo: 'pct'; fracao: number } | { tipo: 'num'; n: number; unidade?: string } | { tipo: 'texto'; t: string }
export interface Linha { rotulo: string; valor: Valor; forte?: boolean }
export interface Secao { titulo: string; linhas: Linha[] }
export interface Resumo { titulo: string; secoes: Secao[] }

const moeda = (c: number): Valor => ({ tipo: 'moeda', centavos: Math.round(c) })
const num = (n: number, unidade?: string): Valor => ({ tipo: 'num', n: Math.round(n * 100) / 100, unidade })
const reaisPorKg = (rs: number) => ({ tipo: 'moeda', centavos: Math.round(rs * 100) }) as Valor

export function resumoCalculo(nome: string, i: CostInput, r: CostResult): Resumo {
  const mat = i.lines?.length ? resumoLinhas(i.lines) : null
  const gramas = mat ? mat.grams : i.grams
  const lote: Linha[] = [
    { rotulo: 'Peças no lote', valor: num(i.quantity) },
    { rotulo: 'Tempo de impressão', valor: num(i.hours, 'h') },
    { rotulo: 'Filamento', valor: num(gramas, 'g') },
  ]
  if (mat && mat.waste > 0) lote.push({ rotulo: 'Purga e torre', valor: num(mat.waste, 'g') })
  if (mat) for (const l of i.lines!) if (l.color.trim()) lote.push({ rotulo: `Cor ${l.color.trim()}`, valor: num(l.modelG + l.flushedG + l.towerG, 'g') })
  if (!mat) lote.push({ rotulo: 'Preço do filamento (kg)', valor: reaisPorKg(i.pricePerKg) })
  const p = r.parts
  const custo: Linha[] = [
    { rotulo: 'Material', valor: moeda(p.material) },
    ...(p.waste ? [{ rotulo: 'Purga e torre', valor: moeda(p.waste) }] : []),
    { rotulo: 'Energia', valor: moeda(p.energy) },
    { rotulo: 'Desgaste da impressora', valor: moeda(p.machine) },
    { rotulo: 'Mão de obra', valor: moeda(p.labor) },
    { rotulo: 'Falhas', valor: moeda(p.failure) },
    ...(p.bought ? [{ rotulo: 'Itens comprados', valor: moeda(p.bought) }] : []),
    { rotulo: 'Total do lote', valor: moeda(r.total), forte: true },
    { rotulo: 'Custo por peça', valor: moeda(r.unit), forte: true },
  ]
  const preco: Linha[] = [{ rotulo: `Preço sugerido (margem ${pct(i.marginPct / 100)})`, valor: moeda(r.suggestedPrice), forte: r.priceIsSuggested }]
  if (!r.priceIsSuggested) preco.push(
    { rotulo: 'Preço cobrado', valor: moeda(r.price), forte: true },
    { rotulo: 'Lucro por peça', valor: moeda(r.profitPerUnit), forte: true },
    { rotulo: 'Margem', valor: { tipo: 'pct', fracao: r.margin } },
    { rotulo: 'Markup', valor: { tipo: 'pct', fracao: r.markup } },
    { rotulo: 'Lucro por hora de máquina', valor: moeda(r.profitPerHour) },
  )
  return { titulo: nome.trim() || 'Cálculo de impressão 3D', secoes: [{ titulo: 'Lote', linhas: lote }, { titulo: 'Custo', linhas: custo }, { titulo: 'Preço', linhas: preco }] }
}

/** Valor como texto em português (R$ 1.234,56; 32,5%; 12,5 h). */
export function textoValor(v: Valor): string {
  if (v.tipo === 'moeda') return money(v.centavos).replace(/\s/g, ' ')
  if (v.tipo === 'pct') return pct(v.fracao)
  if (v.tipo === 'num') return `${v.n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}${v.unidade ? ` ${v.unidade}` : ''}`
  return v.t
}

export function textoWhatsApp(r: Resumo, hoje: string): string {
  const out = [`*${r.titulo}*`, `_Cálculo de ${hoje.split('-').reverse().join('/')}_`]
  for (const s of r.secoes) {
    out.push('', `*${s.titulo}*`)
    for (const l of s.linhas) out.push(l.forte ? `• *${l.rotulo}: ${textoValor(l.valor)}*` : `• ${l.rotulo}: ${textoValor(l.valor)}`)
  }
  out.push('', 'Calculado no MakerCusto')
  return out.join('\n')
}

/** CSV com ";" e vírgula decimal (abre direto no Excel e no Google Planilhas em português). Valores numéricos sem "R$" para dar conta. */
export function csvResumo(r: Resumo): string {
  const cel = (s: string) => /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  const n = (x: number) => String(x).replace('.', ',')
  const linhas = [['Seção', 'Item', 'Valor', 'Unidade'], ['', r.titulo, '', '']]
  for (const s of r.secoes) for (const l of s.linhas) {
    const v = l.valor
    linhas.push([s.titulo, l.rotulo, v.tipo === 'moeda' ? n(v.centavos / 100) : v.tipo === 'pct' ? n(Math.round(v.fracao * 1000) / 10) : v.tipo === 'num' ? n(v.n) : v.t,
      v.tipo === 'moeda' ? 'R$' : v.tipo === 'pct' ? '%' : v.tipo === 'num' ? v.unidade ?? '' : ''])
  }
  return '﻿' + linhas.map((l) => l.map(cel).join(';')).join('\r\n') + '\r\n' // BOM: o Excel lê os acentos certo
}

/** Nome de arquivo seguro: letras, números, espaço, ponto, traço e sublinhado. */
export const nomeArquivo = (titulo: string) => (titulo.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w .-]+/g, ' ').replace(/\s+/g, ' ').trim() || 'calculo').slice(0, 60)

/** Linhas da planilha: título, depois Seção | Item | Valor (número de verdade, com formato de moeda ou %). */
export function linhasPlanilha(r: Resumo, hoje: string): import('./xlsx').Cel[][] {
  const out: import('./xlsx').Cel[][] = [[{ t: r.titulo, negrito: true }], [{ t: `Cálculo de ${hoje.split('-').reverse().join('/')}` }], [], [{ t: 'Seção', negrito: true }, { t: 'Item', negrito: true }, { t: 'Valor', negrito: true }, { t: 'Unidade', negrito: true }]]
  for (const s of r.secoes) for (const l of s.linhas) {
    const v = l.valor; const negrito = l.forte
    out.push([{ t: s.titulo }, { t: l.rotulo, negrito },
      v.tipo === 'moeda' ? { n: v.centavos / 100, formato: 'moeda', negrito } : v.tipo === 'pct' ? { n: v.fracao, formato: 'pct', negrito } : v.tipo === 'num' ? { n: v.n, formato: 'num', negrito } : { t: v.t, negrito },
      v.tipo === 'num' && v.unidade ? { t: v.unidade } : null])
  }
  out.push([], [{ t: 'Calculado no MakerCusto' }])
  return out
}
