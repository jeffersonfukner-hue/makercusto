// Formar o preço em UM canal (tela Canais de venda > Preço, 08/12/2026).
// As taxas vêm de domain/canais.ts (taxaItem); aqui só abrimos a conta em partes para mostrar a cascata.
import { faixaDo, pctImposto, precoMinimo, precoParaMargem, taxaItem, type Canal, type Imposto } from './canais'

const r = Math.round

export interface Cascata {
  preco: number; custo: number
  comissao: number; fixa: number; frete: number; programa: number; pagamento: number; imposto: number
  lucro: number; margem: number // margem = lucro ÷ preço
}

/** Preço de venda menos cada parte. A soma das taxas é a mesma de taxaItem (mudou lá, muda aqui). */
export function cascata(c: Canal, precoCents: number, custoCents: number, imp: Imposto): Cascata {
  const x = faixaDo(c, precoCents)
  const comissao = r(precoCents * x.pct / 100)
  const fixa = Math.min(x.fixaCents, x.fixaCents > 0 ? r(precoCents / 2) : 0)
  const programa = c.programaPct > 0 ? Math.min(r(precoCents * c.programaPct / 100), c.programaTetoCents > 0 ? c.programaTetoCents : Infinity) : 0
  const pagamento = r(precoCents * c.pagamentoPct / 100)
  // Garante a mesma soma de taxaItem, mesmo se a regra de lá mudar.
  const ajuste = taxaItem(c, precoCents) - (comissao + fixa + x.freteCents + programa + pagamento)
  const imposto = r(precoCents * pctImposto(imp) / 100)
  const lucro = precoCents - custoCents - comissao - fixa - x.freteCents - programa - pagamento - ajuste - imposto
  return { preco: precoCents, custo: custoCents, comissao: comissao + ajuste, fixa, frete: x.freteCents, programa, pagamento, imposto, lucro, margem: precoCents > 0 ? lucro / precoCents : 0 }
}

/** Preço "de" para anunciar com desconto: depois do desconto, o comprador paga pelo menos o preço alvo. */
export function precoCheio(precoCents: number, descontoPct: number): number | null {
  if (!(descontoPct > 0) || descontoPct >= 100) return null
  const f = 1 - descontoPct / 100
  let p = r(precoCents / f)
  while (r(p * f) < precoCents) p++
  return p
}

/** Piso (lucro zero) e alvo (margem desejada) do canal. null quando as taxas e a margem passam de 100%. */
export const faixasDoCanal = (c: Canal, custoCents: number, margemPct: number, imp: Imposto) => ({
  piso: precoMinimo(c, custoCents, imp),
  alvo: precoParaMargem(c, custoCents, margemPct, imp),
})
