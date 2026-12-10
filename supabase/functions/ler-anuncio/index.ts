// Lê título, preço, foto e vendidos de um anúncio do Mercado Livre pelas tags públicas da página (og:title, og:image). Sem IA, sem custo.
// Só aceita endereços do Mercado Livre (não serve de proxy para outros sites). Usado pela tela Achados (cloud.ts > lerAnuncio).
// Testado em 06/12/2026: link curto de compartilhar (meli.la) traz tudo; link completo do produto cai na tela de login do ML,
// e aí o app usa o título que vem no próprio link (domain/achados.ts > tituloDoLink).
// 10/12/2026: o ML passou a bloquear a leitura vinda de servidores (tela de verificação); a função avisa com erro 'bloqueado'.
// Publicada no makercusto-novo com verify_jwt (só quem tem a chave do app chama).
const HOSTS = /(^|\.)(meli\.la|mercadolivre\.com|mercadolivre\.com\.br|mercadolibre\.com)$/i
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const meta = (html: string, p: string) => {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${p}["'][^>]*content=["']([^"']*)["']|<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${p}["']`, 'i')
  const m = html.match(re); return m ? (m[1] ?? m[2] ?? '').trim() : ''
}
const ent = (s: string) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  let url = ''
  try { url = String((await req.json()).url ?? '').trim() } catch { return json({ erro: 'Pedido inválido.' }, 400) }
  let u: URL
  try { u = new URL(url) } catch { return json({ erro: 'Link inválido.' }, 400) }
  if (u.protocol !== 'https:' || !HOSTS.test(u.hostname)) return json({ erro: 'Por enquanto só links do Mercado Livre.' }, 400)
  try {
    const r = await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', 'Accept-Language': 'pt-BR,pt;q=0.9' } })
    const final = new URL(r.url)
    if (!HOSTS.test(final.hostname)) return json({ erro: 'O link levou para fora do Mercado Livre.' }, 400)
    const html = (await r.text()).slice(0, 600_000)
    // Desde 10/12/2026 o ML manda servidores para a verificação de "tráfego suspeito". Não tentamos contornar: avisamos o app.
    if (/\/gz\/account-verification/i.test(final.pathname) || html.includes('suspicious-traffic')) return json({ erro: 'bloqueado', final: final.origin + final.pathname })
    let titulo = ent(meta(html, 'og:title'))
    let preco = ''
    const pm = titulo.match(/\s+-\s+R\$\s*([\d.]+,\d{2})\s*$/)
    if (pm) { preco = pm[1]; titulo = titulo.slice(0, pm.index).trim() }
    const foto = ent(meta(html, 'og:image'))
    const vm = html.match(/\+(\d[\d.]*)\s*(mil\s*)?vendidos/i)
    const vendidos = vm ? `+${vm[1]}${vm[2] ? ' mil' : ''}` : ''
    const mlb = (final.href.match(/MLBU?-?\d{6,}/i)?.[0] ?? '').toUpperCase().replace('-', '')
    if (!titulo) return json({ erro: 'Não consegui ler o anúncio.', status: r.status, final: final.origin + final.pathname }, 502)
    return json({ titulo: titulo.slice(0, 120), preco, vendidos, foto: foto.startsWith('https://') ? foto : '', codigo: mlb, final: final.origin + final.pathname })
  } catch { return json({ erro: 'O Mercado Livre não respondeu a tempo.' }, 504) }
})
