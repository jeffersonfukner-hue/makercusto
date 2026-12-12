// Nova compra (Financeiro, plano Pro). Pedido do dono em 02/12/2026: um lugar só para lançar o que foi comprado.
// - Itens: filamento (vira rolos no cadastro), insumo (entra no estoque) e outro (despesa com categoria). Frete à parte.
// - Forma de pagamento decide quando o dinheiro sai: Pix, débito e dinheiro saem pagos na data; cartão de crédito e boleto
//   viram contas a pagar (parcelas mensais, a 1ª no vencimento informado) e entram no resultado quando a pessoa marca "Paguei".
// - Paga por um sócio: vira despesa paga por ele (uma por parcela, com a data de devolver = vencimento da parcela), como em socios.ts.
// - Rastreio: cada rolo guarda loja, marca, material e cor; a "última compra" ajuda a comprar o mesmo de novo.
// Dinheiro em centavos. Liga compra, rolos e lançamentos pelo `ref` (criado no aparelho), não pelo id do banco.
import { checar, mensagens, type Falta } from './faltas'
import { titleCase, foldText } from './texto'
import { canonical, ehMarketplace, MARKETPLACES } from './catalogo'
import { CATEGORIA_FILAMENTO, type LancamentoDraft } from './financeiro'
import type { FilamentDraft } from './filament'

export type FormaPagamento = 'pix' | 'debito' | 'dinheiro' | 'credito' | 'boleto'
export const FORMAS: { value: FormaPagamento; label: string }[] = [
  { value: 'pix', label: 'Pix' }, { value: 'debito', label: 'Cartão de débito' }, { value: 'dinheiro', label: 'Dinheiro' },
  { value: 'credito', label: 'Cartão de crédito' }, { value: 'boleto', label: 'Boleto' },
]
export const aPrazo = (f: FormaPagamento) => f === 'credito' || f === 'boleto'
export type TipoItem = 'filamento' | 'insumo' | 'outro'
export type TipoLocal = 'marketplace' | 'fisica' | 'online' | 'direta'
export const TIPOS_LOCAL: { value: TipoLocal; label: string; campo: string; exemplo: string }[] = [
  { value: 'marketplace', label: 'Marketplace (Mercado Livre, Shopee...)', campo: 'Qual marketplace', exemplo: 'Ex.: Mercado Livre' },
  { value: 'fisica', label: 'Loja física', campo: 'Nome da loja', exemplo: 'Ex.: Casa do Maker' },
  { value: 'online', label: 'Loja online (site próprio)', campo: 'Nome ou site da loja', exemplo: 'Ex.: lojadofilamento.com.br' },
  { value: 'direta', label: 'Direto com o vendedor', campo: 'Vendedor (pessoa ou fabricante)', exemplo: 'Ex.: João, revendedor da Voolt3D' },
]
export interface ItemCompra {
  tipo: TipoItem; qtd: number; precoCents: number // preço de cada unidade (rolo, peça)
  material: string; marca: string; cor: string; pesoG: number // filamento
  nome: string; categoria: string // insumo: nome no estoque; outro: descrição e categoria da despesa
  porEmbalagem: number // insumo: unidades em cada (kit com 10 copos = 10); entra qtd × porEmbalagem no estoque
  link: string // anúncio, para comprar de novo (opcional)
}
export interface Compra {
  id: string; ref: string; data: string
  tipoLocal: TipoLocal // onde comprou: marketplace, loja física, loja online (fora de marketplace) ou direto com o vendedor
  local: string // marketplace (Mercado Livre...), nome da loja ou do vendedor
  loja: string // dentro do marketplace, de qual loja (vendedor) veio; vazio fora de marketplace
  link: string // link da compra (pedido no marketplace ou na loja), opcional
  contaFinId: string // pago com: conta ou cartão cadastrado ('' = não informado)
  chaveNf?: string // chave de acesso da nota fiscal importada (44 dígitos): a mesma nota não entra duas vezes
  forma: FormaPagamento; parcelas: number; primeiroVenc: string
  socioId: string; devolver: boolean; freteCents: number; itens: ItemCompra[]; obs: string
  jurosCents: number // acréscimo do parcelamento (total pago no cartão menos o valor da compra); vira despesa "Juros e tarifas"
}
export type CompraDraft = Omit<Compra, 'id'>
export const MAX_COMPRAS = 2000
export const MAX_ITENS = 30
export const CATEGORIA_INSUMOS = 'Insumos'
export const CATEGORIA_FRETE = 'Frete'
export const CATEGORIA_JUROS = 'Juros e tarifas'

const ehData = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s))
export const itemVazio = (tipo: TipoItem = 'filamento'): ItemCompra => ({ tipo, qtd: 1, precoCents: 0, material: tipo === 'filamento' ? 'PLA' : '', marca: '', cor: '', pesoG: 1000, nome: '', categoria: '', link: '', porEmbalagem: 1 })
export const totalItem = (i: ItemCompra) => i.qtd * i.precoCents
export const totalCompra = (c: Pick<Compra, 'itens' | 'freteCents'>) => c.itens.reduce((t, i) => t + totalItem(i), 0) + c.freteCents
/** O que sai do bolso: a compra mais os juros do parcelamento. */
export const totalPago = (c: Pick<Compra, 'itens' | 'freteCents' | 'jurosCents'>) => totalCompra(c) + (c.jurosCents || 0)

export function faltasCompra(d: CompraDraft): Falta[] {
  const l: Falta[] = []; const e = checar(l)
  e('data', !ehData(d.data), 'Informe a data da compra.')
  e('tipoLocal', !TIPOS_LOCAL.some((t) => t.value === d.tipoLocal), 'Escolha onde comprou.')
  e('local', !d.local.trim() || d.local.trim().length > 60, d.tipoLocal === 'marketplace' ? 'Escolha o marketplace.' : d.tipoLocal === 'direta' ? 'Informe o vendedor (até 60 letras).' : 'Informe o nome da loja (até 60 letras).')
  e('loja', d.loja.trim().length > 60, 'Loja com até 60 letras.')
  e('linkCompra', (d.link ?? '').length > 300, 'Link da compra muito longo.')
  e('chaveNf', !!d.chaveNf && !/^\d{44}$/.test(d.chaveNf), 'Chave da nota fiscal inválida.')
  e('itens', !d.itens.length, 'Adicione pelo menos um item.')
  e('itens', d.itens.length > MAX_ITENS, `Até ${MAX_ITENS} itens por compra.`)
  d.itens.forEach((i, n) => {
    const p = `item-${n}`
    e(`${p}-qtd`, !(Number.isInteger(i.qtd) && i.qtd >= 1 && i.qtd <= 1000), `Item ${n + 1}: quantidade inteira, de 1 a 1000.`)
    e(`${p}-preco`, !(Number.isInteger(i.precoCents) && i.precoCents > 0 && i.precoCents <= 10_000_000), `Item ${n + 1}: informe o preço de cada.`)
    if (i.tipo === 'filamento') {
      e(`${p}-cor`, !i.cor.trim() || i.cor.length > 40, `Item ${n + 1}: informe a cor do filamento.`)
      e(`${p}-material`, !i.material.trim() || i.material.length > 20, `Item ${n + 1}: informe o material (PLA, PETG...).`)
      e(`${p}-peso`, !(Number.isInteger(i.pesoG) && i.pesoG >= 50 && i.pesoG <= 10000), `Item ${n + 1}: peso do rolo entre 50 g e 10 kg.`)
    } else e(`${p}-nome`, !i.nome.trim() || i.nome.length > 60, `Item ${n + 1}: diga o que foi comprado.`)
    if (i.tipo === 'insumo') e(`${p}-porEmbalagem`, !(Number.isInteger(i.porEmbalagem) && i.porEmbalagem >= 1 && i.porEmbalagem <= 10000), `Item ${n + 1}: unidades em cada, de 1 a 10000.`)
    e(`${p}-link`, i.link.length > 300, `Item ${n + 1}: link muito longo.`)
  })
  e('juros', !(Number.isInteger(d.jurosCents) && d.jurosCents >= 0 && d.jurosCents <= 10_000_000), 'O total com juros não pode ser menor que o valor da compra.')
  e('frete', !(Number.isInteger(d.freteCents) && d.freteCents >= 0 && d.freteCents <= 10_000_000), 'Frete: zero ou mais.')
  e('parcelas', !(Number.isInteger(d.parcelas) && d.parcelas >= 1 && d.parcelas <= 24), 'Parcelas de 1 a 24.')
  e('primeiroVenc', aPrazo(d.forma) && !ehData(d.primeiroVenc), d.forma === 'boleto' ? 'Informe o vencimento do boleto.' : 'Informe o vencimento da fatura (1ª parcela).')
  e('total', totalCompra(d) > 100_000_000, 'Compra acima do limite.')
  e('obs', d.obs.length > 200, 'Observação com até 200 letras.')
  return l
}
export const validarCompra = (d: CompraDraft) => mensagens(faltasCompra(d))
export function normalizarCompra(d: CompraDraft): CompraDraft {
  const prazo = aPrazo(d.forma)
  return {
    ...d, link: (d.link ?? '').trim(), jurosCents: prazo ? d.jurosCents : 0, local: d.tipoLocal === 'marketplace' ? canonical(MARKETPLACES, d.local) : d.tipoLocal === 'online' ? d.local.trim() : titleCase(d.local.trim()), loja: d.tipoLocal === 'marketplace' ? titleCase(d.loja.trim()) : '', obs: d.obs.trim(), parcelas: prazo ? d.parcelas : 1, primeiroVenc: prazo ? d.primeiroVenc : '',
    devolver: !!d.socioId && d.devolver,
    itens: d.itens.map((i) => i.tipo === 'filamento'
      ? { ...i, material: i.material.trim(), marca: titleCase(i.marca.trim()), cor: titleCase(i.cor.trim()), nome: '', categoria: '', link: i.link.trim() }
      : { ...i, nome: titleCase(i.nome.trim()), categoria: i.tipo === 'insumo' ? CATEGORIA_INSUMOS : titleCase(i.categoria.trim()) || 'Outros', material: '', marca: '', cor: '', pesoG: 0, link: i.link.trim(), porEmbalagem: i.tipo === 'insumo' ? i.porEmbalagem : 1 }),
  }
}
export const ordenarCompras = (l: Compra[]) => [...l].sort((a, b) => b.data.localeCompare(a.data) || b.ref.localeCompare(a.ref))
export function addCompra(l: Compra[], d: CompraDraft, id: string): Compra[] {
  const e = validarCompra(d)
  if (e.length) throw new Error(e[0])
  if (l.length >= MAX_COMPRAS) throw new Error(`Limite de ${MAX_COMPRAS} compras.`)
  return ordenarCompras([...l, { id, ...normalizarCompra(d) }])
}
const ehCompra = (x: any): x is Compra => !!x && typeof x.id === 'string' && typeof x.ref === 'string' && typeof x.local === 'string' && typeof x.tipoLocal === 'string' && Array.isArray(x.itens) && validarCompra(x).length === 0
/** Compras de antes do "onde comprou": a loja vira o local. */
const comLocal = (x: any) => {
  if (!x || typeof x !== 'object') return x
  const y = typeof x.local !== 'string' ? { ...x, local: x.loja ?? '', loja: '' } : x
  return { jurosCents: 0, link: '', contaFinId: '', chaveNf: '', tipoLocal: ehMarketplace(y.local ?? '') ? 'marketplace' : 'fisica', ...y, itens: Array.isArray(y.itens) ? y.itens.map((i: any) => ({ porEmbalagem: 1, ...i })) : y.itens }
}
export function parseCompras(raw: string | null): Compra[] {
  try { const d = JSON.parse(raw ?? '[]'); return Array.isArray(d) ? ordenarCompras(d.map(comLocal).filter(ehCompra)).slice(0, MAX_COMPRAS) : [] } catch { return [] }
}

/** Soma meses a uma data; dia 31 em mês curto vira o último dia. */
export function somarMeses(data: string, n: number): string {
  const [a, m, d] = data.split('-').map(Number)
  const t = a * 12 + (m - 1) + n
  const ano = Math.floor(t / 12), mes = (t % 12) + 1
  const ultimo = new Date(Date.UTC(ano, mes, 0)).getUTCDate()
  return `${ano}-${String(mes).padStart(2, '0')}-${String(Math.min(d, ultimo)).padStart(2, '0')}`
}
/** Divide em partes iguais; os centavos que sobram vão para a 1ª. */
export function dividirParcelas(total: number, n: number): number[] {
  const base = Math.floor(total / n)
  return Array.from({ length: n }, (_, i) => base + (i === 0 ? total - base * n : 0))
}
/** Quanto de cada categoria tem a compra (filamento, insumos, outras, frete). */
export function porCategoria(c: Pick<Compra, 'itens' | 'freteCents'> & Partial<Pick<Compra, 'jurosCents'>>): { categoria: string; valor: number }[] {
  const m = new Map<string, number>()
  const soma = (k: string, v: number) => m.set(k, (m.get(k) ?? 0) + v)
  for (const i of c.itens) soma(i.tipo === 'filamento' ? CATEGORIA_FILAMENTO : i.tipo === 'insumo' ? CATEGORIA_INSUMOS : i.categoria || 'Outros', totalItem(i))
  if (c.freteCents) soma(CATEGORIA_FRETE, c.freteCents)
  if ((c as Partial<Compra>).jurosCents) soma(CATEGORIA_JUROS, (c as Compra).jurosCents)
  return [...m].map(([categoria, valor]) => ({ categoria, valor })).filter((x) => x.valor > 0)
}
/** Parcela a parcela, cada categoria na proporção (os centavos fecham na maior). */
function rateio(valor: number, cats: { categoria: string; valor: number }[]): { categoria: string; valor: number }[] {
  const total = cats.reduce((t, x) => t + x.valor, 0)
  const partes = cats.map((x) => ({ categoria: x.categoria, valor: Math.floor((valor * x.valor) / total) }))
  const maior = partes.reduce((a, b, i) => (b.valor > partes[a].valor ? i : a), 0)
  partes[maior].valor += valor - partes.reduce((t, x) => t + x.valor, 0)
  return partes.filter((x) => x.valor > 0)
}
export const ondeComprou = (c: Pick<Compra, 'local' | 'loja'>) => (c.loja ? `${c.local} - ${c.loja}` : c.local)
export const descricaoCompra = (c: Pick<Compra, 'local' | 'loja' | 'parcelas'>, n: number) => `Compra ${ondeComprou(c)}${c.parcelas > 1 ? ` (${n}/${c.parcelas})` : ''}`.slice(0, 80)

/**
 * Lançamentos que a compra gera. Empresa à vista: pagos na data. Empresa a prazo: a pagar, um por parcela e categoria.
 * Paga por sócio: despesa paga por ele (entra no custo na data da compra) e a devolver no vencimento de cada parcela.
 */
export function lancamentosDaCompra(c: CompraDraft): LancamentoDraft[] {
  const cats = porCategoria(c)
  const n = aPrazo(c.forma) ? c.parcelas : 1
  const valores = dividirParcelas(totalPago(c), n)
  const out: LancamentoDraft[] = []
  // Cada parcela é dividida entre as categorias na proporção; a última fecha o que falta de cada uma (nenhum centavo some).
  const usado = new Map<string, number>()
  valores.forEach((v, k) => {
    const venc = aPrazo(c.forma) ? somarMeses(c.primeiroVenc, k) : ''
    const partes = k === valores.length - 1 ? cats.map((x) => ({ categoria: x.categoria, valor: x.valor - (usado.get(x.categoria) ?? 0) })).filter((x) => x.valor > 0) : rateio(v, cats)
    for (const x of partes) usado.set(x.categoria, (usado.get(x.categoria) ?? 0) + x.valor)
    for (const x of partes) {
      const base = { descricao: descricaoCompra(c, k + 1), categoria: x.categoria, valorCents: x.valor, tipo: 'despesa' as const, contaId: '', referente: '', compraId: c.ref, contaFinId: c.contaFinId ?? '', pagoComId: '' }
      if (c.socioId) out.push({ ...base, data: c.data, socioId: c.socioId, devolver: c.devolver, vence: c.devolver ? venc : '', aPagar: false })
      else if (venc) out.push({ ...base, data: venc, socioId: '', devolver: false, vence: venc, aPagar: true })
      else out.push({ ...base, data: c.data, socioId: '', devolver: false, vence: '', aPagar: false })
    }
  })
  return out
}
/** Rolos que a compra cria no cadastro de filamentos (um por unidade). */
export function rolosDaCompra(c: CompraDraft): FilamentDraft[] {
  return c.itens.filter((i) => i.tipo === 'filamento').flatMap((i) => Array.from({ length: i.qtd }, () => ({
    name: `${i.material} ${i.cor}`.trim(), supplier: ondeComprou(c).slice(0, 40), brand: i.marca, material: i.material, color: i.cor,
    priceCents: i.precoCents, weightG: i.pesoG, boughtAt: c.data, compraId: c.ref,
  })))
}
/** Insumos a somar no estoque: nome, quantidade e custo de cada (o último preço vale). */
export const insumosDaCompra = (c: CompraDraft) => c.itens.filter((i) => i.tipo === 'insumo').map((i) => ({ nome: i.nome, qtd: i.qtd * (i.porEmbalagem || 1), custoCents: Math.round(i.precoCents / (i.porEmbalagem || 1)), loja: ondeComprou(c).slice(0, 60) }))

export interface UltimaCompra { loja: string; data: string; precoCents: number; link: string }
/** Última compra do mesmo filamento (marca, material e cor), para comprar igual. */
export function ultimaCompra(compras: Compra[], i: Pick<ItemCompra, 'marca' | 'material' | 'cor'>): UltimaCompra | null {
  const k = (x: Pick<ItemCompra, 'marca' | 'material' | 'cor'>) => [x.marca, x.material, x.cor].map((s) => foldText(s.trim())).join('|')
  if (!i.cor.trim()) return null
  const alvo = k(i)
  for (const c of ordenarCompras(compras)) {
    const achou = c.itens.find((x) => x.tipo === 'filamento' && k(x) === alvo)
    if (achou) return { loja: ondeComprou(c), data: c.data, precoCents: achou.precoCents, link: achou.link }
  }
  return null
}

/** Compras feitas com um fornecedor (o nome bate com a loja ou com o local, sem acento e sem maiúscula), da mais nova para a mais antiga. */
export function comprasDoFornecedor(compras: Compra[], nome: string) {
  const alvo = foldText(nome.trim())
  if (!alvo) return []
  return compras.filter((c) => foldText(c.loja.trim()) === alvo || foldText(c.local.trim()) === alvo).sort((a, b) => b.data.localeCompare(a.data))
}
