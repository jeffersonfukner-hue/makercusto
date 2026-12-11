import { describe, expect, it } from 'vitest'
import { resumoContasMes, type ContaDoMes, type ParcelaAPagar } from './financeiro'

const conta = (id: string, valorCents: number) => ({ id, nome: id, categoria: 'Energia', valorCents, dia: 10, ativa: true, desde: '2026-01', diaUtil: false }) as ContaDoMes['conta']
const parc = (vence: string, valor: number, atrasada: boolean): ParcelaAPagar => ({ chave: vence, compraId: 'c', descricao: 'Parcela', vence, valor, lancs: [], atrasada, cartaoId: '' })

describe('resumoContasMes', () => {
  it('soma o que falta pagar no mês (com atrasadas de antes), o já pago e o atrasado', () => {
    const doMes: ContaDoMes[] = [
      { conta: conta('luz', 20000), venc: '2026-12-10', pago: null, atrasada: true },
      { conta: conta('net', 10000), venc: '2026-12-20', pago: null, atrasada: false },
      { conta: conta('das', 7000), venc: '2026-12-20', pago: { valorCents: 7100 } as ContaDoMes['pago'], atrasada: false },
    ]
    const r = resumoContasMes(doMes, [parc('2026-11-05', 5000, true), parc('2026-12-15', 3000, false), parc('2027-01-15', 9999, false)], '2026-12')
    expect(r).toEqual({ faltaPagar: 38000, contasAbertas: 4, pago: 7100, atrasadas: 2, atrasadoValor: 25000 })
  })
})
