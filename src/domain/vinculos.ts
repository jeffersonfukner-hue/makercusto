// Ligação de produtos pelo nome (mesmo nome = mesmo produto, com versões). Pedido do dono em 02/12/2026:
// - não deixa excluir um produto (todas as versões) se o nome dele está em pedido, produto pronto ou consignação;
// - nome digitado num pedido, sem produto salvo com esse nome, aparece em Produto como "sem custo ainda", para calcular depois.
import { foldText } from './texto'
import type { Pedido } from './pedidos'

const chave = (s: string) => foldText(s.trim())

export interface Uso { onde: string }
/** Onde um nome de produto é usado. `consig` são os nomes das peças em consignações abertas ou não. */
export function usosDoProduto(nome: string, o: { pedidos: Pedido[]; prontos: { nome: string }[]; consig: { nome: string }[] }): string[] {
  const k = chave(nome)
  const out: string[] = []
  for (const p of o.pedidos) if (p.itens.some((i) => chave(i.nome) === k)) out.push(`pedido #${p.numero}`)
  if (o.prontos.some((p) => chave(p.nome) === k)) out.push('estoque de produtos prontos')
  if (o.consig.some((c) => chave(c.nome) === k)) out.push('consignação')
  return out
}

export interface SemCusto { nome: string; pedidos: number[] }
/** Produtos digitados em pedidos (não cancelados) que ainda não têm produto salvo com o mesmo nome. */
export function produtosSemCusto(pedidos: Pedido[], nomesSalvos: string[]): SemCusto[] {
  const salvos = new Set(nomesSalvos.map(chave))
  const m = new Map<string, SemCusto>()
  for (const p of pedidos) {
    if (p.status === 'cancelado') continue
    for (const i of p.itens) {
      const k = chave(i.nome)
      if (!k || salvos.has(k)) continue
      const x = m.get(k) ?? { nome: i.nome.trim(), pedidos: [] }
      if (!x.pedidos.includes(p.numero)) x.pedidos.push(p.numero)
      m.set(k, x)
    }
  }
  return [...m.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
}
