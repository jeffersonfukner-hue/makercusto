import { describe, expect, it } from 'vitest'
import { vendasDoProduto } from './FichaProduto'
import type { Pedido } from './domain/pedidos'

const ped = (o: Partial<Pedido>): Pedido => ({ id: 'p', numero: 1, clienteId: '', clienteNome: 'Ana', data: '2026-12-05', entrega: '', status: 'entregue', itens: [],
  descontoCents: 0, freteCents: 0, recebidoCents: 0, freteGratis: false, moeda: '', valorMoedaCents: 0, cotacao: 0, valorFinalCents: 0, contaFinId: '', obs: '', baixas: [],
  canalId: '', canalNome: 'Shopee', origem: '', taxaCents: 0, impostoCents: 0, ...o })

describe('vendasDoProduto', () => {
  const hoje = new Date('2026-12-10T12:00:00')
  it('soma peças, valor e sobra do item com o mesmo nome (sem acento e sem maiúscula) nos últimos 30 dias', () => {
    const v = vendasDoProduto('Caneca Time', [
      ped({ id: 'a', itens: [{ nome: 'caneca time', qtd: 2, precoCents: 5000, custoCents: 2000 }, { nome: 'Outro', qtd: 1, precoCents: 100, custoCents: 50 }] }),
      ped({ id: 'b', status: 'cancelado', itens: [{ nome: 'Caneca Time', qtd: 9, precoCents: 5000, custoCents: 2000 }] }),
      ped({ id: 'c', data: '2026-10-01', itens: [{ nome: 'Caneca Time', qtd: 9, precoCents: 5000, custoCents: 2000 }] }),
    ], hoje)
    expect(v).toHaveLength(1)
    expect(v[0]).toMatchObject({ qtd: 2, valor: 10000, sobra: 6000, canal: 'Shopee' })
  })
})
