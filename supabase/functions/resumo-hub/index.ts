// Entrega ao Aurora One Hub (painel do dono) as visitas por dia. Só lê public.visitas_dia, e só com a chave do hub.
// Publicar sem exigir login do Supabase (o hub não tem conta aqui): verify_jwt = false; quem protege é a chave.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { chaveConfere, desdeQuando, montarResumo } from '../_shared/resumoHub.ts'

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

Deno.serve(async (req) => {
  if (req.method !== 'GET') return Response.json({ erro: 'método não aceito' }, { status: 405 })
  if (!(await chaveConfere(req.headers.get('Authorization')))) return Response.json({ erro: 'chave inválida' }, { status: 401 })
  const { data, error } = await db.from('visitas_dia').select('dia, area, visitas').gte('dia', desdeQuando(new URL(req.url).searchParams.get('desde'))).order('dia')
  if (error) { console.error('visitas_dia', error.message); return Response.json({ erro: 'resumo fora do ar' }, { status: 503 }) }
  return Response.json(montarResumo(data), { headers: { 'Cache-Control': 'no-store' } })
})
