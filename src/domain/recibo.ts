// Recibo e orçamento do pedido (05/12/2026): o mesmo documento serve para imprimir, salvar em PDF e mandar como texto no WhatsApp.
// Orçamento enquanto o pedido está em orçamento; depois vira recibo. Moeda estrangeira: mostra os valores em reais (estimados).
import { money } from '../format'
import { totais, type Pedido } from './pedidos'

export interface LinhaDoc { rotulo: string; valor: string; forte?: boolean }
export interface DocPedido { titulo: string; oficina: string; numero: number; cliente: string; data: string; itens: { desc: string; qtd: number; unit: string; total: string }[]; contas: LinhaDoc[]; rodape: string[] }

const dia = (d: string) => d ? d.split('-').reverse().join('/') : ''

export function docPedido(p: Pedido, oficina: string): DocPedido {
  const t = totais(p)
  const orc = p.status === 'orcamento'
  const contas: LinhaDoc[] = [{ rotulo: 'Subtotal', valor: money(t.subtotal) }]
  if (p.descontoCents > 0) contas.push({ rotulo: 'Desconto', valor: `- ${money(p.descontoCents)}` })
  if (p.freteGratis && p.freteCents > 0) contas.push({ rotulo: 'Frete', valor: 'grátis' })
  else if (t.freteCobrado > 0) contas.push({ rotulo: 'Frete', valor: money(t.freteCobrado) })
  if (t.cambio) contas.push({ rotulo: 'Ajuste do câmbio', valor: money(t.cambio) })
  contas.push({ rotulo: 'Total', valor: money(t.total), forte: true })
  if (!orc && p.status !== 'cancelado') {
    if (p.recebidoCents > 0) contas.push({ rotulo: 'Recebido', valor: money(Math.min(p.recebidoCents, t.total)) })
    contas.push({ rotulo: t.aReceber > 0 ? 'Falta pagar' : 'Situação', valor: t.aReceber > 0 ? money(t.aReceber) : 'Pago', forte: t.aReceber > 0 })
  }
  const rodape: string[] = []
  if (p.entrega) rodape.push(`${orc ? 'Prazo de entrega' : 'Entrega'}: ${dia(p.entrega)}`)
  if (p.obs.trim()) rodape.push(`Observações: ${p.obs.trim()}`)
  if (orc) rodape.push('Orçamento sujeito a confirmação. Valores podem mudar se o pedido mudar.')
  return {
    titulo: orc ? 'Orçamento' : p.status === 'cancelado' ? 'Pedido cancelado' : 'Recibo',
    oficina: oficina.trim(), numero: p.numero, cliente: p.clienteNome, data: dia(p.data),
    itens: p.itens.map((i) => ({ desc: i.nome, qtd: i.qtd, unit: money(i.precoCents), total: money(i.qtd * i.precoCents) })),
    contas, rodape,
  }
}

/** Texto simples para colar no WhatsApp (sem tabela). */
export function textoDoc(d: DocPedido): string {
  return [
    `*${d.titulo} #${d.numero}*${d.oficina ? ` · ${d.oficina}` : ''}`,
    `Cliente: ${d.cliente} · ${d.data}`,
    '',
    ...d.itens.map((i) => `${i.qtd} × ${i.desc}: ${i.total}${i.qtd > 1 ? ` (${i.unit} cada)` : ''}`),
    '',
    ...d.contas.map((c) => c.forte ? `*${c.rotulo}: ${c.valor}*` : `${c.rotulo}: ${c.valor}`),
    ...(d.rodape.length ? ['', ...d.rodape] : []),
  ].join('\n')
}
