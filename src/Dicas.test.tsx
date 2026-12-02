import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { Dicas, CardDica } from './Dicas'
import { DICAS } from './dicas'

describe('Dicas', () => {
  it('mostra os cards como checklist, com filtro por tipo, prints e Limpar', () => {
    const html = renderToString(<Dicas />)
    for (const t of ['Tipo de dica', 'Todas', 'Acabamento', 'Multicor', 'Superfície lisa antes de imprimir relevo em outra cor', 'Interface shells', 'All top surfaces', 'Usar uma peça como torre de purga', 'Flush into this object', 'Ver prints', 'Ver por quê', 'Limpar', '0 de 7', 'Dúvidas comuns', 'Posso desligar a torre', 'Prime tower', 'dicas/ironing.png']) expect(html).toContain(t)
  })
  it('mostra a escolha de fatiador só quando a dica tem variações', () => {
    const d = { ...DICAS[1], variacoes: [DICAS[1].variacoes[0], { fatiador: 'PrusaSlicer', ajustes: [{ campo: 'Wipe into this object', onde: 'Botão direito', valor: 'marcado' }] }] }
    expect(renderToString(<CardDica d={d} />)).toContain('aria-label="Fatiador"')
    expect(renderToString(<CardDica d={DICAS[1]} />)).not.toContain('aria-label="Fatiador"')
  })
  it('toda dica tem pelo menos um ajuste em cada variação', () => {
    for (const d of DICAS) for (const v of d.variacoes) expect(v.ajustes.length).toBeGreaterThan(0)
  })
})
