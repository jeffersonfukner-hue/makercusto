// Começa a conexão com a API do Mercado Livre (10/12/2026). Só o dono (o banco confere com sou_dono()).
// Devolve o endereço de autorização do ML com um "state" de 10 minutos; o ML volta em ml-retorno.
// Segredos: ML_CLIENT_ID (do app no DevCenter). Publicada com verify_jwt.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { enderecoVolta, montarEstado } from '../_shared/mlVolta.ts'
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const url = Deno.env.get('SUPABASE_URL')!, anon = Deno.env.get('SUPABASE_ANON_KEY')!, servico = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const clientId = Deno.env.get('ML_CLIENT_ID')
  if (!clientId || !Deno.env.get('ML_CLIENT_SECRET')) return json({ erro: 'Faltam os segredos ML_CLIENT_ID e ML_CLIENT_SECRET no Supabase.' }, 400)
  const usuario = createClient(url, anon, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } })
  const { data: dono, error } = await usuario.rpc('sou_dono')
  if (error || dono !== true) return json({ erro: 'Só o administrador.' }, 403)
  const corpo = await req.json().catch(() => ({}))
  const estado = montarEstado(crypto.randomUUID(), enderecoVolta(corpo?.volta)) // 11/12: o login volta para o app de onde a pessoa saiu
  const db = createClient(url, servico)
  const { error: e2 } = await db.from('ml_conexao').upsert({ id: 1, estado, estado_expira: new Date(Date.now() + 10 * 60_000).toISOString() })
  if (e2) return json({ erro: 'Não deu para começar a conexão.' }, 500)
  const retorno = `${url}/functions/v1/ml-retorno`
  const auth = `https://auth.mercadolivre.com.br/authorization?response_type=code&client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(retorno)}&state=${encodeURIComponent(estado)}`
  return json({ url: auth })
})
