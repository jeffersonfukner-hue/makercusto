import { describe, expect, it } from 'vitest'
import { interpretar, lerReferencia, referencia, tokenConfere, validade } from './_shared/asaas'

const U = '00000000-0000-0000-0000-00000000000a'
const pagamento = (event: string, x: object = {}) => ({
  id: 'evt_1', event,
  payment: { id: 'pay_1', subscription: 'sub_1', billingType: 'PIX', dueDate: '2026-12-10', externalReference: referencia(U, 'pro', 'mensal'), ...x },
})

describe('aviso do Asaas', () => {
  it('referência externa', () => {
    expect(lerReferencia(`${U}:comunidade:anual`)).toEqual({ userId: U, plano: 'comunidade', ciclo: 'anual' })
    expect(lerReferencia(`${U}:gratis:mensal`)).toBeNull()
    expect(lerReferencia('outra-coisa')).toBeNull()
  })
  it('validade: vencimento mais um ciclo, fim do dia em Brasília; mês curto', () => {
    expect(validade('2026-12-10', 'mensal')).toBe('2027-01-11T02:59:59.000Z')
    expect(validade('2027-01-31', 'mensal')).toBe('2027-03-01T02:59:59.000Z') // 28/02 23:59 em -03:00
    expect(validade('2026-12-10', 'anual')).toBe('2027-12-11T02:59:59.000Z')
    expect(validade('x', 'mensal')).toBeNull()
  })
  it('pago, atrasado, estorno e cancelamento', () => {
    expect(interpretar(pagamento('PAYMENT_RECEIVED'))).toEqual({
      evento: 'evt_1', acao: 'pago', userId: U, plano: 'pro', validoAte: '2027-01-11T02:59:59.000Z', forma: 'pix', externo: 'sub_1' })
    expect(interpretar(pagamento('PAYMENT_CONFIRMED', { billingType: 'CREDIT_CARD' }))?.forma).toBe('cartao')
    expect(interpretar(pagamento('PAYMENT_RECEIVED', { billingType: 'BOLETO' }))?.forma).toBeNull()
    expect(interpretar(pagamento('PAYMENT_OVERDUE'))).toMatchObject({ acao: 'atrasado', validoAte: null })
    expect(interpretar(pagamento('PAYMENT_REFUNDED'))?.acao).toBe('estornado')
    expect(interpretar({ id: 'evt_2', event: 'SUBSCRIPTION_DELETED', subscription: { id: 'sub_1', externalReference: `${U}:pro:mensal` } }))
      .toMatchObject({ acao: 'cancelado', externo: 'sub_1' })
  })
  it('ignora aviso que não muda plano ou que não é do MakerCusto', () => {
    expect(interpretar(pagamento('PAYMENT_CREATED'))).toBeNull()
    expect(interpretar(pagamento('PAYMENT_RECEIVED', { externalReference: null }))).toBeNull()
    expect(interpretar(null)).toBeNull()
  })
  it('sem id do aviso, monta um a partir do pagamento', () => {
    expect(interpretar({ ...pagamento('PAYMENT_RECEIVED'), id: undefined })?.evento).toBe('PAYMENT_RECEIVED:pay_1')
  })
  it('token', () => {
    expect(tokenConfere('abc', 'abc')).toBe(true)
    expect(tokenConfere('abd', 'abc')).toBe(false)
    expect(tokenConfere(null, 'abc')).toBe(false)
    expect(tokenConfere('abc', undefined)).toBe(false)
  })
})
