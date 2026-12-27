// Gera as páginas públicas das dicas publicadas, a de privacidade, o sitemap e o robots.txt dentro de dist/ (depois do vite build).
// Lê do banco só quais dicas estão publicadas (leitura aberta). Sem banco ou com erro, não gera páginas de dica e o build segue.
// Endereço do site: VITE_SITE_URL (padrão: o domínio oficial makercusto.com.br, decisão do dono em 11/12/2026). Verificação do Google: VITE_GOOGLE_VERIFICACAO (opcional).
import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { loadEnv } from 'vite'

const raiz = process.cwd()
const env = { ...loadEnv('production', raiz, ''), ...process.env }
const site = (env.VITE_SITE_URL || 'https://makercusto.com.br').replace(/\/+$/, '')
const dist = path.join(raiz, 'dist')
const mod = await import(pathToFileURL(path.join(raiz, '.ssr', 'paginas.js')).href)

// Mais recentes primeiro (publicada_em), para o bloco "Últimas dicas" da página inicial.
async function publicadas() {
  // Para testar sem banco: DICAS_PUBLICADAS=id1,id2 npm run build (a ordem da lista vale como mais recente primeiro)
  if (env.DICAS_PUBLICADAS) return env.DICAS_PUBLICADAS.split(',').map((x) => x.trim()).filter(Boolean).map((id) => ({ id }))
  const url = env.VITE_SUPABASE_URL, chave = env.VITE_SUPABASE_ANON_KEY
  if (!url || !chave) { console.warn('[páginas] Sem VITE_SUPABASE_URL/ANON_KEY: nenhuma página de dica gerada.'); return [] }
  try {
    const r = await fetch(`${url.replace(/\/+$/, '')}/rest/v1/dicas_publicadas?select=dica_id,publicada_em&order=publicada_em.desc`, { headers: { apikey: chave, Authorization: `Bearer ${chave}` } })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    return (await r.json()).map((x) => ({ id: String(x.dica_id), em: String(x.publicada_em).slice(0, 10) }))
  } catch (e) { console.warn(`[páginas] Não consegui ler as dicas publicadas (${e.message}). Nenhuma página de dica gerada.`); return [] }
}

const html = await fs.readFile(path.join(dist, 'index.html'), 'utf8')
const css = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+\.css)"/g)].map((m) => `/${m[1].replace(/^\.?\//, '')}`)
const pub = await publicadas()
const ordem = pub.map((x) => x.id)
const publicadaEm = Object.fromEntries(pub.filter((x) => x.em).map((x) => [x.id, x.em]))
const ids = new Set(ordem)
const lista = mod.DICAS.filter((d) => ids.has(d.id))
const sites = mod.LINKS.filter((l) => ids.has(l.id))
const o = { site, css, verificacaoGoogle: env.VITE_GOOGLE_VERIFICACAO || undefined }

// Página inicial (o app): título, descrição, endereço oficial (canonical) e, se houver, a verificação do Search Console.
// Também leva links para as últimas dicas em <noscript>, para robôs que não rodam o app (o app mostra o mesmo bloco).
const escH = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const TITULO = 'MakerCusto: calculadora de custo de impressão 3D grátis'
const DESCRICAO = 'Calcule o custo e o preço das suas peças impressas em 3D: filamento, energia, desgaste e falhas. Calculadora grátis, sem cadastro, e dicas de impressão.'
let inicio = html.replace('<title>MakerCusto</title>', `<title>${TITULO}</title>`)
const cabeca = [
  !/name="description"/.test(inicio) && `<meta name="description" content="${DESCRICAO}" />`,
  !/rel="canonical"/.test(inicio) && `<link rel="canonical" href="${site}/" />`,
  !/property="og:image"/.test(inicio) && [`<meta property="og:site_name" content="MakerCusto" />`, `<meta property="og:image" content="${site}${mod.IMAGEM_OG}" />`, `<meta property="og:image:width" content="1200" />`, `<meta property="og:image:height" content="630" />`, `<meta name="twitter:card" content="summary_large_image" />`].join('\n    '),
  !/application\/ld\+json/.test(inicio) && mod.jsonLd({
    '@context': 'https://schema.org', '@type': 'WebApplication', name: 'MakerCusto', url: `${site}/`, description: DESCRICAO, inLanguage: 'pt-BR',
    applicationCategory: 'BusinessApplication', operatingSystem: 'Web', image: `${site}${mod.IMAGEM_OG}`,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL' },
  }),
  !/property="og:url"/.test(inicio) && [`<meta property="og:type" content="website" />`, `<meta property="og:title" content="${TITULO}" />`, `<meta property="og:description" content="${DESCRICAO}" />`, `<meta property="og:url" content="${site}/" />`, `<meta property="og:locale" content="pt_BR" />`].join('\n    '),
  o.verificacaoGoogle && !inicio.includes('google-site-verification') && `<meta name="google-site-verification" content="${o.verificacaoGoogle.replace(/"/g, '')}" />`,
].filter(Boolean)
if (cabeca.length) inicio = inicio.replace(/<\/title>/, `</title>\n    ${cabeca.join('\n    ')}`)
const ultimas = ordem.map((id) => lista.find((d) => d.id === id)).filter(Boolean).slice(0, 6)
if (!inicio.includes('id="sem-js"')) inicio = inicio.replace('<div id="root"></div>', `<div id="root"></div>\n    <noscript id="sem-js"><p>Calculadora de custo de impressão 3D: ative o JavaScript para usar.</p><p><a href="/dicas/">Dicas de impressão 3D</a></p>${ultimas.length ? `<ul>${ultimas.map((d) => `<li><a href="/dicas/${d.id}/">${escH(d.titulo)}</a></li>`).join('')}</ul>` : ''}</noscript>`)
await fs.writeFile(path.join(dist, 'index.html'), inicio)

await fs.mkdir(path.join(dist, 'dicas'), { recursive: true })
await fs.writeFile(path.join(dist, 'dicas', 'index.html'), mod.paginaIndice(lista, o, sites.length > 0))
if (sites.length) {
  await fs.mkdir(path.join(dist, 'dicas', 'sites-uteis'), { recursive: true })
  await fs.writeFile(path.join(dist, 'dicas', 'sites-uteis', 'index.html'), mod.paginaSites(sites, o))
}
for (const d of lista) {
  await fs.mkdir(path.join(dist, 'dicas', d.id), { recursive: true })
  await fs.writeFile(path.join(dist, 'dicas', d.id, 'index.html'), mod.paginaDica(d, lista, o))
}
await fs.mkdir(path.join(dist, 'privacidade'), { recursive: true })
await fs.writeFile(path.join(dist, 'privacidade', 'index.html'), mod.paginaPrivacidade(o))
await fs.writeFile(path.join(dist, 'sitemap.xml'), mod.sitemap(lista, site, publicadaEm, sites.length > 0))
await fs.writeFile(path.join(dist, 'robots.txt'), mod.robots(site))
console.log(`[páginas] ${lista.length} página(s) de dica, ${sites.length} site(s) útil(eis), sitemap e robots.txt em dist/ (site: ${site}).`)
