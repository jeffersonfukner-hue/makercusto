// Páginas públicas das dicas (para o Google e para os links dos vídeos). Geradas no build por scripts/gerar-paginas.mjs,
// só para as dicas publicadas pelo dono. Usam o mesmo card do app (CardDica): mudou a dica, muda a página.
import { renderToStaticMarkup } from 'react-dom/server'
import { CardDica } from '../Dicas'
import { DICAS, type Dica } from '../dicas'
import { Logo } from '../Logo'

export { DICAS }
export type Opcoes = { site: string; css: string[]; verificacaoGoogle?: string }

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const corta = (s: string, n = 155) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…`)

export const descricaoDica = (d: Dica) => corta(d.sintoma ? `${d.sintoma} Checklist passo a passo para resolver, com os ajustes do fatiador.` : `${d.quando} Checklist passo a passo com os ajustes.`)

function casca(o: Opcoes, titulo: string, descricao: string, caminho: string, corpo: string) {
  const url = `${o.site}${caminho}`
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descricao)}" />
<link rel="canonical" href="${esc(url)}" />
<meta property="og:type" content="article" />
<meta property="og:title" content="${esc(titulo)}" />
<meta property="og:description" content="${esc(descricao)}" />
<meta property="og:url" content="${esc(url)}" />
<meta property="og:locale" content="pt_BR" />
${o.verificacaoGoogle ? `<meta name="google-site-verification" content="${esc(o.verificacaoGoogle)}" />\n` : ''}<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet" />
${o.css.map((c) => `<link rel="stylesheet" href="${esc(c)}" />`).join('\n')}
</head>
<body class="pagina-publica">
${corpo}
<script>${SCRIPT}</script>
</body>
</html>
`
}

// Checklist funcionando sem o app: marca, risca, conta e limpa. Pequeno e sem dependência.
const SCRIPT = `document.querySelectorAll('.dica').forEach(function(c){var b=c.querySelectorAll('.dica-lista input'),n=c.querySelector('.dica-cnt'),f=c.querySelector('.dica-barra span'),l=c.querySelector('.dica-limpar');function up(){var k=0;b.forEach(function(x){x.closest('li').classList.toggle('ok',x.checked);if(x.checked)k++});if(n)n.textContent=k+' de '+b.length;if(f)f.style.width=(b.length?k/b.length*100:0)+'%'}b.forEach(function(x){x.addEventListener('change',up)});if(l)l.addEventListener('click',function(){b.forEach(function(x){x.checked=false});up()})})`

function Topo() {
  return (
    <header className="pp-topo">
      <a href="/" aria-label="MakerCusto, página inicial"><Logo largura={110} /></a>
      <nav aria-label="Atalhos"><a href="/dicas/">Dicas</a><a className="btn-convite" href="/#/calculadora">Calculadora grátis</a></nav>
    </header>
  )
}

function Rodape() {
  return (
    <footer className="pp-rodape">
      <p><strong>MakerCusto</strong>: custo e preço de peças impressas em 3D, com filamento, energia, desgaste e falhas na conta.</p>
      <p><a href="/#/calculadora">Usar a calculadora grátis</a> · <a href="/dicas/">Todas as dicas</a></p>
    </footer>
  )
}

export function paginaDica(d: Dica, publicadas: Dica[], o: Opcoes): string {
  const outras = publicadas.filter((x) => x.id !== d.id && x.tipo === d.tipo).concat(publicadas.filter((x) => x.id !== d.id && x.tipo !== d.tipo)).slice(0, 6)
  const corpo = renderToStaticMarkup(
    <>
      <Topo />
      <main className="wrap pp-main">
        <nav className="pp-trilha" aria-label="Você está em"><a href="/">Início</a> › <a href="/dicas/">Dicas</a> › <span>{d.tipo}</span></nav>
        <CardDica d={d} pagina hrefCalc="/#/calculadora" />
        {!!outras.length && (
          <section className="pp-mais">
            <h2>Mais dicas</h2>
            <ul>{outras.map((x) => <li key={x.id}><a href={`/dicas/${x.id}/`}>{x.titulo}</a> <small>{x.tipo}</small></li>)}</ul>
          </section>
        )}
      </main>
      <Rodape />
    </>,
  )
  return casca(o, `${d.titulo} | Dicas de impressão 3D | MakerCusto`, descricaoDica(d), `/dicas/${d.id}/`, corpo)
}

export function paginaIndice(publicadas: Dica[], o: Opcoes): string {
  const tipos = [...new Set(publicadas.map((d) => d.tipo))]
  const corpo = renderToStaticMarkup(
    <>
      <Topo />
      <main className="wrap pp-main">
        <h1>Dicas de impressão 3D</h1>
        <p className="lead">Problemas comuns e ajustes do fatiador em formato de checklist, testados na prática. Marque cada item enquanto configura.</p>
        {tipos.map((t) => (
          <section className="pp-mais" key={t}>
            <h2>{t}</h2>
            <ul>{publicadas.filter((d) => d.tipo === t).map((d) => <li key={d.id}><a href={`/dicas/${d.id}/`}>{d.titulo}</a>{d.sintoma && <small> {d.sintoma}</small>}</li>)}</ul>
          </section>
        ))}
        <aside className="dica-convite"><p>Imprime para vender? Descubra o custo real de cada peça e o preço certo para cobrar.</p><a className="btn-convite" href="/#/calculadora">Calcular grátis, sem cadastro</a></aside>
      </main>
      <Rodape />
    </>,
  )
  return casca(o, 'Dicas de impressão 3D: problemas comuns e ajustes do fatiador | MakerCusto',
    'Checklists práticos para resolver peça que não gruda, warping, fios, emendas com pino, purga multicor e mais. Testados na prática.', '/dicas/', corpo)
}

export function sitemap(publicadas: Dica[], site: string, hoje: string): string {
  const urls = ['/', '/dicas/', ...publicadas.map((d) => `/dicas/${d.id}/`)]
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${esc(site + u)}</loc><lastmod>${hoje}</lastmod></url>`).join('\n')}
</urlset>
`
}

export const robots = (site: string) => `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`
