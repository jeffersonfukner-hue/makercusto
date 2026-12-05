// Importar vendas do Mercado Livre (planilha "Vendas BR" baixada do ML; dono, 05/12/2026).
// Cada venda vira um pedido do canal Mercado Livre. Pacote ("Pacote de 2 produtos") vira um pedido com os itens das linhas de baixo.
// Valores: preço do anúncio; taxa = tarifa de venda e impostos (+ diferenças de medida e descontos do ML); o frete que a oficina paga
// (tarifa de envio menos o que o comprador pagou) entra como frete grátis. Assim o lucro do pedido bate com o "Total" do ML menos o custo.
// A mesma venda não entra duas vezes: o número da venda fica guardado em "origem" (ml:NÚMERO).
import type { CelLida } from './xlsxLer'
import type { Pedido, PedidoDraft, StatusPedido } from './pedidos'
import { foldText } from './texto'

export interface ItemML { anuncio: string; titulo: string; variacao: string; qtd: number; precoCents: number }
export interface VendaML {
  numero: string; data: string; statusML: string; status: StatusPedido; comprador: string; cidade: string
  itens: ItemML[]; taxaCents: number; freteOficinaCents: number; totalCents: number; entrega: string; cancelada: boolean
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
/** "5 de dezembro de 2026 01:48 hs." → 2026-12-05 */
export function dataML(s: CelLida): string {
  const m = /(\d{1,2}) de ([a-zç]+) de (\d{4})/i.exec(String(s ?? ''))
  if (!m) return ''
  const mes = MESES.indexOf(m[2].toLowerCase()) + 1
  return mes ? `${m[3]}-${String(mes).padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''
}
const cent = (v: CelLida) => { const n = typeof v === 'number' ? v : Number(String(v ?? '').trim().replace(/\./g, '').replace(',', '.')); return Number.isFinite(n) ? Math.round(n * 100) : 0 }
const txt = (v: CelLida) => String(v ?? '').trim()

/** Estado do ML → status do pedido. */
export function statusML(e: string): { status: StatusPedido; cancelada: boolean } {
  const f = foldText(e)
  if (/cancel|reembolso|devolv/.test(f)) return { status: 'cancelado', cancelada: true }
  if (/^entregue/.test(f)) return { status: 'entregue', cancelada: false }
  if (/a caminho|enviado|em transito/.test(f)) return { status: 'pronto', cancelada: false }
  return { status: 'producao', cancelada: false } // para enviar, aguardando estoque, atrasado
}

/** Lê as linhas da planilha. Aceita só o relatório de vendas do ML (procura o cabeçalho "N.º de venda"). */
export function lerVendasML(linhas: CelLida[][]): VendaML[] {
  const h = linhas.findIndex((l) => foldText(txt(l[0])).startsWith('n.o de venda') || foldText(txt(l[0])).startsWith('n.º de venda') || foldText(txt(l[0])) === 'n.º de venda')
  if (h < 0) throw new Error('Esta planilha não parece ser o relatório de vendas do Mercado Livre (falta a coluna "N.º de venda").')
  const cab = linhas[h].map((c) => foldText(txt(c)))
  const col = (nome: string) => { const i = cab.findIndex((c) => c.startsWith(foldText(nome))); return i }
  const C = {
    numero: 0, data: col('data de venda'), estado: col('estado'), un: col('unidades'), receita: col('receita por produtos'),
    tarifa: col('tarifa de venda'), recEnvio: col('receita por envio'), tarEnvio: col('tarifas de envio'), difMedida: col('custo por diferencas'),
    descontos: col('descontos e bonus'), canc: col('cancelamentos e reembolsos'), total: col('total (brl)'), anuncio: col('# de anuncio'),
    titulo: col('titulo do anuncio'), variacao: col('variacao'), preco: col('preco unitario'), comprador: col('comprador'), cidade: col('cidade'), entrega: col('data de entrega'),
  }
  if ([C.data, C.estado, C.receita, C.titulo, C.preco, C.total].some((i) => i < 0)) throw new Error('A planilha do Mercado Livre mudou de formato: falta alguma coluna de valores. Mande o arquivo para o suporte.')
  const vendas: VendaML[] = []
  let pacote: VendaML | null = null; let faltamNoPacote = 0
  for (const l of linhas.slice(h + 1)) {
    const numero = txt(l[C.numero]); if (!/^\d{6,}$/.test(numero)) continue
    const estado = txt(l[C.estado])
    const item = (): ItemML => ({ anuncio: txt(l[C.anuncio]), titulo: txt(l[C.titulo]), variacao: txt(l[C.variacao]), qtd: Math.max(1, Math.round(Number(l[C.un]) || 1)), precoCents: cent(l[C.preco]) })
    // Linha de item dentro de um pacote: soma no pedido do pacote.
    if (pacote && faltamNoPacote > 0 && !txt(l[C.total])) { pacote.itens.push(item()); faltamNoPacote--; continue }
    pacote = null; faltamNoPacote = 0
    const st = statusML(estado)
    const recEnvio = C.recEnvio >= 0 ? cent(l[C.recEnvio]) : 0, tarEnvio = C.tarEnvio >= 0 ? cent(l[C.tarEnvio]) : 0
    const extras = (C.difMedida >= 0 ? cent(l[C.difMedida]) : 0) + (C.descontos >= 0 ? cent(l[C.descontos]) : 0)
    const v: VendaML = {
      numero, data: dataML(l[C.data]), statusML: estado, ...st, comprador: txt(l[C.comprador]), cidade: C.cidade >= 0 ? txt(l[C.cidade]) : '',
      itens: [], taxaCents: Math.max(0, -cent(l[C.tarifa]) - extras), freteOficinaCents: Math.max(0, -(tarEnvio + recEnvio)), totalCents: cent(l[C.total]),
      entrega: C.entrega >= 0 ? dataML(l[C.entrega]) : '',
    }
    const nPacote = /pacote de (\d+) produtos/i.exec(estado)
    if (nPacote) { pacote = v; faltamNoPacote = Number(nPacote[1]); v.status = 'producao'; v.statusML = estado; vendas.push(v); continue }
    v.itens.push(item()); vendas.push(v)
  }
  // Pacote: o status é o da primeira linha de item (o da linha do pacote só diz quantos produtos).
  for (const v of vendas) if (/pacote de/i.test(v.statusML)) {
    const det = linhas.slice(h + 1).find((l) => v.itens.length && txt(l[C.titulo]) === v.itens[0].titulo && dataML(l[C.data]) === v.data && txt(l[C.numero]) !== v.numero)
    if (det) { const st = statusML(txt(det[C.estado])); v.status = st.status; v.cancelada = st.cancelada; v.statusML = txt(det[C.estado]) }
  }
  return vendas
}

/** Nome que identifica o anúncio na tela de ligação (título + variação). */
export const chaveAnuncio = (i: Pick<ItemML, 'anuncio' | 'variacao'>) => `${i.anuncio}|${i.variacao}`
export const nomeAnuncio = (i: Pick<ItemML, 'titulo' | 'variacao'>) => i.variacao ? `${i.titulo} (${i.variacao.replace(/\s*:\s*/g, ': ').replace(/\s*\|\s*/g, ', ')})` : i.titulo

/** Melhor palpite de produto do cadastro para um anúncio: o que tem mais palavras em comum (mínimo 2). */
export function palpiteProduto(i: Pick<ItemML, 'titulo' | 'variacao'>, produtos: string[]): string {
  const palavras = (s: string) => new Set(foldText(s).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !['com', 'para', 'por', 'nome', 'cor', 'desenho'].includes(w)))
  const a = palavras(`${i.titulo} ${i.variacao}`)
  let melhor = '', pontos = 1
  for (const p of produtos) { const n = [...palavras(p)].filter((w) => a.has(w)).length; if (n > pontos) { pontos = n; melhor = p } }
  return melhor
}

export interface ResumoImportacao { novas: VendaML[]; jaImportadas: number; canceladas: number; anuncios: ItemML[] }
export const ORIGEM_ML = (n: string) => `ml:${n}`
export function resumoImportacao(vendas: VendaML[], pedidos: Pick<Pedido, 'origem'>[]): ResumoImportacao {
  const ja = new Set(pedidos.map((p) => p.origem).filter((o) => o.startsWith('ml:')))
  const novas = vendas.filter((v) => !ja.has(ORIGEM_ML(v.numero)))
  const anuncios = new Map<string, ItemML>()
  for (const v of novas) for (const i of v.itens) if (!anuncios.has(chaveAnuncio(i))) anuncios.set(chaveAnuncio(i), i)
  return { novas, jaImportadas: vendas.length - novas.length, canceladas: novas.filter((v) => v.cancelada).length, anuncios: [...anuncios.values()] }
}

/** Venda → pedido. vinculo: chave do anúncio → { nome do produto, custo por unidade }. */
export function pedidoDaVenda(v: VendaML, numero: number, vinculo: (i: ItemML) => { nome: string; custoCents: number }, canal: { id: string; nome: string }, hoje: string): PedidoDraft {
  const itens = v.itens.map((i) => { const p = vinculo(i); return { nome: p.nome.slice(0, 80), qtd: i.qtd, precoCents: i.precoCents, custoCents: p.custoCents } })
  const subtotal = itens.reduce((t, i) => t + i.qtd * i.precoCents, 0)
  return {
    numero, clienteId: '', clienteNome: (v.comprador || 'Comprador do Mercado Livre').slice(0, 60), data: v.data || hoje,
    entrega: v.entrega && v.entrega >= (v.data || hoje) ? v.entrega : '', status: v.status, itens,
    descontoCents: 0, freteCents: v.freteOficinaCents, freteGratis: v.freteOficinaCents > 0, recebidoCents: v.status === 'entregue' ? subtotal : 0,
    moeda: '', valorMoedaCents: 0, cotacao: 0, valorFinalCents: 0, contaFinId: '', baixas: [],
    obs: [`Mercado Livre, venda ${v.numero}`, v.statusML && `situação no ML: ${v.statusML}`, v.cidade && `cidade: ${v.cidade}`, `líquido no ML: R$ ${(v.totalCents / 100).toFixed(2).replace('.', ',')}`].filter(Boolean).join(' · ').slice(0, 500),
    canalId: canal.id, canalNome: canal.nome, origem: ORIGEM_ML(v.numero), taxaCents: v.cancelada ? 0 : v.taxaCents, impostoCents: 0,
  }
}
