// Regras puras do aviso (webhook) do Asaas: transforma o aviso numa ação para a função aplicar_evento_cobranca.
// Sem dependência de Deno, para rodar também nos testes (vitest).
// A referência externa da assinatura é montada pelo app ao assinar: "<id da pessoa>:<plano>:<ciclo>".
// Pontos para confirmar no ambiente de testes do Asaas: nomes dos eventos e como o Pix Automático aparece.

export type Acao = 'pago' | 'atrasado' | 'cancelado' | 'estornado'
export type Ciclo = 'mensal' | 'anual'
export interface Evento {
  evento: string; acao: Acao; userId: string; plano: 'comunidade' | 'pro'
  validoAte: string | null; forma: 'cartao' | 'pix_automatico' | 'pix' | null; externo: string | null
}

const ACOES: Record<string, Acao> = {
  PAYMENT_CONFIRMED: 'pago', PAYMENT_RECEIVED: 'pago',
  PAYMENT_OVERDUE: 'atrasado', PAYMENT_CREDIT_CARD_CAPTURE_REFUSED: 'atrasado',
  PAYMENT_REFUNDED: 'estornado', PAYMENT_CHARGEBACK_REQUESTED: 'estornado',
  SUBSCRIPTION_DELETED: 'cancelado', SUBSCRIPTION_INACTIVATED: 'cancelado',
}
const FORMAS: Record<string, Evento['forma']> = { CREDIT_CARD: 'cartao', PIX: 'pix' } // sem boleto (decisão do dono)
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Referência externa "<uuid>:<plano>:<ciclo>". Nula se não for do MakerCusto. */
export function lerReferencia(ref: unknown): { userId: string; plano: 'comunidade' | 'pro'; ciclo: Ciclo } | null {
  if (typeof ref !== 'string') return null
  const [userId, plano, ciclo = 'mensal'] = ref.split(':')
  if (!UUID.test(userId ?? '') || (plano !== 'comunidade' && plano !== 'pro') || (ciclo !== 'mensal' && ciclo !== 'anual')) return null
  return { userId, plano, ciclo }
}
export const referencia = (userId: string, plano: 'comunidade' | 'pro', ciclo: Ciclo) => `${userId}:${plano}:${ciclo}`

/** Validade de um pagamento: o vencimento mais um ciclo, até o fim do dia (horário de Brasília). */
export function validade(vencimento: string, ciclo: Ciclo): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(vencimento)
  if (!m) return null
  const [a, mes, d] = [Number(m[1]), Number(m[2]) - 1 + (ciclo === 'anual' ? 12 : 1), Number(m[3])]
  const ultimo = new Date(Date.UTC(a, mes + 1, 0)).getUTCDate() // 31/01 + 1 mês = 28 ou 29/02
  const fim = new Date(Date.UTC(a, mes, Math.min(d, ultimo), 23 + 3, 59, 59)) // 23:59:59 em -03:00
  return fim.toISOString()
}

/** Aviso do Asaas para ação. Nulo: aviso que não muda o plano (ignorar e responder 200). */
export function interpretar(corpo: any): Evento | null {
  const acao = ACOES[corpo?.event]
  if (!acao) return null
  const obj = corpo.payment ?? corpo.subscription
  const ref = lerReferencia(obj?.externalReference)
  if (!ref) return null
  const id = typeof corpo.id === 'string' && corpo.id ? corpo.id : `${corpo.event}:${obj?.id ?? ''}`
  const externo = corpo.payment ? (corpo.payment.subscription ?? null) : (corpo.subscription?.id ?? null)
  return {
    evento: id, acao, userId: ref.userId, plano: ref.plano,
    validoAte: acao === 'pago' ? validade(String(corpo.payment?.dueDate ?? ''), ref.ciclo) : null,
    forma: FORMAS[corpo.payment?.billingType] ?? null, externo,
  }
}

/** Compara o token do cabeçalho com o configurado, em tempo constante. */
export function tokenConfere(recebido: string | null, esperado: string | undefined) {
  if (!recebido || !esperado || recebido.length !== esperado.length) return false
  let dif = 0
  for (let i = 0; i < esperado.length; i++) dif |= recebido.charCodeAt(i) ^ esperado.charCodeAt(i)
  return dif === 0
}
