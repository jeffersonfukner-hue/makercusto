import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { Dicas } from './Dicas'

describe('Dicas', () => {
  it('mostra o card com título, resumo, passos e imagens', () => {
    const html = renderToString(<Dicas />)
    for (const t of ['Superfície lisa antes de imprimir relevo em outra cor', 'Interface Shells', 'Ironing', 'Ver passo a passo', 'dicas/ironing.png', 'Usar uma peça como torre de purga', 'Flush into this object']) expect(html).toContain(t)
  })
})
