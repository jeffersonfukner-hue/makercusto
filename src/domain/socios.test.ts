import { describe, expect, it } from 'vitest'
import { addSocio, dividir, parseSocios, resumoSocios, somaParticipacao, validarSocio, type Socio } from './socios'
import { addLancamento, normalizarLancamento, parseLancamentos, resultadoMes, validarLancamento, type Lancamento } from './financeiro'

const lanc = (p: Partial<Lancamento>): Lancamento => ({ id: 'l', data: '2026-12-10', descricao: '', categoria: 'Energia', valorCents: 10000, tipo: 'despesa',
  contaId: '', referente: '', socioId: '', devolver: false, vence: '', aPagar: false, compraId: '', contaFinId: '', pagoComId: '', ...p })
const jef: Socio = { id: 'j', nome: 'Jefferson', participacao: 50, ativo: true }
const ze: Socio = { id: 'z', nome: 'Zé', participacao: 50, ativo: true }

describe('sócios: cadastro', () => {
  it('valida, normaliza, não repete nome e lê', () => {
    expect(validarSocio({ nome: '', participacao: 120, ativo: true })).toEqual(['Informe o nome do sócio (até 40 letras).', 'Participação entre 0 e 100%.'])
    const l = addSocio([], { nome: ' ana maria ', participacao: 30, ativo: true }, 'a')
    expect(l[0].nome).toBe('Ana Maria')
    expect(() => addSocio(l, { nome: 'Ana maria', participacao: 10, ativo: true }, 'b')).toThrow('Já existe')
    expect(parseSocios(JSON.stringify([...l, { id: 2 }]))).toHaveLength(1)
    expect(somaParticipacao([jef, ze, { ...ze, id: 'x', ativo: false }])).toBe(100)
  })
})

describe('sócios: lançamentos', () => {
  it('aporte e devolução pedem o sócio; aporte pede o que entrou', () => {
    expect(validarLancamento(lanc({ tipo: 'aporte', categoria: 'Dinheiro' }))).toEqual(['Escolha o sócio.'])
    expect(validarLancamento(lanc({ tipo: 'aporte', categoria: 'Outro', socioId: 'z' }))).toEqual(['Escolha o que o sócio colocou.'])
    expect(validarLancamento(lanc({ tipo: 'devolucao', categoria: '' }))).toEqual(['Escolha o sócio.'])
  })
  it('normaliza: devolver só vale com sócio; retirada guarda o tipo', () => {
    expect(normalizarLancamento(lanc({ devolver: true, vence: '2027-01-10' }))).toMatchObject({ devolver: false, vence: '' })
    expect(normalizarLancamento(lanc({ socioId: 'z', devolver: false, vence: '2027-01-10' }))).toMatchObject({ devolver: false, vence: '' })
    expect(normalizarLancamento(lanc({ tipo: 'retirada', categoria: 'Divisão de lucro' })).categoria).toBe('Divisão de lucro')
    expect(normalizarLancamento(lanc({ tipo: 'retirada', categoria: 'qualquer' })).categoria).toBe('Retirada')
    expect(normalizarLancamento(lanc({ tipo: 'devolucao', socioId: 'z' })).categoria).toBe('Devolução ao sócio')
  })
  it('lê lançamentos antigos, sem os campos dos sócios', () => {
    const velho = { id: 'v', data: '2026-12-01', descricao: '', categoria: 'Energia', valorCents: 100, tipo: 'despesa', contaId: '', referente: '' }
    expect(parseLancamentos(JSON.stringify([velho]))[0]).toMatchObject({ socioId: '', devolver: false, vence: '' })
  })
  it('resultado: despesa paga por sócio conta; aporte e devolução não', () => {
    const lancs = [
      lanc({ id: 'a', socioId: 'z', devolver: true, valorCents: 150000, categoria: 'Peças' }),
      lanc({ id: 'b', tipo: 'aporte', categoria: 'Equipamento', socioId: 'z', valorCents: 350000 }),
      lanc({ id: 'c', tipo: 'devolucao', socioId: 'z', valorCents: 50000, categoria: '' }),
    ]
    const r = resultadoMes({ pedidos: [], filamentos: [], lancs, contas: [], mes: '2026-12', hoje: '2026-12-15' })
    expect(r.saiu).toBe(150000)
    expect(r.ficou).toBe(-150000)
  })
})

describe('sócios: resumo e divisão', () => {
  it('separa investido, a devolver (do que vence antes) e retiradas', () => {
    const lancs = [
      lanc({ id: 'f', tipo: 'aporte', categoria: 'Material', socioId: 'z', devolver: true, vence: '2027-01-10', valorCents: 150000, data: '2026-11-25' }),
      lanc({ id: 'g', socioId: 'z', devolver: true, vence: '2026-12-05', valorCents: 20000 }),
      lanc({ id: 'i', tipo: 'aporte', categoria: 'Equipamento', socioId: 'z', valorCents: 350000 }),
      lanc({ id: 'd', tipo: 'devolucao', socioId: 'z', valorCents: 30000, categoria: '' }),
      lanc({ id: 'p', tipo: 'retirada', categoria: 'Pró-labore', socioId: 'j', valorCents: 300000 }),
      lanc({ id: 'q', tipo: 'retirada', categoria: 'Divisão de lucro', socioId: 'j', valorCents: 10000 }),
    ]
    const [rj, rz] = resumoSocios([jef, ze], lancs, '2026-12-15')
    expect(rz.investido).toBe(350000)
    expect(rz.aDevolver).toBe(140000)
    expect(rz.pendentes.map((p) => [p.lanc.id, p.saldo, p.atrasado])).toEqual([['f', 140000, false]])
    expect(rj).toMatchObject({ proLabore: 300000, lucro: 10000, aDevolver: 0, investido: 0 })
  })
  it('marca atrasado quando passou da data', () => {
    const [r] = resumoSocios([ze], [lanc({ socioId: 'z', devolver: true, vence: '2026-12-01' })], '2026-12-15')
    expect(r.pendentes[0].atrasado).toBe(true)
  })
  it('divide pela participação; soma diferente de 100 divide na proporção; centavos não se perdem', () => {
    expect(dividir([jef, ze], 10001).map((p) => p.valor)).toEqual([5001, 5000])
    expect(dividir([{ ...jef, participacao: 60 }, { ...ze, participacao: 60 }], 1000).map((p) => p.valor)).toEqual([500, 500])
    expect(dividir([jef, ze], -5)).toEqual([])
    expect(addLancamento([], lanc({ tipo: 'aporte', categoria: 'Dinheiro', socioId: 'z', devolver: true }), 'x')[0].devolver).toBe(true)
  })
})

import { divisaoDoMes, materialDoMes } from './socios'
describe('reinvestimento antes da divisão', () => {
  const rolo = { id: 'r', name: 'PLA Preto', supplier: '', brand: '', material: 'PLA', color: 'Preto', priceCents: 10000, weightG: 1000, boughtAt: '2026-11-01' } as any
  const caixa = { id: 's', name: 'Caixa P', category: '', qty: 10, min: 0, costCents: 150, supplier: '' }
  const reg = (quando: string, g: number) => ({ id: quando, quando, nome: 'Caneca', qtd: 1, descontos: [{ id: 'r', nome: 'PLA', g, restante: 0, acabou: false, antes: 'em_uso' as any }], insumos: [{ nome: 'caixa p', qtd: 2 }] })
  it('soma o filamento pelo preço do rolo e os insumos pelo custo, só do mês', () => {
    expect(materialDoMes([reg('2026-12-03T10:00:00Z', 250), reg('2026-11-30T10:00:00Z', 999)], [rolo], [caixa], '2026-12')).toEqual({ filamento: 2500, insumos: 300, producoes: 1 })
  })
  it('pró-labore, reposição, reserva e o resto para dividir', () => {
    expect(divisaoDoMes({ sobrou: 600000, proLabore: 300000, material: 50000, reservaPct: 10 })).toEqual({ depoisProLabore: 300000, reposicao: 50000, reserva: 25000, paraDividir: 225000 })
    expect(divisaoDoMes({ sobrou: 320000, proLabore: 300000, material: 50000, reservaPct: 10 })).toEqual({ depoisProLabore: 20000, reposicao: 20000, reserva: 0, paraDividir: 0 })
    expect(divisaoDoMes({ sobrou: -1000, proLabore: 0, material: 500, reservaPct: 10 }).paraDividir).toBe(0)
  })
})
