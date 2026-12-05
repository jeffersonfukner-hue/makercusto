import { describe, expect, it } from 'vitest'
import { avisosDoPainel } from './avisos'
import type { ContaFixa, Lancamento } from './financeiro'

const lanc = (x: Partial<Lancamento>): Lancamento => ({ id: 'l', data: '2026-12-01', descricao: '', categoria: 'Material', valorCents: 52000, tipo: 'aporte', contaId: '', referente: '',
  socioId: '', devolver: false, vence: '', aPagar: false, compraId: '', contaFinId: '', pagoComId: '', ...x }) as Lancamento
const conta = (x: Partial<ContaFixa>): ContaFixa => ({ id: 'c', nome: 'Energia', categoria: 'Energia', valorCents: 18000, dia: 10, ativa: true, desde: '2026-01', diaUtil: false, ...x })
const jean = { id: 's1', nome: 'Jean', participacao: 50, ativo: true }

describe('avisos do Painel', () => {
  const hoje = '2026-12-05'
  it('conta fixa que vence em até 7 dias ou já venceu; paga não aparece', () => {
    const a = avisosDoPainel({ socios: [], lancs: [lanc({ id: 'p', tipo: 'despesa', contaId: 'c2', referente: '2026-12' })], contas: [conta({}), conta({ id: 'c2', nome: 'Internet', dia: 8 }), conta({ id: 'c3', nome: 'DAS', dia: 2 }), conta({ id: 'c4', nome: 'Aluguel', dia: 25 })], cartoes: {}, hoje })
    expect(a.map((x) => x.texto)).toEqual(['DAS: venceu há 3 dias', 'Energia: vence em 5 dias'])
    expect(a[0].atrasado).toBe(true)
  })
  it('virada do mês: conta do dia 2 do mês que vem entra no fim do mês', () => {
    const a = avisosDoPainel({ socios: [], lancs: [], contas: [conta({ nome: 'DAS', dia: 2 })], cartoes: {}, hoje: '2026-12-28' })
    expect(a.map((x) => x.texto)).toEqual(['DAS: venceu há 26 dias', 'DAS: vence em 5 dias']) // a de dezembro ficou sem pagar
  })
  it('devolução a sócio com prazo perto; parcela de cartão', () => {
    const a = avisosDoPainel({ socios: [jean], cartoes: { cart: 'Nubank' }, contas: [], hoje, lancs: [
      lanc({ id: 'd', socioId: 's1', devolver: true, vence: '2026-12-06', descricao: 'Filamentos no cartão' }),
      lanc({ id: 'x', tipo: 'despesa', categoria: 'Filamento', aPagar: true, vence: '2026-12-10', contaFinId: 'cart', valorCents: 9000, compraId: 'k' }),
    ] })
    expect(a.map((x) => x.texto)).toEqual(['Devolver a Jean: vence amanhã (Filamentos no cartão)', 'Fatura Nubank: vence em 5 dias'])
  })
})
