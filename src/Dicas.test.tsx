import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { Dicas, CardDica, dicasVisiveis } from './Dicas'
import { DICAS, TIPOS_DICA, buscarDicas } from './dicas'

describe('Dicas', () => {
  it('mostra os cards como checklist, com busca, filtro por tipo, prints e Limpar', () => {
    const html = renderToString(<Dicas />)
    for (const t of ['Buscar dica', 'Tipo de dica', 'Todas', 'Primeira camada', 'Cortar e emendar', 'Superfície lisa antes de imprimir relevo em outra cor', 'Interface shells', 'Usar uma peça como torre de purga', 'Emenda com pino solto (Dowel)', 'Sintoma:', 'Ver prints', 'Ver por quê', 'Dúvidas comuns', 'Limpar', 'dicas/ironing.png']) expect(html).toContain(t)
  })
  it('público vê só as publicadas; o dono vê todas, com a situação e o botão', () => {
    const pub = renderToString(<Dicas inicial={['superficie-lisa-relevo']} />)
    expect(pub).toContain('Superfície lisa')
    expect(pub).not.toContain('Usar uma peça como torre de purga')
    expect(pub).not.toContain('Publicar')
    const dono = renderToString(<Dicas dono inicial={['superficie-lisa-relevo']} />)
    for (const t of ['Usar uma peça como torre de purga', 'A testar', 'Publicada', 'Publicar', 'Tirar do ar', 'Só você vê']) expect(dono).toContain(t)
    expect(renderToString(<Dicas inicial={[]} />)).toContain('As primeiras dicas estão em teste')
  })
  it('filtra por situação para o dono', () => {
    const p = new Set(['superficie-lisa-relevo'])
    expect(dicasVisiveis(DICAS, p, true, 'publicadas').map((d) => d.id)).toEqual(['superficie-lisa-relevo'])
    expect(dicasVisiveis(DICAS, p, true, 'a-testar')).toHaveLength(DICAS.length - 1)
    expect(dicasVisiveis(DICAS, null, false)).toHaveLength(DICAS.length)
  })
  it('busca ignora acento e procura no sintoma e nos ajustes', () => {
    expect(buscarDicas(DICAS, 'ima').map((d) => d.id)).toContain('pausa-para-ima')
    expect(buscarDicas(DICAS, 'warping').map((d) => d.id)).toContain('cantos-levantando')
    expect(buscarDicas(DICAS, 'Dowel').map((d) => d.id)).toContain('emenda-com-dowel')
    expect(buscarDicas(DICAS, '')).toHaveLength(DICAS.length)
  })
  it('mostra a escolha de fatiador só quando a dica tem variações', () => {
    const base = DICAS.find((d) => d.id === 'menos-purga')!
    const d = { ...base, variacoes: [base.variacoes[0], { fatiador: 'PrusaSlicer', ajustes: [{ campo: 'Wipe into this object', onde: 'Botão direito', valor: 'marcado' }] }] }
    expect(renderToString(<CardDica d={d} />)).toContain('aria-label="Fatiador"')
    expect(renderToString(<CardDica d={base} />)).not.toContain('aria-label="Fatiador"')
  })
  it('dados consistentes: ids únicos e em formato aceito pelo banco, tipos válidos, ajustes em toda variação', () => {
    const ids = DICAS.map((d) => d.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const d of DICAS) {
      expect(d.id).toMatch(/^[a-z0-9-]{1,80}$/)
      expect(TIPOS_DICA).toContain(d.tipo)
      for (const v of d.variacoes) {
        expect(v.ajustes.length).toBeGreaterThan(0)
        expect(new Set(v.ajustes.map((a) => a.campo)).size).toBe(v.ajustes.length)
      }
    }
  })
})
