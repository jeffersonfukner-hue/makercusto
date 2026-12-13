// Limites por dia (13/12/2026): Personalizador, importar G-code e ler anúncio, no Grátis e no Comunidade.
// Quem usa chama consumirUso antes da ação; o App liga aqui a conta (o banco conta e decide: usar_recurso).
// Sem conta, na demonstração ou sem nuvem: não limita (a calculadora sem conta continua livre).
import { textoLimite, textoUsado, type Plano, type RecursoDiario } from './domain/planos'

type Usar = (r: RecursoDiario, qtd: number) => Promise<{ permitido: boolean; usados: number; limite: number | null; plano: Plano }>
let usar: Usar | null = null
export const ligarUsoDiario = (f: Usar | null) => { usar = f }

/** ok: pode seguir; texto: o que mostrar ("2 de 3 hoje" ou o aviso do limite). Falha de rede não trava a pessoa. */
export async function consumirUso(r: RecursoDiario, qtd = 1): Promise<{ ok: boolean; texto: string }> {
  if (!usar || qtd < 1) return { ok: true, texto: '' }
  try {
    const u = await usar(r, qtd)
    if (!u.permitido) return { ok: false, texto: u.limite !== null ? textoLimite(r, u.limite, u.plano) : 'Limite de hoje atingido.' }
    return { ok: true, texto: u.limite !== null ? textoUsado(r, u.usados, u.limite) : '' }
  } catch { return { ok: true, texto: '' } }
}
// O Personalizador roda numa página própria (mesmo endereço, dentro de uma moldura) e pergunta por aqui.
if (typeof window !== 'undefined') (window as unknown as { __makercustoUso?: typeof consumirUso }).__makercustoUso = consumirUso
