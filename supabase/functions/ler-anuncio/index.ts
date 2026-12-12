// Lê título, preço, foto e vendidos de um anúncio do Mercado Livre. Sem IA, sem custo. Usado pela tela Achados (cloud.ts > ler).
// Só aceita endereços do Mercado Livre (não serve de proxy para outros sites). Publicada no makercusto-novo com verify_jwt.
// 10/12/2026: o ML passou a mandar servidores para a verificação de "tráfego suspeito" (não contornamos).
// Caminho principal agora: a API oficial (api.mercadolibre.com) com o token do app do dono (tabela ml_conexao, ver ml-conectar).
//   1. acha o código do anúncio (MLB...) no link; link curto (meli.la) é seguido só pelos redirecionamentos, sem abrir a página;
//   2. /items/{MLB} (anúncio) ou /products/{MLB} (página de catálogo /p/MLB...);
//   3. sem conexão ou sem código: tenta a página como antes e, se cair na verificação, responde { erro: 'bloqueado' }.
// 11/12/2026 (v6): /items/{MLB} de outro vendedor responde 403 mesmo com token. Tenta, nesta ordem: /items, /items?ids=,
//   /user-products/{MLBU} (links /up/), /products/{catálogo}. Se nada vier, devolve pelo menos o nome tirado do link (via 'link').
//   Cada recusa vai para o log com o status e a mensagem do ML, para decidir o próximo passo.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { codigos, tituloDoLink } from '../_shared/mlLink.ts'
const HOSTS = /(^|\.)(meli\.la|mercadolivre\.com|mercadolivre\.com\.br|mercadolibre\.com)$/i
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const UA = { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'Accept-Language': 'pt-BR,pt;q=0.9' }
const meta = (html: string, p: string) => {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${p}["'][^>]*content=["']([^"']*)["']|<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${p}["']`, 'i')
  const m = html.match(re); return m ? (m[1] ?? m[2] ?? '').trim() : ''
}
const ent = (s: string) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
const reais = (v: unknown) => (typeof v === 'number' && v > 0 ? v.toFixed(2).replace('.', ',') : '')
const vendidosTxt = (n: unknown) => (typeof n === 'number' && n > 0 ? (n >= 1000 ? `+${Math.floor(n / 1000)} mil` : `+${n}`) : '')

/** Segue só os redirecionamentos (sem abrir a página final) para achar o código num link curto. */
async function resolver(u: URL): Promise<string[]> {
  const vistos = [u.href]; let atual = u
  for (let i = 0; i < 5; i++) {
    { const c = codigos(atual.href); if (c.item || c.produto || c.up) break }
    const r = await fetch(atual, { redirect: 'manual', headers: UA, signal: AbortSignal.timeout(6000) }).catch(() => null)
    const loc = r?.headers.get('location'); await r?.body?.cancel()
    if (!loc) break
    const prox = new URL(loc, atual)
    if (!HOSTS.test(prox.hostname)) break
    vistos.push(prox.href); atual = prox
  }
  return vistos
}

async function token(): Promise<string | null> {
  const id = Deno.env.get('ML_CLIENT_ID'), segredo = Deno.env.get('ML_CLIENT_SECRET')
  if (!id || !segredo) return null
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: c } = await db.from('ml_conexao').select('access_token, refresh_token, expira_em').eq('id', 1).maybeSingle()
  if (!c?.refresh_token) return null
  if (c.access_token && Date.parse(c.expira_em) > Date.now() + 5 * 60_000) return c.access_token
  const r = await fetch('https://api.mercadolibre.com/oauth/token', { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'refresh_token', client_id: id, client_secret: segredo, refresh_token: c.refresh_token }) })
  const t = await r.json().catch(() => ({}))
  if (!r.ok || !t.access_token) return null
  await db.from('ml_conexao').update({ access_token: t.access_token, refresh_token: t.refresh_token ?? c.refresh_token, expira_em: new Date(Date.now() + (Number(t.expires_in) || 21600) * 1000).toISOString(), atualizado_em: new Date().toISOString() }).eq('id', 1)
  return t.access_token
}

type Lido = { titulo: string; preco: string; vendidos: string; foto: string; codigo: string; via: string }
async function pelaApi(tk: string, c: { item: string; produto: string; up: string }): Promise<Lido | { erro: 'api'; status: number }> {
  const get = (p: string) => fetch(`https://api.mercadolibre.com${p}`, { headers: { Authorization: `Bearer ${tk}` }, signal: AbortSignal.timeout(8000) })
    .then(async (r) => ({ ok: r.ok, status: r.status, d: await r.json().catch(() => ({})) as any }))
  const recusa = (onde: string, r: { status: number; d: any }) => console.log('recusa', onde, r.status, String(r.d?.message ?? r.d?.error ?? '').slice(0, 160))
  let produto = c.produto, ultimo = 0
  const doItem = (d: any, cod: string): Lido => ({ titulo: String(d.title).slice(0, 120), preco: reais(d.price), vendidos: vendidosTxt(d.sold_quantity), foto: String(d.pictures?.[0]?.secure_url ?? d.secure_thumbnail ?? d.thumbnail ?? '').replace(/^http:/, 'https:'), codigo: cod, via: 'api' })
  if (c.item) {
    const r = await get(`/items/${c.item}`)
    if (r.ok && r.d.title) return doItem(r.d, c.item)
    recusa('items', r); ultimo = r.status
    if (!produto && r.d?.catalog_product_id) produto = String(r.d.catalog_product_id)
    const m = await get(`/items?ids=${c.item}`)
    const b = Array.isArray(m.d) ? m.d[0] : null
    if (m.ok && b?.code === 200 && b.body?.title) return doItem(b.body, c.item)
    recusa('items-ids', { status: b?.code ?? m.status, d: b?.body ?? m.d }); ultimo = b?.code ?? m.status
  }
  if (c.up) {
    const r = await get(`/user-products/${c.up}`)
    if (r.ok && r.d.name) {
      if (!produto && r.d.catalog_product_id) produto = String(r.d.catalog_product_id)
      if (!produto) return { titulo: String(r.d.name).slice(0, 120), preco: '', vendidos: '', foto: String(r.d.pictures?.[0]?.secure_url ?? r.d.pictures?.[0]?.url ?? '').replace(/^http:/, 'https:'), codigo: c.up, via: 'api' }
    } else { recusa('user-products', r); ultimo = r.status }
  }
  if (produto) {
    const r = await get(`/products/${produto}`)
    if (r.ok && r.d.name) return { titulo: String(r.d.name).slice(0, 120), preco: reais(r.d.buy_box_winner?.price), vendidos: '', foto: String(r.d.pictures?.[0]?.url ?? '').replace(/^http:/, 'https:'), codigo: produto, via: 'api' }
    recusa('products', r); ultimo = r.status
  }
  return { erro: 'api', status: ultimo }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  let url = ''
  try { url = String((await req.json()).url ?? '').trim() } catch { return json({ erro: 'Pedido inválido.' }, 400) }
  let u: URL
  try { u = new URL(url) } catch { return json({ erro: 'Link inválido.' }, 400) }
  if (u.protocol !== 'https:' || !HOSTS.test(u.hostname)) return json({ erro: 'Por enquanto só links do Mercado Livre.' }, 400)
  try {
    const tk = await token()
    if (tk) {
      const links = await resolver(u)
      const nome = links.map(tituloDoLink).find(Boolean) ?? ''
      const c = links.map(codigos).find((x) => x.item || x.produto || x.up)
      const r = c ? await pelaApi(tk, c) : null
      if (r && 'titulo' in r) return json({ ...r, foto: r.foto.startsWith('https://') ? r.foto : '' })
      console.log('api falhou', c, r)
      if (nome) return json({ titulo: nome, preco: '', vendidos: '', foto: '', codigo: c?.item || c?.produto || c?.up || '', via: 'link' })
      return json(c ? { erro: 'api', status: r?.status ?? 0 } : { erro: 'sem-codigo' })
    }
    // Sem conexão com a API: tenta a página (o ML costuma bloquear servidores desde 10/12/2026).
    const r = await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(8000), headers: UA })
    const final = new URL(r.url)
    if (!HOSTS.test(final.hostname)) return json({ erro: 'O link levou para fora do Mercado Livre.' }, 400)
    const html = (await r.text()).slice(0, 600_000)
    if (/\/gz\/account-verification/i.test(final.pathname) || html.includes('suspicious-traffic')) return json({ erro: 'bloqueado' })
    let titulo = ent(meta(html, 'og:title'))
    let preco = ''
    const pm = titulo.match(/\s+-\s+R\$\s*([\d.]+,\d{2})\s*$/)
    if (pm) { preco = pm[1]; titulo = titulo.slice(0, pm.index).trim() }
    const foto = ent(meta(html, 'og:image'))
    const vm = html.match(/\+(\d[\d.]*)\s*(mil\s*)?vendidos/i)
    const vendidos = vm ? `+${vm[1]}${vm[2] ? ' mil' : ''}` : ''
    if (!titulo) return json({ erro: 'Não consegui ler o anúncio.', status: r.status }, 502)
    return json({ titulo: titulo.slice(0, 120), preco, vendidos, foto: foto.startsWith('https://') ? foto : '', codigo: codigos(final.href).item, via: 'pagina' })
  } catch { return json({ erro: 'O Mercado Livre não respondeu a tempo.' }, 504) }
})
