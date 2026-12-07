import { describe, expect, it } from 'vitest'
import {
  addConta, addLancamento, categoriasUsadas, faltasLancamento, contasDoMes, nomeMes, parseContas, parseLancamentos, resultadoMes, somarMes, validarLancamento, vencimento,
  type ContaFixa, type Lancamento,
} from './financeiro'
import type { Pedido } from './pedidos'
import type { Filament } from './filament'

const ped = (p: Partial<Pedido>): Pedido => ({
  id: 'p', numero: 1, clienteId: '', clienteNome: 'Ana', data: '2026-12-05', entrega: '', status: 'confirmado',
  itens: [{ nome: 'Caneca', qtd: 2, precoCents: 5000, custoCents: 2000 }], descontoCents: 0, freteCents: 0, freteGratis: false, moeda: '', valorMoedaCents: 0, cotacao: 0, valorFinalCents: 0, contaFinId: '', recebidoCents: 0,
  obs: '', baixas: [], canalId: '', canalNome: '', origem: '', taxaCents: 0, impostoCents: 0, ...p,
})
const fil = (boughtAt: string, priceCents: number) => ({ id: boughtAt, name: 'PLA', supplier: '', brand: '', material: 'PLA', color: 'Preto', priceCents, weightG: 1000, boughtAt }) as Filament
const lanc = (p: Partial<Lancamento>): Lancamento => ({ id: 'l', data: '2026-12-10', descricao: '', categoria: 'Energia', valorCents: 10000, tipo: 'despesa', contaId: '', referente: '', socioId: '', devolver: false, vence: '', aPagar: false, compraId: '', contaFinId: '', pagoComId: '', ...p })

describe('financeiro: lançamentos e contas', () => {
  it('valida, normaliza e lê', () => {
    expect(validarLancamento({ ...lanc({}), valorCents: 0, categoria: '' })).toEqual(['Informe o valor, maior que zero.', 'Escolha a categoria.'])
    expect(validarLancamento({ ...lanc({ tipo: 'retirada', categoria: '' }) })).toEqual([])
    const [l] = addLancamento([], { ...lanc({ tipo: 'retirada', categoria: 'x' }) }, 'a')
    expect(l.categoria).toBe('Retirada')
    const [m] = addLancamento([], lanc({ categoria: 'embalagem ' }), 'b')
    expect(m.categoria).toBe('Embalagem')
    expect(parseLancamentos(JSON.stringify([m, { id: 1 }]))).toHaveLength(1)
    const c = addConta([], { nome: 'luz', categoria: 'energia', valorCents: 18000, dia: 10, ativa: true, desde: '2026-11', diaUtil: false }, 'c')
    expect(c[0]).toMatchObject({ nome: 'Luz', categoria: 'Energia' })
    expect(parseContas(JSON.stringify([...c, { id: 'x', dia: 40 }]))).toHaveLength(1)
  })
  it('meses e vencimento', () => {
    expect(somarMes('2026-12', 1)).toBe('2027-01'); expect(somarMes('2026-01', -1)).toBe('2025-12')
    expect(vencimento(31, '2027-02')).toBe('2027-02-28'); expect(vencimento(5, '2026-12')).toBe('2026-12-05')
    expect(nomeMes('2026-12')).toBe('dezembro de 2026')
  })
  it('contas do mês: paga, a vencer, atrasada; antes do início não aparece', () => {
    const contas: ContaFixa[] = [
      { id: 'luz', nome: 'Luz', categoria: 'Energia', valorCents: 18000, dia: 10, ativa: true, desde: '2026-11', diaUtil: false },
      { id: 'net', nome: 'Internet', categoria: 'Internet E Telefone', valorCents: 10000, dia: 20, ativa: true, desde: '2026-11', diaUtil: false },
      { id: 'das', nome: 'DAS', categoria: 'Impostos (DAS)', valorCents: 8000, dia: 20, ativa: true, desde: '2027-01', diaUtil: false },
      { id: 'old', nome: 'Velha', categoria: 'Outros', valorCents: 1, dia: 1, ativa: false, desde: '2026-01', diaUtil: false },
    ]
    const pagos = [lanc({ id: 'x', contaId: 'luz', referente: '2026-12', data: '2026-12-09' })]
    const l = contasDoMes(contas, pagos, '2026-12', '2026-12-21')
    expect(l.map((c) => [c.conta.id, !!c.pago, c.atrasada])).toEqual([['luz', true, false], ['net', false, true]])
    expect(categoriasUsadas([lanc({ categoria: 'Cursos' })], contas)).toContain('Cursos')
  })
})

describe('financeiro: resultado do mês (dinheiro real)', () => {
  const pedidos = [
    ped({ id: 'a', recebidoCents: 10000, status: 'entregue', entrega: '2026-12-08', taxaCents: 2000 }), // marketplace, tudo recebido
    ped({ id: 'b', recebidoCents: 5000 }), // sinal de metade
    ped({ id: 'c', recebidoCents: 10000, status: 'cancelado' }),
    ped({ id: 'd', data: '2026-11-30', recebidoCents: 10000 }), // outro mês
  ]
  const r = resultadoMes({
    pedidos, filamentos: [fil('2026-12-02', 9000), fil('2026-11-02', 9000)],
    lancs: [lanc({ valorCents: 15000 }), lanc({ id: 'r', tipo: 'retirada', categoria: 'Retirada', valorCents: 20000 }), lanc({ id: 'o', data: '2026-11-10' })],
    contas: [{ id: 'net', nome: 'Internet', categoria: 'Internet', valorCents: 10000, dia: 20, ativa: true, desde: '2026-12', diaUtil: false }],
    mes: '2026-12', hoje: '2026-12-15',
  })
  it('entrou: recebido menos a parte da taxa; cancelado e outro mês fora', () => {
    expect(r).toMatchObject({ recebido: 15000, taxas: 2000, entrou: 13000 })
  })
  it('saiu: filamento comprado no mês e despesas; retirada à parte', () => {
    expect(r.porCategoria).toEqual([{ categoria: 'Energia', valor: 15000 }, { categoria: 'Filamento', valor: 9000 }])
    expect(r).toMatchObject({ saiu: 24000, sobrou: -11000, retiradas: 20000, ficou: -31000 })
  })
  it('impressora (Equipamentos) é investimento: fora do Saiu e do Sobrou', () => {
    const r2 = resultadoMes({ pedidos: [], filamentos: [], lancs: [lanc({ valorCents: 15000 }), lanc({ id: 'k', categoria: 'Equipamentos', valorCents: 350000 })], contas: [], mes: '2026-12', hoje: '2026-12-15' })
    expect(r2).toMatchObject({ saiu: 15000, investimento: 350000, sobrou: -15000 })
  })
  it('à parte: lucro estimado dos entregues, a receber e contas em aberto', () => {
    expect(r.lucroPedidos).toBe(10000 - 4000 - 2000)
    expect(r.aReceber).toBe(5000)
    expect(r.contasAbertas).toBe(10000)
  })
})

describe('entrada avulsa (receita, 07/12/2026)', () => {
  it('soma em entrou e em outras entradas; precisa de categoria', () => {
    const r = resultadoMes({ pedidos: [], filamentos: [], lancs: [lanc({ tipo: 'receita', categoria: 'Venda avulsa', valorCents: 5000 }), lanc({ valorCents: 1000 })], contas: [], mes: '2026-12', hoje: '2026-12-10' })
    expect([r.entrou, r.outrasEntradas, r.saiu, r.sobrou]).toEqual([5000, 5000, 1000, 4000])
    expect(faltasLancamento({ ...lanc({ tipo: 'receita', categoria: '' }) }).map((f) => f.campo)).toContain('categoria')
  })
})
