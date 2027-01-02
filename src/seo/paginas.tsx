// Páginas públicas das dicas (para o Google e para os links dos vídeos). Geradas no build por scripts/gerar-paginas.mjs,
// só para as dicas publicadas pelo dono. Usam o mesmo card do app (CardDica): mudou a dica, muda a página.
import { renderToStaticMarkup } from 'react-dom/server'
import { ArtigoDica, CardDica, CardLink, ConviteCalculadora, IndiceArtigo } from '../Dicas'
import { DICAS, TIPOS_DICA, temArtigo, type Dica } from '../dicas'
import { LINKS, TIPOS_LINK, type Link } from '../links'
import { Logo } from '../Logo'
import { REDIRECIONA } from './redireciona'

export { DICAS, LINKS }
export type Opcoes = { site: string; css: string[]; verificacaoGoogle?: string }

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const corta = (s: string, n = 155) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…`)

export const descricaoDica = (d: Dica) => corta(d.intro ? d.intro : d.sintoma ? `${d.sintoma} Checklist passo a passo para resolver, com os ajustes do fatiador.` : `${d.quando} Checklist passo a passo com os ajustes.`)

// Imagem de compartilhamento (WhatsApp, redes): 1200 × 630, em public/marca.
export const IMAGEM_OG = '/marca/og-makercusto.png'

// Dados estruturados (JSON-LD) para o Google entender a página. "<" escapado para não fechar o <script>.
export const jsonLd = (x: object) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>`

function casca(o: Opcoes, titulo: string, descricao: string, caminho: string, corpo: string, ld?: object) {
  const url = `${o.site}${caminho}`
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<script>${REDIRECIONA}</script>
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descricao)}" />
<link rel="canonical" href="${esc(url)}" />
<meta property="og:type" content="article" />
<meta property="og:title" content="${esc(titulo)}" />
<meta property="og:description" content="${esc(descricao)}" />
<meta property="og:url" content="${esc(url)}" />
<meta property="og:locale" content="pt_BR" />
<meta property="og:site_name" content="MakerCusto" />
<meta property="og:image" content="${esc(o.site + IMAGEM_OG)}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
${ld ? `${jsonLd(ld)}\n` : ''}${o.verificacaoGoogle ? `<meta name="google-site-verification" content="${esc(o.verificacaoGoogle)}" />\n` : ''}<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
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
const SCRIPT = `(function(){var q=document.querySelector('.pp-busca');if(!q)return;var it=document.querySelectorAll('[data-busca]'),v=document.querySelector('.pp-vazio');function n(x){return x.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase()}q.addEventListener('input',function(){var t=n(q.value.trim()),k=0;it.forEach(function(e){var ok=!t||n(e.getAttribute('data-busca')).indexOf(t)>=0;e.hidden=!ok;if(ok)k++});document.querySelectorAll('.pp-grupo').forEach(function(g){g.hidden=!g.querySelector('[data-busca]:not([hidden])')});if(v)v.hidden=k>0})})();document.querySelectorAll('.dica').forEach(function(c){var b=c.querySelectorAll('.dica-lista input'),n=c.querySelector('.dica-cnt'),f=c.querySelector('.dica-barra span'),l=c.querySelector('.dica-limpar');function up(){var k=0;b.forEach(function(x){x.closest('li').classList.toggle('ok',x.checked);if(x.checked)k++});if(n)n.textContent=k+' de '+b.length;if(f)f.style.width=(b.length?k/b.length*100:0)+'%';c.querySelectorAll('.dica-grupo').forEach(function(g){var gb=g.querySelectorAll('input'),gk=0;gb.forEach(function(x){if(x.checked)gk++});var gc=g.querySelector('.dica-grupo-cnt');if(gc)gc.textContent=gk+' de '+gb.length})}b.forEach(function(x){x.addEventListener('change',up)});if(l)l.addEventListener('click',function(){b.forEach(function(x){x.checked=false});up()})});document.querySelectorAll('.dica-copiar').forEach(function(b){b.addEventListener('click',function(){var t=b.parentNode.querySelector('[data-prompt]');if(t&&navigator.clipboard)navigator.clipboard.writeText(t.getAttribute('data-prompt')).then(function(){b.textContent='Copiado';setTimeout(function(){b.textContent='Copiar prompt'},2000)})})});document.querySelectorAll('.artigo-copiar').forEach(function(b){b.addEventListener('click',function(){if(navigator.clipboard)navigator.clipboard.writeText(b.getAttribute('data-url')).then(function(){b.textContent='Link copiado';setTimeout(function(){b.textContent='Copiar link'},2000)})})})`

function Topo() {
  return (
    <header className="pp-topo">
      <a href="/" aria-label="MakerCusto, página inicial"><Logo largura={110} /></a>
      <nav aria-label="Atalhos"><a href="/dicas/">Dicas</a><a href="/dicas/sites-uteis/">Sites úteis</a><a className="btn-convite" href="/#/calculadora">Calculadora grátis</a></nav>
    </header>
  )
}

function Rodape() {
  return (
    <footer className="pp-rodape">
      <p><strong>MakerCusto</strong>: custo e preço de peças impressas em 3D, com filamento, energia, desgaste e falhas na conta.</p>
      <p><a href="/#/calculadora">Usar a calculadora grátis</a> · <a href="/dicas/">Todas as dicas</a> · <a href="/privacidade/">Privacidade</a></p>
    </footer>
  )
}

export function paginaDica(d: Dica, publicadas: Dica[], o: Opcoes): string {
  const ligadas = d.relacionadas ?? []
  const ordem = (x: Dica) => (ligadas.includes(x.id) ? ligadas.indexOf(x.id) : ligadas.length + (x.tipo === d.tipo ? 0 : 1))
  const outras = publicadas.filter((x) => x.id !== d.id).sort((a, b) => ordem(a) - ordem(b)).slice(0, 6)
  const url = `${o.site}/dicas/${d.id}/`
  const trilha = <nav className="pp-trilha" aria-label="Você está em"><a href="/">Início</a> › <a href="/dicas/">Dicas</a> › <span>{d.tipo}</span></nav>
  const mais = !!outras.length && (
    <section className="pp-mais">
      <h2>Mais dicas</h2>
      <ul>{outras.map((x) => <li key={x.id}><a href={`/dicas/${x.id}/`}>{x.titulo}</a> <small>{x.tipo}</small></li>)}</ul>
    </section>
  )
  // Dica com artigo: texto explicado + checklist resumido, com o índice ao lado (embaixo no celular). Sem artigo: o card de sempre.
  const corpo = renderToStaticMarkup(
    <>
      <Topo />
      {temArtigo(d) ? (
        <main className="pp-artigo-wrap">
          {trilha}
          <div className="pp-artigo">
            <ArtigoDica d={d} hrefCalc="/#/calculadora" url={url} />
            <aside className="pp-lado"><IndiceArtigo d={d} />{mais}</aside>
          </div>
        </main>
      ) : (
        <main className="wrap pp-main">
          {trilha}
          <CardDica d={d} pagina hrefCalc="/#/calculadora" />
          {mais}
        </main>
      )}
      <Rodape />
    </>,
  )
  const artigo = {
    '@type': 'Article', headline: d.titulo, description: descricaoDica(d), inLanguage: 'pt-BR',
    mainEntityOfPage: url, image: o.site + IMAGEM_OG,
    author: { '@type': 'Organization', name: 'MakerCusto', url: `${o.site}/` },
    publisher: { '@type': 'Organization', name: 'MakerCusto', logo: { '@type': 'ImageObject', url: `${o.site}/marca/icone-512.png` } },
  }
  const ld = temArtigo(d)
    ? { '@context': 'https://schema.org', '@graph': [artigo, {
      '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: `${o.site}/` },
        { '@type': 'ListItem', position: 2, name: 'Dicas', item: `${o.site}/dicas/` },
        { '@type': 'ListItem', position: 3, name: d.titulo, item: url },
      ] }] }
    : { '@context': 'https://schema.org', ...artigo }
  return casca(o, d.tituloBusca ? `${d.tituloBusca} | MakerCusto` : `${d.titulo} | Dicas de impressão 3D | MakerCusto`, descricaoDica(d), `/dicas/${d.id}/`, corpo, ld)
}

const textoBusca = (d: Dica) => [d.titulo, d.tipo, d.sintoma ?? '', d.quando, ...d.variacoes.flatMap((v) => v.ajustes.map((x) => x.campo))].join(' ')

export function paginaIndice(publicadas: Dica[], o: Opcoes, temSites = false): string {
  const tipos = TIPOS_DICA.filter((t) => publicadas.some((d) => d.tipo === t))
  const corpo = renderToStaticMarkup(
    <>
      <Topo />
      <main className="wrap pp-main pp-largo">
        <h1>Dicas de impressão 3D</h1>
        <p className="lead">Problemas comuns e ajustes do fatiador em formato de checklist, testados na prática. Escolha o seu problema e marque cada item enquanto configura.</p>
        <input type="search" className="pendsearch pp-busca" placeholder="Buscar: não gruda, fios, warping, plug, ímã..." aria-label="Buscar dica" />
        {tipos.map((t) => (
          <section className="pp-grupo" key={t}>
            <h2>{t}</h2>
            <div className="pp-cards">
              {publicadas.filter((d) => d.tipo === t).map((d) => (
                <a className="card pp-card" key={d.id} href={`/dicas/${d.id}/`} data-busca={textoBusca(d)}>
                  <strong>{d.titulo}</strong>
                  <span>{d.sintoma ?? d.quando}</span>
                </a>
              ))}
            </div>
          </section>
        ))}
        <p className="note pp-vazio" hidden>Nenhuma dica com essa palavra. Tente outra.</p>
        {temSites && <p className="note">Procurando programa para consertar STL, fazer litofania ou baixar o fatiador? Veja os <a href="/dicas/sites-uteis/">sites úteis</a>.</p>}
        <ConviteCalculadora texto="Imprime para vender? Descubra o custo real de cada peça e o preço certo para cobrar." href="/#/calculadora" />
      </main>
      <Rodape />
    </>,
  )
  return casca(o, 'Dicas de impressão 3D: problemas comuns e ajustes do fatiador | MakerCusto',
    'Checklists práticos para resolver peça que não gruda, warping, fios, emendas com pino, purga multicor e mais. Testados na prática.', '/dicas/', corpo)
}

export function paginaSites(links: Link[], o: Opcoes): string {
  const tipos = TIPOS_LINK.filter((t) => links.some((l) => l.tipo === t))
  const corpo = renderToStaticMarkup(
    <>
      <Topo />
      <main className="wrap pp-main pp-largo">
        <nav className="pp-trilha" aria-label="Você está em"><a href="/">Início</a> › <a href="/dicas/">Dicas</a> › <span>Sites úteis</span></nav>
        <h1>Sites úteis para quem imprime em 3D</h1>
        <p className="lead">Downloads oficiais dos fatiadores e sites gratuitos (ou com plano grátis) para consertar arquivo, achar modelo, fazer litofania e foto para vender.</p>
        <input type="search" className="pendsearch pp-busca" placeholder="Buscar: Orca, STL, litofania, fundo, IA..." aria-label="Buscar site" />
        {tipos.map((t) => (
          <section className="pp-grupo" key={t}>
            <h2>{t}</h2>
            <div className="dicas">
              {links.filter((l) => l.tipo === t).map((l) => <div key={l.id} data-busca={`${l.nome} ${l.tipo} ${l.oQueFaz}`}><CardLink l={l} /></div>)}
            </div>
          </section>
        ))}
        <p className="note pp-vazio" hidden>Nenhum site com essa palavra. Tente outra.</p>
        <ConviteCalculadora href="/#/calculadora" />
      </main>
      <Rodape />
    </>,
  )
  return casca(o, 'Sites úteis para impressão 3D: fatiadores, conserto de STL, litofania e mais | MakerCusto',
    'Links oficiais para baixar o OrcaSlicer e outros fatiadores, consertar STL, fazer litofania, criar modelos com IA e tirar o fundo da foto do anúncio.', '/dicas/sites-uteis/', corpo)
}

/** Política de privacidade (11/12/2026). Texto simples, só com o que o app faz hoje. Mudou o app, muda aqui. */
export function paginaPrivacidade(o: Opcoes, atualizada = '11/12/2026'): string {
  const corpo = renderToStaticMarkup(
    <>
      <Topo />
      <main className="wrap pp-main">
        <nav className="pp-trilha" aria-label="Você está em"><a href="/">Início</a> › <span>Privacidade</span></nav>
        <h1>Privacidade no MakerCusto</h1>
        <p className="lead">O que guardamos, para que serve e como pedir para apagar. Atualizada em {atualizada}.</p>
        <h2>Quem cuida dos dados</h2>
        <p>O MakerCusto é feito e mantido por Jefferson Fuckner, em Siqueira Campos (PR). Dúvidas e pedidos sobre seus dados: WhatsApp <a href="https://wa.me/5543998650196">(43) 99865-0196</a> ou o botão de ajuda dentro do app.</p>
        <h2>O que guardamos</h2>
        <ul>
          <li><strong>Calculadora sem conta:</strong> nada vai para o nosso servidor. Os valores ficam só no seu navegador.</li>
          <li><strong>Lista de espera da página inicial:</strong> só o seu e-mail e a data em que você entrou.</li>
          <li><strong>Conta (entrar com Google):</strong> o e-mail e o nome da sua conta Google. Não recebemos sua senha.</li>
          <li><strong>O que você cadastra no app:</strong> cálculos, produtos, filamentos, fornecedores, clientes, pedidos e lançamentos financeiros. É seu: só você (e quem você convidar para a sua equipe) vê.</li>
          <li><strong>Registro de uso:</strong> quais telas e ações foram usadas e quando, sem o conteúdo (nunca valores, clientes ou cálculos). Serve para saber o que melhorar.</li>
          <li><strong>Pedidos de ajuda:</strong> o texto que você escreve, a tela, a versão do app e o tipo de aparelho.</li>
        </ul>
        <h2>Para que usamos</h2>
        <ul>
          <li>Fazer o app funcionar e guardar o que você salvou.</li>
          <li>Avisar quem está na lista de espera quando os planos pagos abrirem. Nada de spam e nada de lista vendida.</li>
          <li>Responder pedidos de ajuda e melhorar o app.</li>
        </ul>
        <p>Não vendemos nem alugamos dados para ninguém e não mostramos anúncios.</p>
        <h2>Onde ficam</h2>
        <p>No Supabase (banco de dados, servidores em São Paulo) e na Cloudflare (hospedagem do site). As fontes do site vêm do Google Fonts. Esses serviços só processam os dados para o site funcionar.</p>
        <h2>Seus direitos (LGPD)</h2>
        <p>Você pode pedir a qualquer momento para ver, corrigir ou apagar seus dados, ou para sair da lista de espera. É só mandar mensagem no WhatsApp acima ou pelo botão de ajuda do app. Respondemos em até 15 dias.</p>
        <ConviteCalculadora href="/#/calculadora" />
      </main>
      <Rodape />
    </>,
  )
  return casca(o, 'Privacidade | MakerCusto', 'O que o MakerCusto guarda, para que usa e como pedir para apagar seus dados ou sair da lista de espera.', '/privacidade/', corpo)
}

/** `publicadaEm`: dia (AAAA-MM-DD) em que cada dica foi publicada. A data da página é a maior entre ela e a `atualizada` da dica.
 *  Página sem data conhecida sai sem lastmod: data errada faz o Google deixar de confiar nas outras. */
export function sitemap(publicadas: Dica[], site: string, publicadaEm: Record<string, string> = {}, temSites = false): string {
  const dia = (d: Dica) => [publicadaEm[d.id] ?? '', d.atualizada ?? ''].sort()[1]
  const urls: [string, string][] = [['/', ''], ['/dicas/', publicadas.map(dia).sort().at(-1) ?? ''], ...(temSites ? [['/dicas/sites-uteis/', ''] as [string, string]] : []),
    ...publicadas.map((d) => [`/dicas/${d.id}/`, dia(d)] as [string, string]), ['/privacidade/', '']]
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([u, em]) => `  <url><loc>${esc(site + u)}</loc>${em ? `<lastmod>${em}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`
}

// /ferramentas/ é recurso do plano Pro (Personalizador): fica fora da busca.
export const robots = (site: string) => `User-agent: *\nAllow: /\nDisallow: /ferramentas/\n\nSitemap: ${site}/sitemap.xml\n`
