import { describe, expect, it } from 'vitest'
import { ehDiaUtil, feriadosBancarios, proximoDiaUtil } from './feriados'
import { contasDoMes, parseContas, vencimento } from './financeiro'

describe('dias úteis e vencimentos', () => {
  it('feriados móveis de 2026 e 2027 (Carnaval, Sexta-feira Santa, Corpus Christi)', () => {
    expect([...feriadosBancarios(2026)].filter((d) => !/-(01-01|04-21|05-01|09-07|10-12|11-02|11-15|11-20|12-25)$/.test(d)).sort()).toEqual(['2026-02-16', '2026-02-17', '2026-04-03', '2026-06-04'])
    expect(feriadosBancarios(2027).has('2027-03-26')).toBe(true) // Sexta-feira Santa
  })
  it('fim de semana e feriado passam para o próximo dia útil', () => {
    expect(ehDiaUtil('2026-12-21')).toBe(true)
    expect(proximoDiaUtil('2026-12-20')).toBe('2026-12-21') // domingo
    expect(proximoDiaUtil('2026-06-20')).toBe('2026-06-22') // sábado
    expect(proximoDiaUtil('2026-11-20')).toBe('2026-11-23') // feriado numa sexta
  })
  it('DAS do MEI: dia 20 ou o dia útil seguinte', () => {
    expect(vencimento(20, '2026-12', true)).toBe('2026-12-21')
    expect(vencimento(20, '2026-12')).toBe('2026-12-20')
    expect(vencimento(20, '2027-01', true)).toBe('2027-01-20')
    const [das] = parseContas(JSON.stringify([{ id: 'd', nome: 'DAS', categoria: 'Impostos (DAS)', valorCents: 7690, dia: 20, ativa: true, desde: '2026-11', diaUtil: true }]))
    expect(contasDoMes([das], [], '2026-12', '2026-12-21')[0]).toMatchObject({ venc: '2026-12-21', atrasada: false })
  })
  it('contas antigas, sem a opção, continuam no dia fixo', () => {
    expect(parseContas(JSON.stringify([{ id: 'c', nome: 'Luz', categoria: 'Energia', valorCents: 0, dia: 20, ativa: true, desde: '2026-11' }]))[0].diaUtil).toBe(false)
  })
})
