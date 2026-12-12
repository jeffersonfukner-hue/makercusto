// Volta do login do Mercado Livre (10/12/2026): confere o "state", troca o código pelos tokens e guarda em ml_conexao.
// O ML chama pelo navegador, então é publicada sem verify_jwt; a proteção é o state de 10 minutos criado por ml-conectar.
// 11/12/2026: em vez de mostrar uma página (o Supabase entrega HTML como texto puro), volta para o app,
// em Área do dono > Configurações, com o resultado no endereço. O endereço de volta vem do state, já validado.
// Segredos: ML_CLIENT_ID e ML_CLIENT_SECRET. Endereço de retorno cadastrado no DevCenter: <SUPABASE_URL>/functions/v1/ml-retorno
import { createClient } from 'npm:@supabase/supabase-js@2'
import { APP_PADRAO, destinoRetorno, voltaDoEstado } from '../_shared/mlVolta.ts'

const ir = (destino: string) => new Response(null, { status: 302, headers: { Location: destino, 'Cache-Control': 'no-store' } })

Deno.serve(async (req) => {
  const q = new URL(req.url).searchParams
  const code = q.get('code') ?? '', estado = q.get('state') ?? ''
  if (!code || !estado) return ir(destinoRetorno(APP_PADRAO, { ok: false, motivo: 'sem-autorizacao' }))
  const url = Deno.env.get('SUPABASE_URL')!
  const db = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: c } = await db.from('ml_conexao').select('estado, estado_expira').eq('id', 1).maybeSingle()
  if (!c?.estado || c.estado !== estado || Date.parse(c.estado_expira) < Date.now()) return ir(destinoRetorno(APP_PADRAO, { ok: false, motivo: 'expirou' }))
  const volta = voltaDoEstado(c.estado)
  const r = await fetch('https://api.mercadolibre.com/oauth/token', { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'authorization_code', client_id: Deno.env.get('ML_CLIENT_ID')!, client_secret: Deno.env.get('ML_CLIENT_SECRET')!, code, redirect_uri: `${url}/functions/v1/ml-retorno` }) })
  const t = await r.json().catch(() => ({}))
  if (!r.ok || !t.access_token) { console.error('ml-retorno: troca recusada', t.error ?? r.status); return ir(destinoRetorno(volta, { ok: false, motivo: 'recusado' })) }
  const me = await fetch('https://api.mercadolibre.com/users/me', { headers: { Authorization: `Bearer ${t.access_token}` } }).then((x) => x.json()).catch(() => ({}))
  const conta = String(me.nickname ?? '')
  const { error } = await db.from('ml_conexao').upsert({ id: 1, access_token: t.access_token, refresh_token: t.refresh_token ?? null, expira_em: new Date(Date.now() + (Number(t.expires_in) || 21600) * 1000).toISOString(),
    estado: null, estado_expira: null, conta, atualizado_em: new Date().toISOString() })
  if (error) { console.error('ml-retorno: não gravou', error.message); return ir(destinoRetorno(volta, { ok: false, motivo: 'nao-gravou' })) }
  return ir(destinoRetorno(volta, { ok: true, conta }))
})
