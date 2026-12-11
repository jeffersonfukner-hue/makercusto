// Editar uma compra já lançada (pedido do dono em 11/12/2026: corrigir o fornecedor sem refazer tudo).
// A compra é a fonte; rolos, estoque e lançamentos ligados a ela (pelo `ref`) são ajustados no lugar, sem apagar e recriar:
// - Rolo já usado continua o mesmo rolo (id, gramas usadas, status). Não dá para tirá-lo da compra, trocar material, cor
//   ou marca, nem deixar o peso menor que o já usado.
// - Estoque: soma ou tira só a diferença. Não dá para ficar menor do que já saiu do estoque.
// - Lançamentos: mantém os ids (comprovantes ligados não se perdem) e a parcela já paga continua paga.
import { foldText } from './texto'
import { aPrazo, insumosDaCompra, lancamentosDaCompra, rolosDaCompra, type Compra, type CompraDraft } from './compras'
import type { Filament, FilamentDraft } from './filament'
import type { Supply, SupplyDraft } from './supply'
import type { Lancamento, LancamentoDraft } from './financeiro'

export interface PlanoEdicao {
  erros: string[]
  rolos: { atualizar: Filament[]; remover: string[]; criar: FilamentDraft[] }
  estoque: { atualizar: Supply[]; criar: SupplyDraft[] }
  lancs: { atualizar: Lancamento[]; remover: string[]; criar: LancamentoDraft[] }
  resumo: string[] // o que vai mudar, em linguagem simples, para a tela "Confira antes de salvar"
}

const chaveRolo = (x: { material: string; color: string; brand: string }) => [x.material, x.color, x.brand].map((s) => foldText(s.trim())).join('|')
const nomeRolo = (x: { material: string; color: string; brand: string }) => [x.material, x.color, x.brand].filter((s) => s.trim()).join(' ')
const agrupar = <T,>(l: T[], k: (x: T) => string) => { const m = new Map<string, T[]>(); for (const x of l) m.set(k(x), [...(m.get(k(x)) ?? []), x]); return m }
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

/**
 * O que muda ao trocar `antiga` por `nova` (mesmo ref). `rolos`, `estoque` e `lancs` são as listas atuais do app;
 * daqui só entram os ligados à compra (rolos e lançamentos pelo ref, estoque pelo nome do insumo).
 */
export function planoEdicaoCompra(antiga: Compra, nova: CompraDraft, atual: { rolos: Filament[]; estoque: Supply[]; lancs: Lancamento[] }): PlanoEdicao {
  const erros: string[] = []
  const resumo: string[] = []
  const c: CompraDraft = { ...nova, ref: antiga.ref }

  // Rolos: pareia por material + cor + marca. Os usados vão primeiro, com os rolos novos mais pesados.
  const rolos: PlanoEdicao['rolos'] = { atualizar: [], remover: [], criar: [] }
  const existentes = agrupar(atual.rolos.filter((f) => f.compraId === antiga.ref), chaveRolo)
  const novos = agrupar(rolosDaCompra(c), chaveRolo)
  const antes = agrupar(rolosDaCompra(antiga), chaveRolo)
  for (const k of new Set([...existentes.keys(), ...novos.keys()])) {
    const E = [...(existentes.get(k) ?? [])].sort((a, b) => (b.usedG ?? 0) - (a.usedG ?? 0))
    const N = [...(novos.get(k) ?? [])].sort((a, b) => b.weightG - a.weightG)
    const usados = E.filter((f) => (f.usedG ?? 0) > 0)
    const nome = nomeRolo(E[0] ?? N[0])
    if (usados.length > N.length) {
      erros.push(`${nome}: ${plural(usados.length, 'rolo já está em uso', 'rolos já estão em uso')}. A compra precisa manter ${usados.length === 1 ? 'esse rolo' : `pelo menos ${usados.length}`}, com o mesmo material, cor e marca.`)
      continue
    }
    E.forEach((f, i) => {
      const n = N[i]
      if (!n) { rolos.remover.push(f.id); return }
      if ((f.usedG ?? 0) > n.weightG) erros.push(`${nome}: o rolo já gastou ${f.usedG} g. O peso não pode ser menor que isso.`)
      const x: Filament = { ...f, name: n.name, supplier: n.supplier, brand: n.brand, material: n.material, color: n.color, priceCents: n.priceCents, weightG: n.weightG, boughtAt: n.boughtAt }
      if (JSON.stringify(x) !== JSON.stringify(f)) rolos.atualizar.push(x)
    })
    // Rolo apagado à mão no cadastro não volta só porque a compra foi editada: cria só o que a compra ganhou.
    const criar = Math.max(0, N.length - Math.max(E.length, antes.get(k)?.length ?? 0))
    rolos.criar.push(...N.slice(N.length - criar))
  }
  if (rolos.atualizar.length) resumo.push(`${plural(rolos.atualizar.length, 'rolo é atualizado', 'rolos são atualizados')} em Filamentos (o que já foi usado continua marcado)`)
  if (rolos.criar.length) resumo.push(`${plural(rolos.criar.length, 'rolo novo entra', 'rolos novos entram')} em Filamentos`)
  if (rolos.remover.length) resumo.push(`${plural(rolos.remover.length, 'rolo sem uso sai', 'rolos sem uso saem')} de Filamentos`)

  // Estoque: só a diferença de cada insumo (pelo nome).
  const estoque: PlanoEdicao['estoque'] = { atualizar: [], criar: [] }
  const somar = (l: ReturnType<typeof insumosDaCompra>) => {
    const m = new Map<string, { nome: string; qtd: number; custoCents: number; loja: string }>()
    for (const i of l) { const k = foldText(i.nome.trim()); const v = m.get(k); m.set(k, v ? { ...i, qtd: v.qtd + i.qtd } : { ...i }) }
    return m
  }
  const velhos = somar(insumosDaCompra(antiga)), atuais = somar(insumosDaCompra(c))
  for (const k of new Set([...velhos.keys(), ...atuais.keys()])) {
    const v = velhos.get(k), n = atuais.get(k)
    const delta = (n?.qtd ?? 0) - (v?.qtd ?? 0)
    const s = atual.estoque.find((x) => foldText(x.name.trim()) === k)
    const nome = (n ?? v)!.nome
    if (!s) {
      if (n && delta > 0) { estoque.criar.push({ name: n.nome, category: 'Insumos', qty: delta, min: 0, costCents: n.custoCents, supplier: n.loja }); resumo.push(`${delta} × ${nome} ${delta === 1 ? 'entra' : 'entram'} no estoque`) }
      continue
    }
    const qty = s.qty + delta
    if (qty < 0) {
      const saiu = (v?.qtd ?? 0) - s.qty
      erros.push(`${nome}: já saíram ${saiu} do estoque. A quantidade da compra não pode ser menor que ${saiu}.`)
      continue
    }
    const x: Supply = { ...s, qty: Math.min(1_000_000, qty), ...(n ? { costCents: n.custoCents, supplier: n.loja } : {}) }
    if (JSON.stringify(x) !== JSON.stringify(s)) {
      estoque.atualizar.push(x)
      resumo.push(delta > 0 ? `${nome}: mais ${delta} no estoque` : delta < 0 ? `${nome}: menos ${-delta} no estoque` : `${nome}: custo e fornecedor atualizados no estoque`)
    }
  }

  // Lançamentos: pareia por categoria, na ordem do vencimento. Parcela já paga continua paga (data e conta do "Paguei").
  const lancs: PlanoEdicao['lancs'] = { atualizar: [], remover: [], criar: [] }
  const quando = (l: Pick<Lancamento, 'vence' | 'data'>) => l.vence || l.data
  const doRef = agrupar(atual.lancs.filter((l) => l.compraId === antiga.ref).sort((a, b) => quando(a).localeCompare(quando(b)) || a.id.localeCompare(b.id)), (l) => l.categoria)
  const gerados = agrupar(lancamentosDaCompra(c), (l) => l.categoria)
  const eraPrazo = aPrazo(antiga.forma) && !antiga.socioId
  let pagas = 0
  for (const k of new Set([...doRef.keys(), ...gerados.keys()])) {
    const E = doRef.get(k) ?? [], N = gerados.get(k) ?? []
    E.forEach((l, i) => {
      const n = N[i]
      if (!n) { lancs.remover.push(l.id); return }
      const paga = eraPrazo && !l.aPagar && n.aPagar
      if (paga) pagas++
      const x: Lancamento = { ...n, id: l.id, ...(paga ? { aPagar: false, data: l.data, pagoComId: l.pagoComId } : {}) }
      if (JSON.stringify(x) !== JSON.stringify(l)) lancs.atualizar.push(x)
    })
    lancs.criar.push(...N.slice(E.length))
  }
  const mexeu = lancs.atualizar.length + lancs.criar.length + lancs.remover.length
  if (mexeu) resumo.push(`Lançamentos da compra ajustados em Movimentos${pagas ? ` (${plural(pagas, 'parcela já paga continua paga', 'parcelas já pagas continuam pagas')})` : ''}`)
  if (!resumo.length) resumo.push('Só os dados da compra mudam (rolos, estoque e lançamentos continuam iguais)')
  return { erros, rolos, estoque, lancs, resumo }
}
