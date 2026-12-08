// Feedback de salvamento (pedido do dono, 05/12/2026): toda gravação mostra as etapas até terminar e guarda um log
// que a pessoa copia e manda quando algo falha. O log não leva os valores digitados, só o que aconteceu e quando.
import { registrar } from './registro'
export type Passo = { texto: string; ms: number; fim?: number; erro?: string }
export interface Sessao { id: number; titulo: string; inicio: number; passos: Passo[]; status: 'andando' | 'ok' | 'erro'; erro?: { msg: string; stack?: string }; fim?: number }

let atual: Sessao | null = null
let profundidade = 0
let seq = 0
const ouvintes = new Set<(s: Sessao | null) => void>()
const historico: Sessao[] = []
const avisar = () => { const c = atual ? { ...atual, passos: atual.passos.map((p) => ({ ...p })) } : null; ouvintes.forEach((f) => f(c)) }
export const ouvirSalvamento = (f: (s: Sessao | null) => void) => { ouvintes.add(f); return () => { ouvintes.delete(f) } }
export const ultimosSalvamentos = () => [...historico]

/** Marca uma etapa (fecha a anterior). Fora de um salvamento, não faz nada. */
export function passo(texto: string) {
  if (!atual) return
  const ag = Date.now()
  const ult = atual.passos[atual.passos.length - 1]
  if (ult && ult.fim === undefined) ult.fim = ag
  atual.passos.push({ texto, ms: ag })
  avisar()
}

/** Roda uma gravação com etapas visíveis. Gravação dentro de outra entra na mesma sessão. O erro segue para quem chamou. */
export async function salvando<T>(titulo: string, fn: (p: typeof passo) => Promise<T>): Promise<T> {
  if (atual && atual.status === 'andando') { profundidade++; try { return await fn(passo) } finally { profundidade-- } }
  atual = { id: ++seq, titulo, inicio: Date.now(), passos: [], status: 'andando' }
  avisar()
  try {
    const r = await fn(passo)
    const s = atual!; const ag = Date.now()
    s.passos.forEach((p) => { if (p.fim === undefined) p.fim = ag })
    s.status = 'ok'; s.fim = ag
    return r
  } catch (e) {
    const s = atual!; const ag = Date.now(); const err = e as Error
    const ult = s.passos[s.passos.length - 1]
    if (ult && ult.fim === undefined) { ult.fim = ag; ult.erro = err?.message ?? String(e) }
    registrar('erro_salvar')
    s.status = 'erro'; s.fim = ag; s.erro = { msg: err?.message ?? String(e), stack: err?.stack?.split('\n').slice(0, 6).join('\n') }
    throw e
  } finally {
    historico.unshift(atual!); historico.splice(20)
    avisar()
    atual = atual && atual.status !== 'andando' ? { ...atual } : atual
    const fechado = atual; atual = null; if (fechado) ouvintes.forEach((f) => f({ ...fechado, passos: fechado.passos.map((p) => ({ ...p })) }))
  }
}

const hora = (ms: number) => new Date(ms).toLocaleTimeString('pt-BR', { hour12: false }) + '.' + String(ms % 1000).padStart(3, '0')
/** Texto do log para copiar e mandar ao suporte. */
export function textoLog(s: Sessao): string {
  const nav = typeof navigator !== 'undefined' ? navigator : null
  return [
    `MakerCusto: log de salvamento`,
    `O que: ${s.titulo}`,
    `Resultado: ${s.status === 'ok' ? 'salvo' : s.status === 'erro' ? 'FALHOU' : 'em andamento'}`,
    `Quando: ${new Date(s.inicio).toLocaleString('pt-BR')} (${s.fim ? s.fim - s.inicio : Date.now() - s.inicio} ms)`,
    `Tela: ${typeof location !== 'undefined' ? location.hash || '#/' : ''}`,
    `Internet: ${nav ? (nav.onLine ? 'conectado' : 'sem conexão') : '?'}`,
    `Versão: ${import.meta.env.VITE_VERSAO ?? (import.meta.env.MODE || '?')}`,
    '',
    'Etapas:',
    ...s.passos.map((p) => `  ${hora(p.ms)}  ${p.erro ? 'ERRO' : p.fim ? 'ok  ' : '... '}  ${p.texto}${p.fim ? ` (${p.fim - p.ms} ms)` : ''}${p.erro ? `: ${p.erro}` : ''}`),
    ...(s.erro ? ['', `Erro: ${s.erro.msg}`, ...(s.erro.stack ? [s.erro.stack] : [])] : []),
    '',
    `Navegador: ${nav?.userAgent ?? '?'}`,
  ].join('\n')
}
