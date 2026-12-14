// DRE gerencial e relatórios do Financeiro (13/12/2026, pedido do dono: "controlar a empresa pelo sistema, com DRE no final").
// Regras escolhidas pelo dono: os dois regimes com um botão (competência e caixa); plano de contas sugerido pelo app e ajustável.
//  - Caixa: tudo pelo dinheiro. Vendas = o que foi recebido nos pedidos do período; compras de material são custo quando pagas.
//  - Competência: vendas = pedidos entregues no período (valor cheio); custo = custo das peças vendidas (o do cálculo);
//    compras de material ficam fora (vão para o estoque e entram pelo custo das peças quando vendidas).
// Fora da DRE (embaixo): equipamentos (investimento), divisão de lucro, aportes e devoluções aos sócios.
import { CATEGORIA_FILAMENTO, CATEGORIA_FRETE_GRATIS, ehInvestimento, mesDe, taxaRecebida, type Lancamento } from './financeiro'
import type { Filament } from './filament'
import { totais, type Pedido } from './pedidos'
import { rotuloForma } from './conciliacao/lerDescricao'
import { foldText } from './texto'

export type Grupo = 'receita' | 'deducao' | 'custo' | 'despesa' | 'financeiro' | 'fora'
export const GRUPOS: { value: Grupo; label: string; dica: string }[] = [
  { value: 'receita', label: 'Receita de vendas', dica: 'O que entra vendendo peças e serviços.' },
  { value: 'deducao', label: 'Impostos e taxas sobre vendas', dica: 'DAS, comissão de marketplace e taxas que saem da venda.' },
  { value: 'custo', label: 'Custo das peças', dica: 'Filamento, embalagem, frete e o que entra em cada peça vendida.' },
  { value: 'despesa', label: 'Despesas do dia a dia', dica: 'Energia, internet, aluguel, assinaturas, marketing, pró-labore.' },
  { value: 'financeiro', label: 'Financeiro', dica: 'Rendimentos (soma) e tarifas, juros e IOF do banco (desconta).' },
  { value: 'fora', label: 'Fora da DRE', dica: 'Equipamentos, divisão de lucro e dinheiro dos sócios: não é receita nem despesa.' },
]
export type PlanoContas = Record<string, Grupo> // chave: categoria sem acento e minúscula
export type Regime = 'competencia' | 'caixa'

const chave = (c: string) => foldText(c.trim())
const ehMaterial = (c: string) => /filamento|resina|embalagem|insumo|tinta|cola|ima\b|argola|material|corrente|chaveiro|pecas e ferramentas/.test(chave(c))
/** Grupo que o app sugere para cada categoria (o dono ajusta no plano de contas). */
export function grupoPadrao(categoria: string, entrada: boolean): Grupo {
  const c = chave(categoria)
  if (ehInvestimento(categoria) || /^(divisao de lucro|aporte|devolucao)/.test(c)) return 'fora'
  if (entrada) return /rendimento|juros|aplicac/.test(c) ? 'financeiro' : /reembolso|estorno/.test(c) ? 'financeiro' : 'receita'
  if (/imposto|das\b|simples|icms|iss\b|comissao|taxa de venda|marketplace/.test(c)) return 'deducao'
  if (/tarifa|juros|iof|taxas bancarias|anuidade|banco/.test(c)) return 'financeiro'
  if (/filamento|resina|embalagem|frete|insumo|tinta|cola|ima\b|argola|material|pecas e ferramentas|corrente|chaveiro/.test(c)) return 'custo'
  // Energia: a conta de luz é custo de produção (a impressora gasta). Na competência ela já está no custo das peças vendidas, que estima energia.
  if (/energia|luz\b|eletric/.test(c)) return 'custo'
  return 'despesa'
}
export const grupoDe = (categoria: string, entrada: boolean, plano: PlanoContas): Grupo => plano[chave(categoria)] ?? grupoPadrao(categoria, entrada)
export const ajustarGrupo = (plano: PlanoContas, categoria: string, g: Grupo): PlanoContas => ({ ...plano, [chave(categoria)]: g })
export function parsePlano(raw: unknown): PlanoContas {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const ok = new Set(GRUPOS.map((g) => g.value))
  return Object.fromEntries(Object.entries(raw as Record<string, unknown>).filter(([k, v]) => k.length <= 60 && typeof v === 'string' && ok.has(v as Grupo))) as PlanoContas
}

export interface Item { nome: string; valor: number }
export interface Dre {
  regime: Regime
  receita: Item[]; receitaBruta: number
  deducoes: Item[]; receitaLiquida: number
  custos: Item[]; lucroBruto: number
  despesas: Item[]; resultadoOperacional: number
  financeiro: Item[]; resultado: number // financeiro: + rendimento, − tarifa
  fora: Item[] // fora da DRE: investimento, divisão de lucro, aportes, devoluções, compras para o estoque (competência)
  margem: number // resultado / receita bruta
}

const noPeriodo = (data: string, de: string, ate: string) => { const m = mesDe(data); return m >= de && m <= ate }
const somar = (m: Map<string, number>, k: string, v: number) => { if (v) m.set(k, (m.get(k) ?? 0) + v) }
const itens = (m: Map<string, number>): Item[] => [...m].map(([nome, valor]) => ({ nome, valor })).filter((x) => x.valor !== 0).sort((a, b) => Math.abs(b.valor) - Math.abs(a.valor) || a.nome.localeCompare(b.nome, 'pt-BR'))
const total = (l: Item[]) => l.reduce((t, x) => t + x.valor, 0)

export function montarDre(o: { pedidos: Pedido[]; filamentos: Filament[]; lancs: Lancamento[]; plano: PlanoContas; de: string; ate: string; regime: Regime }): Dre {
  const g = { receita: new Map<string, number>(), deducao: new Map<string, number>(), custo: new Map<string, number>(), despesa: new Map<string, number>(), financeiro: new Map<string, number>(), fora: new Map<string, number>() }
  const comp = o.regime === 'competencia'
  // Pedidos
  if (comp) {
    for (const p of o.pedidos) {
      if (p.status !== 'entregue' || !noPeriodo(p.entrega || p.data, o.de, o.ate)) continue
      const t = totais(p)
      somar(g.receita, 'Vendas (pedidos entregues)', t.total)
      somar(g.deducao, 'Taxas dos canais', p.taxaCents); somar(g.deducao, 'Impostos das vendas', p.impostoCents)
      somar(g.custo, 'Custo das peças vendidas', t.custo); somar(g.custo, CATEGORIA_FRETE_GRATIS, t.freteOficina)
    }
  } else {
    for (const p of o.pedidos) {
      if (p.status === 'cancelado' || !noPeriodo(p.data, o.de, o.ate)) continue
      somar(g.receita, 'Vendas recebidas (pedidos)', p.recebidoCents)
      somar(g.deducao, 'Taxas dos canais', taxaRecebida(p))
      if (p.freteGratis) somar(g.custo, CATEGORIA_FRETE_GRATIS, p.freteCents)
    }
  }
  // Filamento cadastrado à mão (sem compra): custo no caixa; estoque na competência.
  for (const f of o.filamentos) {
    if (f.compraId || !noPeriodo(f.boughtAt, o.de, o.ate)) continue
    if (comp) somar(g.fora, 'Compras para o estoque', -f.priceCents); else somar(g.custo, CATEGORIA_FILAMENTO, f.priceCents)
  }
  // Lançamentos
  for (const l of o.lancs) {
    if (!noPeriodo(l.data, o.de, o.ate) || (!comp && l.aPagar)) continue
    const v = l.valorCents
    if (l.tipo === 'aporte') { somar(g.fora, 'Aportes dos sócios (entrou)', v); continue }
    if (l.tipo === 'devolucao') { somar(g.fora, 'Devolvido aos sócios', -v); continue }
    if (l.tipo === 'retirada') { if (chave(l.categoria) === 'pro-labore') somar(g.despesa, 'Pró-labore', v); else somar(g.fora, 'Divisão de lucro e retiradas', -v); continue }
    const entrada = l.tipo === 'receita'
    const grupo = grupoDe(l.categoria, entrada, o.plano)
    if (grupo === 'fora') { somar(g.fora, l.categoria, entrada ? v : -v); continue }
    // Competência: o custo das peças vendidas já traz material, energia, máquina, seu tempo e falhas. Compra de material vai para o estoque;
    // os outros custos (como a conta de luz) aparecem embaixo para conferir, sem descontar duas vezes.
    if (grupo === 'custo' && comp && !entrada) { somar(g.fora, ehMaterial(l.categoria) ? 'Compras para o estoque' : `${l.categoria} (já no custo das peças)`, -v); continue }
    if (grupo === 'financeiro') { somar(g.financeiro, l.categoria, entrada ? v : -v); continue }
    // receita, dedução, custo e despesa guardam o valor positivo; a conta desconta na hora certa. Entrada classificada como custo/despesa reduz o grupo.
    somar(g[grupo], l.categoria, entrada === (grupo === 'receita') ? v : -v)
  }
  const receita = itens(g.receita), deducoes = itens(g.deducao), custos = itens(g.custo), despesas = itens(g.despesa), financeiro = itens(g.financeiro), fora = itens(g.fora)
  const receitaBruta = total(receita)
  const receitaLiquida = receitaBruta - total(deducoes)
  const lucroBruto = receitaLiquida - total(custos)
  const resultadoOperacional = lucroBruto - total(despesas)
  const resultado = resultadoOperacional + total(financeiro)
  return { regime: o.regime, receita, receitaBruta, deducoes, receitaLiquida, custos, lucroBruto, despesas, resultadoOperacional, financeiro, resultado, fora,
    margem: receitaBruta > 0 ? resultado / receitaBruta : 0 }
}

// ---------- Relatórios por quem, por forma e por categoria (pelo dinheiro: lançamentos do período, menos os a pagar) ----------
export interface LinhaRel { nome: string; entrou: number; saiu: number; vezes: number }
const juntar = (m: Map<string, LinhaRel>, nome: string, entrou: number, saiu: number) => {
  const x = m.get(nome) ?? { nome, entrou: 0, saiu: 0, vezes: 0 }
  x.entrou += entrou; x.saiu += saiu; x.vezes += 1; m.set(nome, x)
}
const ordenar = (m: Map<string, LinhaRel>) => [...m.values()].sort((a, b) => (b.entrou + b.saiu) - (a.entrou + a.saiu) || a.nome.localeCompare(b.nome, 'pt-BR'))
const doPeriodo = (lancs: Lancamento[], de: string, ate: string) => lancs.filter((l) => !l.aPagar && noPeriodo(l.data, de, ate) && (l.tipo === 'receita' || l.tipo === 'despesa'))

/** Quem pagou e quem recebeu. Pedidos entram pelo cliente (o recebido). Sem nome: "Não informado". */
export function porContraparte(lancs: Lancamento[], pedidos: Pedido[], de: string, ate: string): LinhaRel[] {
  const m = new Map<string, LinhaRel>()
  for (const l of doPeriodo(lancs, de, ate)) juntar(m, l.contraparte?.trim() || 'Não informado', l.tipo === 'receita' ? l.valorCents : 0, l.tipo === 'despesa' ? l.valorCents : 0)
  for (const p of pedidos) if (p.status !== 'cancelado' && p.recebidoCents > 0 && noPeriodo(p.data, de, ate)) juntar(m, p.clienteNome || 'Sem cliente', p.recebidoCents, 0)
  return ordenar(m)
}
export function porForma(lancs: Lancamento[], de: string, ate: string): LinhaRel[] {
  const m = new Map<string, LinhaRel>()
  for (const l of doPeriodo(lancs, de, ate)) juntar(m, rotuloForma(l.forma ?? '') || 'Não informado', l.tipo === 'receita' ? l.valorCents : 0, l.tipo === 'despesa' ? l.valorCents : 0)
  return ordenar(m)
}
export function porCategoria(lancs: Lancamento[], de: string, ate: string): LinhaRel[] {
  const m = new Map<string, LinhaRel>()
  for (const l of doPeriodo(lancs, de, ate)) juntar(m, l.categoria || 'Sem categoria', l.tipo === 'receita' ? l.valorCents : 0, l.tipo === 'despesa' ? l.valorCents : 0)
  return ordenar(m)
}

/** Categorias usadas no período (para o plano de contas mostrar só o que existe). */
export function categoriasDoPlano(lancs: Lancamento[]): { categoria: string; entrada: boolean }[] {
  const m = new Map<string, { categoria: string; entrada: boolean }>()
  for (const l of lancs) if ((l.tipo === 'receita' || l.tipo === 'despesa') && l.categoria) m.set(`${l.tipo}:${chave(l.categoria)}`, { categoria: l.categoria, entrada: l.tipo === 'receita' })
  return [...m.values()].sort((a, b) => Number(b.entrada) - Number(a.entrada) || a.categoria.localeCompare(b.categoria, 'pt-BR'))
}

// ---------- Planilha (CSV com ; para abrir certo no Excel em português) ----------
const reais = (c: number) => (c / 100).toFixed(2).replace('.', ',')
const cel = (s: string | number) => { const t = String(s); return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t }
export function planilhaRelatorios(d: Dre, rotuloPeriodo: string, quem: LinhaRel[], formas: LinhaRel[], cats: LinhaRel[]): string {
  const l: (string | number)[][] = [[`DRE gerencial · ${rotuloPeriodo} · regime de ${d.regime === 'competencia' ? 'competência' : 'caixa'}`], ['Linha', 'Valor (R$)']]
  const bloco = (titulo: string, xs: Item[], sinal: 1 | -1) => { l.push([titulo, '']); for (const x of xs) l.push([`  ${x.nome}`, reais(sinal * x.valor)]) }
  bloco('Receita de vendas', d.receita, 1); l.push(['= Receita bruta', reais(d.receitaBruta)])
  bloco('(−) Impostos e taxas sobre vendas', d.deducoes, -1); l.push(['= Receita líquida', reais(d.receitaLiquida)])
  bloco('(−) Custo das peças', d.custos, -1); l.push(['= Lucro bruto', reais(d.lucroBruto)])
  bloco('(−) Despesas do dia a dia', d.despesas, -1); l.push(['= Resultado operacional', reais(d.resultadoOperacional)])
  bloco('(+/−) Financeiro', d.financeiro, 1); l.push(['= Resultado do período', reais(d.resultado)])
  bloco('Fora da DRE', d.fora, 1)
  const rel = (titulo: string, xs: LinhaRel[]) => { l.push([], [titulo], ['Nome', 'Entrou (R$)', 'Saiu (R$)', 'Vezes']); for (const x of xs) l.push([x.nome, reais(x.entrou), reais(x.saiu), x.vezes]) }
  rel('Por quem pagou ou recebeu', quem); rel('Por forma', formas); rel('Por categoria', cats)
  return '﻿' + l.map((r) => r.map(cel).join(';')).join('\r\n')
}
