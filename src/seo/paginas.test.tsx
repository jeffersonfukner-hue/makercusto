import { describe, expect, it } from 'vitest'
import { DICAS } from '../dicas'
import { descricaoDica, paginaDica, paginaIndice, robots, sitemap } from './paginas'

const o = { site: 'https://exemplo.pages.dev', css: ['/assets/index.css'] }
const lisa = DICAS.find((d) => d.id === 'superficie-lisa-relevo')!
const gruda = DICAS.find((d) => d.id === 'peca-nao-gruda')!

describe('páginas públicas das dicas', () => {
  it('página da dica: título, descrição, canonical, h1, convite e imagens pela raiz', () => {
    const h = paginaDica(lisa, [lisa, gruda], o)
    expect(h).toContain('<html lang="pt-BR">')
    expect(h).toContain('<title>Superfície lisa antes de imprimir relevo em outra cor | Dicas de impressão 3D | MakerCusto</title>')
    expect(h).toContain('<link rel="canonical" href="https://exemplo.pages.dev/dicas/superficie-lisa-relevo/" />')
    expect(h).toContain('<h1>Superfície lisa')
    expect(h).toContain('href="/#/calculadora"')
    expect(h).toContain('src="/dicas/ironing.png"')
    expect(h).toContain('href="/dicas/peca-nao-gruda/"')
    expect(h).toContain('<link rel="stylesheet" href="/assets/index.css" />')
    expect(h).not.toContain('google-site-verification')
    expect(paginaDica(lisa, [lisa], { ...o, verificacaoGoogle: 'abc' })).toContain('<meta name="google-site-verification" content="abc" />')
  })
  it('descrição curta para o Google, com o sintoma quando houver', () => {
    for (const d of DICAS) expect(descricaoDica(d).length).toBeLessThanOrEqual(155)
    expect(descricaoDica(gruda)).toContain('A primeira camada solta')
  })
  it('índice lista só as publicadas; sitemap e robots apontam para o site', () => {
    const i = paginaIndice([gruda], o)
    expect(i).toContain('Peça não gruda na mesa')
    expect(i).not.toContain('Superfície lisa')
    const s = sitemap([gruda], o.site, '2026-12-05')
    expect(s).toContain('<loc>https://exemplo.pages.dev/dicas/peca-nao-gruda/</loc>')
    expect(s).toContain('<loc>https://exemplo.pages.dev/</loc>')
    expect(robots(o.site)).toContain('Sitemap: https://exemplo.pages.dev/sitemap.xml')
  })
  it('escapa texto nas metas', () => {
    const d = { ...gruda, titulo: 'A "teste" <b>' }
    expect(paginaDica(d, [d], o)).toContain('<title>A &quot;teste&quot; &lt;b&gt; |')
  })
})
