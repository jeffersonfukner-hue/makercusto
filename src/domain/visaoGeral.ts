// Visão geral do Painel (visual aprovado em 30/11/2026): 4 números do mês, margem dos produtos e rolos em uso.
// Funções puras, sem tela, para testar.
import { statusDe, type Filament } from './filament'
import { restanteG } from './consumo'
import { resumoPedidos, type Pedido } from './pedidos'
import { foldText } from './texto'
import type { Linha } from './trabalhos'

export interface NumerosMes { vendido: number; lucro: number; aReceber: number; atrasados: number; entregues: number; lucroHora: number | null }

/** Números do topo: vendido e lucro do mês (entregues), a receber, atrasados e o lucro médio por hora de máquina dos produtos. */
export function numerosDoMes(pedidos: Pedido[], linhas: Linha[], hoje: string): NumerosMes {
  const r = resumoPedidos(pedidos, hoje)
  const mes = hoje.slice(0, 7)
  const entregues = pedidos.filter((p) => p.status === 'entregue' && (p.entrega || p.data).slice(0, 7) === mes).length
  const comHora = linhas.filter((l) => l.hours > 0)
  const lucroHora = comHora.length ? Math.round(comHora.reduce((t, l) => t + l.profitPerHour, 0) / comHora.length) : null
  return { vendido: r.vendidoMes, lucro: r.lucroMes, aReceber: r.aReceber, atrasados: r.atrasados, entregues, lucroHora }
}

export interface MargemProduto { id: string; nome: string; custo: number; preco: number; margem: number }
/** Margem de cada produto (só a versão mais recente de cada nome; partes ficam de fora), da maior para a menor. */
export function margensProdutos(linhas: Linha[], max = 6): MargemProduto[] {
  return linhas
    .filter((l) => l.kind === 'produto' && l.price > 0)
    .map((l) => ({ id: l.id, nome: l.name, custo: l.unit, preco: l.price, margem: Math.max(0, Math.min(1, (l.price - l.unit) / l.price)) }))
    .sort((a, b) => b.margem - a.margem)
    .slice(0, max)
}

/** Cor aproximada do nome da cor do filamento, só para a bolinha da tela. */
const CORES: [string, string][] = [
  ['preto', '#1f2328'], ['branco', '#f2f2ee'], ['vermelho', '#c8323a'], ['azul', '#2f6fd6'], ['verde', '#2e9d57'], ['amarelo', '#f2c230'],
  ['laranja', '#ee7d22'], ['rosa', '#e86aa6'], ['roxo', '#7a4fc2'], ['lilas', '#b49be0'], ['cinza', '#8a9096'], ['marrom', '#7a4b2a'],
  ['bege', '#d9c4a0'], ['dourado', '#c9a227'], ['ouro', '#c9a227'], ['prata', '#b8bec4'], ['transparente', '#dfe9ee'], ['natural', '#e9e2cf'],
]
export function corAproximada(nome: string): string {
  const n = foldText(nome)
  return CORES.find(([k]) => n.includes(k))?.[1] ?? '#9aa3a9'
}

export interface RoloEmUso { id: string; nome: string; cor: string; restante: number; fracao: number; acabando: boolean }
/** Rolos que ainda têm filamento: primeiro os em uso, depois os com menos filamento. Acabando = menos de 15% ou de 150 g. */
export function rolosEmUso(rolos: Filament[], max = 6): RoloEmUso[] {
  return rolos
    .filter((f) => statusDe(f) !== 'acabou' && restanteG(f) > 0)
    .map((f) => {
      const restante = restanteG(f), fracao = f.weightG > 0 ? restante / f.weightG : 0
      return { id: f.id, nome: f.name, cor: corAproximada(f.color), restante, fracao, acabando: fracao < 0.15 || restante < 150, emUso: statusDe(f) === 'em_uso' }
    })
    .sort((a, b) => Number(b.emUso) - Number(a.emUso) || a.restante - b.restante)
    .slice(0, max)
    .map(({ emUso: _e, ...r }) => r)
}
