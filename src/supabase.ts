import { createClient } from '@supabase/supabase-js'
import { createCloud } from './cloud'
import { emDemo } from './armazem'

// Sem as variáveis o app funciona só com salvamento local, sem botão de entrar.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
// Na demonstração não há nuvem nem login: o app roda com o exemplo, só no navegador (ver armazem.ts).
export const supabase = url && key && !emDemo() ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null
export const cloud = supabase ? createCloud(supabase) : null

export const signInWithGoogle = () =>
  void supabase?.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } })
export const signOut = () => void supabase?.auth.signOut()

/** Nome e foto vindos do Google (só para mostrar no menu da conta). */
export interface Perfil { nome: string; foto: string | null }
type U = { email?: string; user_metadata?: Record<string, unknown> } | undefined
const perfil = (u: U): Perfil | null => {
  if (!u) return null
  const m = u.user_metadata ?? {}
  const nome = [m.full_name, m.name].find((x): x is string => typeof x === 'string' && x.trim() !== '') ?? ''
  const foto = [m.avatar_url, m.picture].find((x): x is string => typeof x === 'string' && x.startsWith('https://')) ?? null
  return { nome, foto }
}
export function onUser(cb: (email: string | null, p: Perfil | null) => void): () => void {
  if (!supabase) return () => {}
  void supabase.auth.getSession().then(({ data }) => cb(data.session?.user.email ?? null, perfil(data.session?.user)))
  const { data } = supabase.auth.onAuthStateChange((_e, s) => cb(s?.user.email ?? null, perfil(s?.user)))
  return () => data.subscription.unsubscribe()
}
