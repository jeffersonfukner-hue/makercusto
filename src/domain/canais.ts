// Canais de venda: venda direta, marketplace e loja física. Cada canal tem a sua regra de taxa por faixa de preço do item.
// Dinheiro em centavos; percentuais em pontos (20 = 20%). As taxas mudam várias vezes por ano: são hipóteses editáveis,
// com a data em que foram conferidas (regra 5 do AGENTS.md). Plano em docs/PLANO_CANAIS.md.
import { checar, mensagens, type Falta } from './faltas'
import { titleCase } from './texto'
import { faltasDados, lerDados, normalizarDados, type DadosEmpresa } from './cadastro'

export type TipoCanal = 'direta' | 'marketplace' | 'loja'
export const TIPOS_CANAL: { value: TipoCanal; label: string }[] = [
  { value: 'direta', label: 'Venda direta' }, { value: 'marketplace', label: 'Marketplace' }, { value: 'loja', label: 'Loja física' },
]
/** Faixa de preço do item: vale para itens até `ateCents` (null = sem limite). Taxa do item = pct% do preço + fixa + frete. */
export interface Faixa { ateCents: number | null; pct: number; fixaCents: number; freteCents: number }
export interface Canal {
  id: string; nome: string; tipo: TipoCanal
  faixas: Faixa[] // em ordem crescente; a última sem limite
  programaPct: number; programaTetoCents: number // programa de frete sobre o preço do item, com teto por item (TikTok)
  pagamentoPct: number // meio de pagamento sobre o total cobrado (cartão, link). Pix: 0
  conferidoEm: string // AAAA-MM-DD
  obs: string
  dados?: DadosEmpresa // loja física: documento, responsável, contato e endereço
}
export type CanalDraft = Omit<Canal, 'id'>
export const MAX_CANAIS = 30

// Origem da venda direta: só uma etiqueta, para saber de onde veio o cliente.
export const ORIGENS = ['WhatsApp', 'Instagram', 'Facebook', 'YouTube', 'TikTok', 'Indicação', 'Feira ou evento', 'Outro'] as const

const R = (reais: number) => Math.round(reais * 100)
const f = (ate: number | null, pct: number, fixa = 0, frete = 0): Faixa => ({ ateCents: ate === null ? null : R(ate), pct, fixaCents: R(fixa), freteCents: R(frete) })

/** Canais sugeridos, com as regras conferidas em 29/11/2026 (fontes em docs/PLANO_CANAIS.md). */
export const CANAIS_SUGERIDOS: CanalDraft[] = [
  { nome: 'Venda Direta', tipo: 'direta', faixas: [f(null, 0)], programaPct: 0, programaTetoCents: 0, pagamentoPct: 0, conferidoEm: '2026-11-29',
    obs: 'WhatsApp, Instagram, Facebook. Pix sem taxa; se receber no cartão ou link, ponha a taxa da maquininha em Pagamento.' },
  { nome: 'Mercado Livre', tipo: 'marketplace', faixas: [f(78.99, 12, 6.5), f(null, 12, 0, 13.85)], programaPct: 0, programaTetoCents: 0, pagamentoPct: 0, conferidoEm: '2026-11-29',
    obs: 'Clássico, 12% (varia de 10% a 14% pela categoria). Abaixo de R$ 79, custo por unidade conforme peso; a partir de R$ 79, a sua parte do frete grátis (exemplo: pacote de 0,3 a 0,5 kg). Confira os seus valores no simulador do Mercado Livre.' },
  { nome: 'Shopee', tipo: 'marketplace', faixas: [f(79.99, 20, 4.5), f(99.99, 14, 16), f(199.99, 14, 20), f(null, 14, 26)], programaPct: 0, programaTetoCents: 0, pagamentoPct: 0, conferidoEm: '2026-11-29',
    obs: 'Tabela de 01/10/2026. Vendedor CPF com mais de 450 pedidos em 90 dias paga R$ 3 a mais por item.' },
  { nome: 'TikTok Shop', tipo: 'marketplace', faixas: [f(49.99, 10, 4), f(null, 6, 6)], programaPct: 0, programaTetoCents: 0, pagamentoPct: 0, conferidoEm: '2026-11-29',
    obs: 'Tabela de 15/07/2026. Se participar do Programa de Taxas de Envio (frete grátis), ponha 6% e teto de R$ 50 no programa de frete. Comissão de afiliado é à parte.' },
  { nome: 'Loja (Consignação)', tipo: 'loja', faixas: [f(null, 40)], programaPct: 0, programaTetoCents: 0, pagamentoPct: 0, conferidoEm: '2026-11-29',
    obs: 'A loja fica com uma parte do preço de cada peça vendida (60/40 é o mais comum; dá para negociar 70/30).' },
]

export function faltasCanal(d: CanalDraft): Falta[] {
  const l: Falta[] = []; const e = checar(l)
  const pctOk = (n: number) => Number.isFinite(n) && n >= 0 && n < 100
  const cOk = (n: number) => Number.isInteger(n) && n >= 0 && n <= 100_000_000
  e('nome', !d.nome.trim() || d.nome.trim().length > 40, 'Dê um nome ao canal (até 40 letras).')
  e('faixas', !d.faixas.length || d.faixas.length > 8, 'O canal precisa de 1 a 8 faixas de preço.')
  d.faixas.forEach((x, n) => {
    const ultima = n === d.faixas.length - 1
    e(`faixa-${n}-ate`, ultima ? x.ateCents !== null : !(x.ateCents !== null && cOk(x.ateCents) && (n === 0 || x.ateCents > (d.faixas[n - 1].ateCents ?? Infinity))), ultima ? 'A última faixa não tem limite.' : `Faixa ${n + 1}: o limite precisa ser maior que o da faixa anterior.`)
    e(`faixa-${n}-pct`, !pctOk(x.pct), `Faixa ${n + 1}: comissão entre 0 e 99%.`)
    e(`faixa-${n}-fixa`, !cOk(x.fixaCents), `Faixa ${n + 1}: tarifa fixa, zero ou mais.`)
    e(`faixa-${n}-frete`, !cOk(x.freteCents), `Faixa ${n + 1}: frete, zero ou mais.`)
  })
  e('programaPct', !pctOk(d.programaPct), 'Programa de frete entre 0 e 99%.')
  e('programaTeto', !cOk(d.programaTetoCents), 'Teto do programa de frete, zero ou mais.')
  e('pagamentoPct', !pctOk(d.pagamentoPct), 'Taxa do pagamento entre 0 e 99%.')
  e('obs', d.obs.length > 400, 'Observações com até 400 letras.')
  return d.dados ? [...l, ...faltasDados(d.dados)] : l
}
export const validarCanal = (d: CanalDraft) => mensagens(faltasCanal(d))
export const normalizarCanal = (d: CanalDraft): CanalDraft => ({ ...d, nome: titleCase(d.nome.trim()), obs: d.obs.trim(), ...(d.dados ? { dados: normalizarDados(d.dados) } : {}) })
export const ordenarCanais = (l: Canal[]) => [...l].sort((a, b) => TIPOS_CANAL.findIndex((t) => t.value === a.tipo) - TIPOS_CANAL.findIndex((t) => t.value === b.tipo) || a.nome.localeCompare(b.nome, 'pt-BR'))
export function addCanal(l: Canal[], d: CanalDraft, id: string): Canal[] {
  const e = validarCanal(d)
  if (e.length) throw new Error(e[0])
  if (l.length >= MAX_CANAIS) throw new Error(`Limite de ${MAX_CANAIS} canais.`)
  return ordenarCanais([...l, { id, ...normalizarCanal(d) }])
}
const ehCanal = (x: any): x is Canal => !!x && typeof x.id === 'string' && typeof x.nome === 'string' && Array.isArray(x.faixas) && typeof x.conferidoEm === 'string' && validarCanal(x).length === 0
export function parseCanais(raw: string | null): Canal[] {
  try { const d = JSON.parse(raw ?? '[]'); return Array.isArray(d) ? ordenarCanais(d.map((x: any) => (x && x.dados ? { ...x, dados: lerDados(x.dados) } : x)).filter(ehCanal)).slice(0, MAX_CANAIS) : [] } catch { return [] }
}
/** Taxas conferidas há mais de 90 dias merecem nova conferência. */
export const taxaVelha = (c: Pick<Canal, 'conferidoEm'>, hoje = new Date()) => (hoje.getTime() - Date.parse(c.conferidoEm)) / 86_400_000 > 90

// ---------- Imposto ----------
// MEI paga um valor fixo por mês (DAS): nada por venda. ME/Simples paga um percentual sobre o que vende.
export type Regime = 'mei' | 'simples'
export interface Imposto { regime: Regime; pct: number }
export const IMPOSTO_PADRAO: Imposto = { regime: 'mei', pct: 0 }
export const pctImposto = (i: Imposto) => (i.regime === 'simples' && i.pct > 0 && i.pct < 100 ? i.pct : 0)
export function parseImposto(raw: string | null): Imposto {
  try { const x = JSON.parse(raw ?? 'null'); return x && (x.regime === 'mei' || x.regime === 'simples') && Number.isFinite(x.pct) ? { regime: x.regime, pct: x.pct } : IMPOSTO_PADRAO } catch { return IMPOSTO_PADRAO }
}

// ---------- Contas ----------
export const faixaDo = (c: Pick<Canal, 'faixas'>, precoCents: number) => c.faixas.find((x) => x.ateCents === null || precoCents <= x.ateCents) ?? c.faixas[c.faixas.length - 1]
const r = Math.round
/** Taxa de UM item: comissão + tarifa fixa + frete da faixa + programa de frete (com teto) + pagamento. Sem imposto. */
export function taxaItem(c: Canal, precoCents: number): number {
  const x = faixaDo(c, precoCents)
  const prog = c.programaPct > 0 ? Math.min(r(precoCents * c.programaPct / 100), c.programaTetoCents > 0 ? c.programaTetoCents : Infinity) : 0
  // Abaixo da tarifa fixa, a plataforma costuma cobrar no máximo metade do preço (Shopee, Mercado Livre).
  const fixa = Math.min(x.fixaCents, x.fixaCents > 0 ? r(precoCents / 2) : 0)
  return r(precoCents * x.pct / 100) + fixa + x.freteCents + prog + r(precoCents * c.pagamentoPct / 100)
}
/** Quanto sobra de um item depois das taxas do canal e do imposto. */
export const recebeItem = (c: Canal, precoCents: number, imp: Imposto = IMPOSTO_PADRAO) => precoCents - taxaItem(c, precoCents) - r(precoCents * pctImposto(imp) / 100)
/** Taxas de um pedido (soma por item) e imposto sobre o que foi vendido (sem frete). */
export function taxasPedido(c: Canal | undefined, itens: { qtd: number; precoCents: number }[], vendasCents: number, imp: Imposto = IMPOSTO_PADRAO) {
  const taxa = c ? itens.reduce((t, i) => t + (i.qtd > 0 && i.precoCents >= 0 ? i.qtd * taxaItem(c, i.precoCents) : 0), 0) : 0
  return { taxa, imposto: r(Math.max(0, vendasCents) * pctImposto(imp) / 100) }
}

/**
 * Menor preço que dá a margem desejada (lucro ÷ preço) depois das taxas e do imposto. Resolve faixa por faixa
 * e fica com o menor preço que cabe na própria faixa. Sem solução (taxas + margem ≥ 100%): null.
 */
export function precoParaMargem(c: Canal, custoCents: number, margemPct: number, imp: Imposto = IMPOSTO_PADRAO): number | null {
  const ok = (p: number) => recebeItem(c, p, imp) - custoCents >= r(p * margemPct / 100)
  let melhor: number | null = null
  let de = 1
  for (const x of c.faixas) {
    const ate = x.ateCents ?? 100_000_000
    const livre = 1 - (x.pct + c.pagamentoPct + c.programaPct + pctImposto(imp) + margemPct) / 100
    if (livre > 0) {
      let p = Math.max(de, Math.ceil((custoCents + x.fixaCents + x.freteCents) / livre))
      for (let k = 0; k < 400 && p <= ate && !ok(p); k++) p++ // arredondamentos e teto do programa
      if (p <= ate && ok(p)) { melhor = melhor === null ? p : Math.min(melhor, p); break }
    }
    de = ate + 1
  }
  return melhor
}

/** Preço mínimo sem prejuízo (lucro zero). */
export const precoMinimo = (c: Canal, custoCents: number, imp: Imposto = IMPOSTO_PADRAO) => precoParaMargem(c, custoCents, 0, imp)

/**
 * Zonas mortas: faixas de preço em que você recebe menos do que no topo da faixa anterior (ex.: Shopee de R$ 80 a R$ 87,77).
 * Devolve [início, fim] em centavos, fim incluído.
 */
export function zonasMortas(c: Canal, imp: Imposto = IMPOSTO_PADRAO): [number, number][] {
  const out: [number, number][] = []
  c.faixas.forEach((x, n) => {
    if (n === 0) return
    const topo = c.faixas[n - 1].ateCents!
    const alvo = recebeItem(c, topo, imp)
    let p = topo + 1
    if (recebeItem(c, p, imp) >= alvo) return
    let lo = p, hi = x.ateCents ?? topo * 10
    if (recebeItem(c, hi, imp) < alvo) { out.push([p, hi]); return }
    while (lo < hi) { const m = Math.floor((lo + hi) / 2); if (recebeItem(c, m, imp) >= alvo) hi = m; else lo = m + 1 }
    out.push([p, lo - 1])
  })
  return out
}
export const naZonaMorta = (c: Canal, precoCents: number, imp: Imposto = IMPOSTO_PADRAO) => zonasMortas(c, imp).find(([a, b]) => precoCents >= a && precoCents <= b)

// ---------- Fase 2 do painel (07/12/2026, docs/PLANO_MARKETPLACE.md): todos os produtos × canais, com semáforo contra a meta ----------
export type Sinal = 'bom' | 'atencao' | 'ruim'
/** Semáforo: bate a meta (bom), lucra mas abaixo da meta (atenção), prejuízo (ruim). */
export const sinalMargem = (margem: number, metaPct: number): Sinal => (margem >= metaPct / 100 ? 'bom' : margem >= 0 ? 'atencao' : 'ruim')
export interface CelulaCanal { canalId: string; recebe: number; lucro: number; margem: number; sinal: Sinal; precoMeta: number | null }
export interface LinhaMatriz { id: string; nome: string; custo: number; preco: number; canais: CelulaCanal[]; melhor: string | null }
/** Para cada produto, vendendo pelo preço dele: quanto recebe, lucra e a margem em cada canal; e o preço que bateria a meta. */
export function matrizProdutos(produtos: { id: string; nome: string; custo: number; preco: number }[], canais: Canal[], metaPct: number, imp: Imposto = IMPOSTO_PADRAO): LinhaMatriz[] {
  return produtos.filter((p) => p.preco > 0 && p.custo >= 0).map((p) => {
    const cel = canais.map((c): CelulaCanal => {
      const recebe = recebeItem(c, p.preco, imp); const lucro = recebe - p.custo; const margem = lucro / p.preco
      return { canalId: c.id, recebe, lucro, margem, sinal: sinalMargem(margem, metaPct), precoMeta: precoParaMargem(c, p.custo, metaPct, imp) }
    })
    const top = [...cel].sort((a, b) => b.lucro - a.lucro)[0]
    return { id: p.id, nome: p.nome, custo: p.custo, preco: p.preco, canais: cel, melhor: top && top.lucro > 0 ? top.canalId : null }
  })
}
/** Por canal: quantos produtos batem a meta, para a frase do topo. */
export const batemMeta = (m: LinhaMatriz[], canalId: string) => m.filter((l) => l.canais.find((c) => c.canalId === canalId)?.sinal === 'bom').length
