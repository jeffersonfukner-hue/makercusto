import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { Compras } from './Compras'
import { itemVazio, normalizarCompra, type Compra } from './domain/compras'

const compra: Compra = { id: 'c1', ...normalizarCompra({ ref: 'r1', data: '2026-12-02', tipoLocal: 'fisica', local: 'Loja A', loja: '', link: '', forma: 'pix', parcelas: 1, primeiroVenc: '',
  socioId: '', devolver: false, freteCents: 0, itens: [{ ...itemVazio('insumo'), nome: 'Super Cola', precoCents: 1500, porEmbalagem: 100 }], obs: '', jurosCents: 0, contaFinId: '' }) }
const props = { mes: '2026-12', hoje: '2026-12-11', compras: [compra], socios: [], listas: { marcas: [], cores: [], fornecedores: [] }, onSalvar: async () => {}, onExcluir: async () => {} }

describe('compras: editar', () => {
  it('ficha da compra tem Editar quando dá para editar', () => {
    expect(renderToString(<Compras {...props} abrirCompra="r1" onEditar={async () => {}} />)).toContain('>Editar<')
    expect(renderToString(<Compras {...props} abrirCompra="r1" />)).not.toContain('>Editar<')
  })
  it('vindo de Movimentos, abre já no formulário com a compra preenchida', () => {
    const html = renderToString(<Compras {...props} abrirCompra="r1" editarAoAbrir onEditar={async () => {}} />)
    expect(html).toContain('Editar compra em Loja A'); expect(html).toContain('Salvar alterações'); expect(html).toContain('Super Cola')
    expect(html).not.toContain('Importar nota fiscal')
  })
})
