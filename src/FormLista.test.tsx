import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { Ficha, FormComLista, ListaLateral } from './FormLista'

describe('formulário + lista', () => {
  it('lista lateral marca o aberto e o que acabou de entrar', () => {
    const html = renderToString(<ListaLateral ativo="a" destaque="b" onAbrir={() => {}} rotulo={(x) => `Abrir ${x.id}`}
      itens={[{ id: 'a', titulo: 'Caixas', sub: '02/12', valor: 'R$ 10' }, { id: 'b', titulo: 'Fita' }]} />)
    expect(html).toContain('class="on"'); expect(html).toContain('class="pisca"'); expect(html).toContain('aria-current="true"')
  })
  it('ficha esconde linhas vazias e o layout tem as duas colunas', () => {
    const html = renderToString(<FormComLista form={<Ficha titulo="Despesa" linhas={[{ rotulo: 'Valor', valor: 'R$ 1' }, { rotulo: 'Sócio', valor: '' }]} />} lista={<p>lista</p>} />)
    expect(html).toContain('Valor'); expect(html).not.toContain('Sócio')
    expect(html).toContain('formlista-form'); expect(html).toContain('formlista-rola')
  })
})
