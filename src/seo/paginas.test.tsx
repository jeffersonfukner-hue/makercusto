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
    const s = sitemap([gruda], o.site, { 'peca-nao-gruda': '2026-12-05' })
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
    expect(sitemap([gruda], o.site, {}, true)).toContain('/dicas/sites-uteis/')
    expect(sitemap([gruda], o.site)).not.toContain('sites-uteis')
  })
  it('privacidade: canonical, o que guarda, como sair e no sitemap', () => {
    const h = paginaPrivacidade(o)
    for (const t of ['<link rel="canonical" href="https://exemplo.pages.dev/privacidade/" />', '<h1>Privacidade no MakerCusto</h1>', 'só o seu e-mail', 'sair da lista de espera', 'wa.me/5543998650196']) expect(h).toContain(t)
    expect(sitemap([], o.site)).toContain('<loc>https://exemplo.pages.dev/privacidade/</loc>')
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
  it('sitemap: data real de cada dica (publicação ou última mudança), e nada quando não se sabe', () => {
    const s = sitemap([{ ...gruda, atualizada: '2026-12-20' }, { ...lisa, atualizada: '2026-12-01' }], o.site, { [gruda.id]: '2026-12-14', [lisa.id]: '2026-12-05' })
    expect(s).toContain('/dicas/peca-nao-gruda/</loc><lastmod>2026-12-20</lastmod>')
    expect(s).toContain('/dicas/superficie-lisa-relevo/</loc><lastmod>2026-12-05</lastmod>')
    expect(s).toContain('/dicas/</loc><lastmod>2026-12-20</lastmod>')
    expect(s).toContain('<loc>https://exemplo.pages.dev/</loc></url>')
    expect(sitemap([{ ...gruda, atualizada: undefined }], o.site)).not.toContain('lastmod')
  })
  it('artigo com várias opções: todas na página, cada uma com o seu checklist, tabela e título para o Google', () => {
    const placa = DICAS.find((d) => d.id === 'placa-e-temperatura-da-mesa')!
    const h = paginaDica(placa, [placa], o)
    for (const t of [`<title>${placa.tituloBusca} | MakerCusto</title>`, 'class="artigo-tabela"', 'id="opcao-pla"', 'id="opcao-petg"', 'id="opcao-abs-e-asa"', 'id="opcao-tpu"', 'Checklist: PETG', '230–260 °C (padrão 245)', 'href="#opcao-tpu"']) expect(h).toContain(t)
    expect(h).not.toContain('class="dica-var"')
    expect(h).not.toContain('href="#checklist"')
    expect(h.match(/<h1/g)).toHaveLength(1)
    const ids = [...h.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('dica sem artigo continua só com o card', () => {
    const sem = DICAS.find((d) => !d.intro)!
    const h = paginaDica(sem, [sem], o)
    expect(h).not.toContain('class="artigo"')
    expect(h).not.toContain('class="dica-grupo"')
  })
  it('dicas relacionadas vêm primeiro em "Mais dicas", só as publicadas', () => {
    const c = DICAS.find((d) => d.id === 'chaveiro-verso-chapado-frente-3d')!
    const purga = DICAS.find((d) => d.id === 'menos-purga')!
    const h = paginaDica(c, [c, gruda, lisa, purga], o)
    const pos = ['superficie-lisa-relevo', 'menos-purga', 'peca-nao-gruda'].map((id) => h.indexOf(`href="/dicas/${id}/"`))
    expect(pos[0]).toBeGreaterThan(0)
    expect(pos).toEqual([...pos].sort((a, b) => a - b))
    expect(h).not.toContain('href="/dicas/sol3d-pla/"')
    expect(h.indexOf('src="/dicas/chaveiro-frente.jpg"')).toBeLessThan(h.indexOf('id="tabela"')) // fotos da peça logo depois da abertura
    expect(h).toContain('src="/dicas/chaveiro-verso.jpg"')
    for (const d of DICAS) for (const id of d.relacionadas ?? []) expect(DICAS.some((x) => x.id === id), `${d.id}: ${id}`).toBe(true)
  })
})
