import { describe, expect, it } from 'vitest'
import { DICAS } from '../dicas'
import { LINKS } from '../links'
import { descricaoDica, jsonLd, paginaDica, paginaIndice, paginaPrivacidade, paginaSites, robots, sitemap } from './paginas'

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
    expect(robots(o.site)).toContain('Disallow: /ferramentas/')
  })
  it('escapa texto nas metas', () => {
    const d = { ...gruda, titulo: 'A "teste" <b>' }
    expect(paginaDica(d, [d], o)).toContain('<title>A &quot;teste&quot; &lt;b&gt; |')
  })
  it('site de dicas: índice com busca e cards, página de sites úteis, menu com os três atalhos', () => {
    const i = paginaIndice([gruda, lisa], o, true)
    for (const t of ['class="pendsearch pp-busca"', 'data-busca=', 'href="/dicas/sites-uteis/"', 'href="/#/calculadora"']) expect(i).toContain(t)
    const orca = LINKS.find((l) => l.id === 'link-orcaslicer')!
    const s = paginaSites([orca], o)
    expect(s).toContain('<link rel="canonical" href="https://exemplo.pages.dev/dicas/sites-uteis/" />')
    expect(s).toContain('href="https://github.com/OrcaSlicer/OrcaSlicer/releases"')
    expect(s).not.toContain('afiliado')
    expect(sitemap([gruda], o.site, '2026-12-05', true)).toContain('/dicas/sites-uteis/')
    expect(sitemap([gruda], o.site, '2026-12-05')).not.toContain('sites-uteis')
  })
  it('privacidade: canonical, o que guarda, como sair e no sitemap', () => {
    const h = paginaPrivacidade(o)
    for (const t of ['<link rel="canonical" href="https://exemplo.pages.dev/privacidade/" />', '<h1>Privacidade no MakerCusto</h1>', 'só o seu e-mail', 'sair da lista de espera', 'wa.me/5543998650196']) expect(h).toContain(t)
    expect(sitemap([], o.site, '2026-12-11')).toContain('<loc>https://exemplo.pages.dev/privacidade/</loc>')
  })
  it('compartilhamento e dados estruturados: imagem OG e Article na dica', () => {
    const sem = DICAS.find((d) => !d.intro)!
    const h = paginaDica(sem, [sem], o)
    expect(h).toContain('<meta property="og:image" content="https://exemplo.pages.dev/marca/og-makercusto.png" />')
    expect(h).toContain('<meta name="twitter:card" content="summary_large_image" />')
    const ld = JSON.parse(h.match(/<script type="application\/ld\+json">(.*?)<\/script>/)![1])
    expect(ld['@type']).toBe('Article')
    expect(ld.mainEntityOfPage).toBe(`https://exemplo.pages.dev/dicas/${sem.id}/`)
    expect(jsonLd({ a: '</script>' })).not.toContain('</script></script>')
  })
})

describe('dica em formato de artigo', () => {
  const forte = DICAS.find((d) => d.id === 'peca-mais-resistente')!
  it('artigo: h1, abertura, atalho para o checklist, uma seção por aba que muda e o checklist agrupado', () => {
    const h = paginaDica(forte, [forte, gruda], o)
    for (const t of ['<h1>Peça mais resistente</h1>', 'class="artigo-lead"', 'href="#checklist"', 'id="checklist"', 'id="aba-resistencia"', 'id="aba-na-mesa"',
      'Esta dica mexe em <b>2 lugares</b>', 'Checklist: Peça mais resistente', 'Aparecem só as abas do fatiador que mudam', 'class="dica-grupo-cnt">0 de 4', 'class="dica-grupo-cnt">0 de 1',
      'Na prática:', 'Nesta página', 'Dúvidas comuns', 'data-url="https://exemplo.pages.dev/dicas/peca-mais-resistente/"', 'href="/dicas/peca-nao-gruda/"']) expect(h).toContain(t)
    expect(h.match(/<h1/g)).toHaveLength(1)
    const ld = JSON.parse(h.match(/<script type="application\/ld\+json">(.*?)<\/script>/)![1])
    expect(ld['@graph'].map((x: { '@type': string }) => x['@type'])).toEqual(['Article', 'BreadcrumbList'])
    expect(descricaoDica(forte)).toContain('Sua peça quebra ou racha')
  })
  it('dica sem artigo continua só com o card', () => {
    const sem = DICAS.find((d) => !d.intro)!
    const h = paginaDica(sem, [sem], o)
    expect(h).not.toContain('class="artigo"')
    expect(h).not.toContain('class="dica-grupo"')
  })
})
