import { describe, expect, it } from 'vitest'
import { produtosSemCusto, usosDoProduto } from './vinculos'

const ped = (numero: number, nomes: string[], status = 'confirmado') => ({ numero, status, itens: nomes.map((nome) => ({ nome, qtd: 1, precoCents: 100, custoCents: 0 })) }) as any

describe('vínculos de produto pelo nome', () => {
  it('lista onde o produto é usado, sem ligar para maiúsculas e acentos', () => {
    expect(usosDoProduto('Troféu Microfone', { pedidos: [ped(1, ['trofeu microfone']), ped(2, ['Outro'])], prontos: [{ nome: 'TROFÉU MICROFONE' }], consig: [] }))
      .toEqual(['pedido #1', 'estoque de produtos prontos'])
    expect(usosDoProduto('Vaso', { pedidos: [], prontos: [], consig: [] })).toEqual([])
  })
  it('produtos dos pedidos ainda sem custo (sem produto salvo), sem os cancelados', () => {
    expect(produtosSemCusto([ped(1, ['Troféu', 'Vaso']), ped(2, ['troféu']), ped(3, ['Chaveiro'], 'cancelado')], ['vaso']))
      .toEqual([{ nome: 'Troféu', pedidos: [1, 2] }])
  })
})
