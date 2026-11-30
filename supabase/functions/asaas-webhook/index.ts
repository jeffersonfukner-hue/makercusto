// Recebe os avisos de pagamento do Asaas e atualiza o plano da pessoa.
// AINDA NÃO PUBLICADA: depende da conta no Asaas (decisão do dono). Para ligar, ver docs/PLANO_COBRANCA.md, seção 7.
// Segredo necessário: ASAAS_WEBHOOK_TOKEN (o mesmo token cadastrado no aviso, no painel do Asaas).
// Publicar sem exigir login do Supabase (o Asaas não manda JWT): verify_jwt = false; quem protege é o token.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { interpretar, tokenConfere } from '../_shared/asaas.ts'

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('método não aceito', { status: 405 })
  if (!tokenConfere(req.headers.get('asaas-access-token'), Deno.env.get('ASAAS_WEBHOOK_TOKEN'))) return new Response('não autorizado', { status: 401 })
  let corpo: unknown
  try { corpo = await req.json() } catch { return new Response('corpo inválido', { status: 400 }) }
  const e = interpretar(corpo)
  if (!e) return Response.json({ ok: true, ignorado: true }) // aviso que não muda plano: responder 200 para o Asaas não repetir
  const { data, error } = await db.rpc('aplicar_evento_cobranca', {
    p_evento: e.evento, p_acao: e.acao, p_user: e.userId, p_plano: e.plano, p_valido_ate: e.validoAte, p_forma: e.forma, p_externo: e.externo,
  })
  if (error) { console.error('aplicar_evento_cobranca', error.message); return new Response('erro ao aplicar', { status: 500 }) } // 500: o Asaas tenta de novo
  return Response.json({ ok: true, resultado: data })
})
