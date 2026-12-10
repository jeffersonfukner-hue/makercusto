// Volta do login do Mercado Livre (10/12/2026): confere o "state", troca o código pelos tokens e guarda em ml_conexao.
// O ML chama pelo navegador, então é publicada sem verify_jwt; a proteção é o state de 10 minutos criado por ml-conectar.
// Segredos: ML_CLIENT_ID e ML_CLIENT_SECRET. Endereço de retorno cadastrado no DevCenter: <SUPABASE_URL>/functions/v1/ml-retorno
import { createClient } from 'npm:@supabase/supabase-js@2'
const pagina = (titulo: string, texto: string, status = 200) => new Response(
  `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titulo}</title>` +
  `<body style="font-family:system-ui,sans-serif;max-width:420px;margin:40px auto;padding:0 16px;line-height:1.5"><h1 style="font-size:1.3rem">${titulo}</h1><p>${texto}</p></body></html>`,
  { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } })

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

Deno.serve(async (req) => {
  const q = new URL(req.url).searchParams
  const code = q.get('code') ?? '', estado = q.get('state') ?? ''
  if (!code || !estado) return pagina('Conexão não concluída', 'O Mercado Livre não devolveu a autorização. Volte ao MakerCusto e tente de novo.', 400)
  const url = Deno.env.get('SUPABASE_URL')!
  const db = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: c } = await db.from('ml_conexao').select('estado, estado_expira').eq('id', 1).maybeSingle()
  if (!c?.estado || c.estado !== estado || Date.parse(c.estado_expira) < Date.now()) return pagina('Conexão expirada', 'Este pedido de conexão venceu. Volte ao MakerCusto e toque em Conectar de novo.', 400)
  const r = await fetch('https://api.mercadolibre.com/oauth/token', { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'authorization_code', client_id: Deno.env.get('ML_CLIENT_ID')!, client_secret: Deno.env.get('ML_CLIENT_SECRET')!, code, redirect_uri: `${url}/functions/v1/ml-retorno` }) })
  const t = await r.json().catch(() => ({}))
  if (!r.ok || !t.access_token) return pagina('Conexão não concluída', `O Mercado Livre recusou a troca do código (${esc(String(t.error ?? r.status))}). Confira o endereço de retorno no DevCenter e tente de novo.`, 400)
  const me = await fetch('https://api.mercadolibre.com/users/me', { headers: { Authorization: `Bearer ${t.access_token}` } }).then((x) => x.json()).catch(() => ({}))
  await db.from('ml_conexao').upsert({ id: 1, access_token: t.access_token, refresh_token: t.refresh_token ?? null, expira_em: new Date(Date.now() + (Number(t.expires_in) || 21600) * 1000).toISOString(),
    estado: null, estado_expira: null, conta: String(me.nickname ?? ''), atualizado_em: new Date().toISOString() })
  return pagina('Mercado Livre conectado', `Conta ${esc(String(me.nickname ?? ''))} ligada ao MakerCusto. Pode fechar esta aba e voltar ao app: os Achados já buscam título, preço e foto pela API oficial.`)
})
