import { describe, expect, it } from 'vitest'
import { comprasDoFornecedor, type Compra } from './compras'

const c = (id: string, local: string, loja: string, data: string) => ({ id, local, loja, data }) as Compra
describe('comprasDoFornecedor', () => {
  it('acha pela loja ou pelo local, sem acento e sem maiúscula, da mais nova para a mais antiga', () => {
    const l = [c('a', 'Mercado Livre', 'Voolt3D', '2026-11-01'), c('b', 'voolt3d', '', '2026-12-01'), c('c', 'Shopee', 'Outra', '2026-12-02')]
    expect(comprasDoFornecedor(l, 'Voolt3D ').map((x) => x.id)).toEqual(['b', 'a'])
    expect(comprasDoFornecedor(l, '')).toEqual([])
  })
})
