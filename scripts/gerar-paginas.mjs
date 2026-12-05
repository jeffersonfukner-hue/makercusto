// Gera as páginas públicas das dicas publicadas, o sitemap e o robots.txt dentro de dist/ (depois do vite build).
// Lê do banco só quais dicas estão publicadas (leitura aberta). Sem banco ou com erro, não gera páginas de dica e o build segue.
// Endereço do site: VITE_SITE_URL (padrão: o preview atual). Verificação do Google: VITE_GOOGLE_VERIFICACAO (opcional).
import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { loadEnv } from 'vite'

const raiz = process.cwd()
const env = { ...loadEnv('production', raiz, ''), ...process.env }
const site = (env.VITE_SITE_URL || 'https://makercusto-preview.pages.dev').replace(/\/+$/, '')
const dist = path.join(raiz, 'dist')
const mod = await import(pathToFileURL(path.join(raiz, '.ssr', 'paginas.js')).href)

async function publicadas() {
  // Para testar sem banco: DICAS_PUBLICADAS=id1,id2 npm run build
  if (env.DICAS_PUBLICADAS) return env.DICAS_PUBLICADAS.split(',').map((x) => x.trim()).filter(Boolean)
  const url = env.VITE_SUPABASE_URL, chave = env.VITE_SUPABASE_ANON_KEY
  if (!url || !chave) { console.warn('[páginas] Sem VITE_SUPABASE_URL/ANON_KEY: nenhuma página de dica gerada.'); return [] }
  try {
    const r = await fetch(`${url.replace(/\/+$/, '')}/rest/v1/dicas_publicadas?select=dica_id`, { headers: { apikey: chave, Authorization: `Bearer ${chave}` } })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    return (await r.json()).map((x) => String(x.dica_id))
  } catch (e) { console.warn(`[páginas] Não consegui ler as dicas publicadas (${e.message}). Nenhuma página de dica gerada.`); return [] }
}

const html = await fs.readFile(path.join(dist, 'index.html'), 'utf8')
const css = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+\.css)"/g)].map((m) => `/${m[1].replace(/^\.?\//, '')}`)
const ids = new Set(await publicadas())
const lista = mod.DICAS.filter((d) => ids.has(d.id))
const sites = mod.LINKS.filter((l) => ids.has(l.id))
const o = { site, css, verificacaoGoogle: env.VITE_GOOGLE_VERIFICACAO || undefined }

// Página inicial (o app): descrição para o Google e, se houver, a verificação do Search Console.
let inicio = html
if (!/name="description"/.test(inicio)) inicio = inicio.replace('</title>', '</title>\n    <meta name="description" content="Calcule o custo e o preço das suas peças impressas em 3D: filamento, energia, desgaste e falhas. Calculadora grátis, sem cadastro, e dicas de impressão." />')
if (o.verificacaoGoogle && !inicio.includes('google-site-verification')) inicio = inicio.replace('</title>', `</title>\n    <meta name="google-site-verification" content="${o.verificacaoGoogle.replace(/"/g, '')}" />`)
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
await fs.writeFile(path.join(dist, 'sitemap.xml'), mod.sitemap(lista, site, new Date().toISOString().slice(0, 10), sites.length > 0))
await fs.writeFile(path.join(dist, 'robots.txt'), mod.robots(site))
console.log(`[páginas] ${lista.length} página(s) de dica, ${sites.length} site(s) útil(eis), sitemap e robots.txt em dist/ (site: ${site}).`)
