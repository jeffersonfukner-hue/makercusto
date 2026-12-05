// Avisos do Painel (ideia aprovada em "Depois", feita em 04/12/2026): o que vence nos próximos dias ou já venceu, em um lugar só.
// - contas fixas do mês (e do começo do mês que vem) ainda sem pagamento;
// - parcelas e faturas de cartão a pagar;
// - dinheiro que a empresa deve devolver a um sócio, com prazo.
// Só avisa: pagar e devolver continuam no Financeiro. Dinheiro em centavos; datas AAAA-MM-DD.
import { contasDoMes, mesDe, parcelasAPagar, somarMes, type ContaFixa, type Lancamento } from './financeiro'
import { resumoSocios, type Socio } from './socios'

export interface AvisoPainel { tipo: 'conta' | 'parcela' | 'socio'; texto: string; valor: number; vence: string; atrasado: boolean; aba: 'contas' | 'socios' }
export const JANELA_DIAS = 7
/** Chave para o aviso abrir o Financeiro direto numa aba. */
/** Pedido que a tela de Pedidos abre ao chegar (vindo do Painel). */
export const ABRIR_PEDIDO = 'makercusto:abrir-pedido'
export const ABRIR_ABA_FIN = 'makercusto:abrir-aba-financeiro'

const dias = (de: string, ate: string) => Math.round((Date.parse(ate) - Date.parse(de)) / 864e5)
const quando = (vence: string, hoje: string) => {
  const d = dias(hoje, vence)
  if (d < 0) return `venceu há ${-d} ${-d === 1 ? 'dia' : 'dias'}`
  if (d === 0) return 'vence hoje'
  if (d === 1) return 'vence amanhã'
  return `vence em ${d} dias`
}

export function avisosDoPainel(o: { socios: Socio[]; lancs: Lancamento[]; contas: ContaFixa[]; cartoes: Record<string, string>; hoje: string; janela?: number }): AvisoPainel[] {
  const janela = o.janela ?? JANELA_DIAS
  const perto = (vence: string) => !!vence && dias(o.hoje, vence) <= janela
  const out: AvisoPainel[] = []
  const mes = mesDe(o.hoje)
  for (const m of [mes, somarMes(mes, 1)]) {
    for (const c of contasDoMes(o.contas, o.lancs, m, o.hoje)) {
      if (c.pago || !perto(c.venc)) continue
      out.push({ tipo: 'conta', texto: `${c.conta.nome}: ${quando(c.venc, o.hoje)}`, valor: c.conta.valorCents, vence: c.venc, atrasado: c.venc < o.hoje, aba: 'contas' })
    }
  }
  for (const p of parcelasAPagar(o.lancs, o.hoje, o.cartoes)) {
    if (!perto(p.vence)) continue
    out.push({ tipo: 'parcela', texto: `${p.descricao}: ${quando(p.vence, o.hoje)}`, valor: p.valor, vence: p.vence, atrasado: p.atrasada, aba: 'contas' })
  }
  for (const r of resumoSocios(o.socios, o.lancs, o.hoje)) {
    for (const p of r.pendentes) {
      const vence = p.lanc.vence
      if (!vence || !perto(vence)) continue
      out.push({ tipo: 'socio', texto: `Devolver a ${r.socio.nome}: ${quando(vence, o.hoje)}${p.lanc.descricao ? ` (${p.lanc.descricao})` : ''}`, valor: p.saldo, vence, atrasado: p.atrasado, aba: 'socios' })
    }
  }
  return out.sort((a, b) => Number(b.atrasado) - Number(a.atrasado) || a.vence.localeCompare(b.vence))
}
