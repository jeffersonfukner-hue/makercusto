// Notas rápidas (11/12/2026): até 20 notas, cópia no aparelho + cópia na conta. Em cada nota vale a cópia mais nova.
export const MAX_NOTAS = 5000 // caracteres por nota
export const MAX_HISTORICO = 20
export type Nota = { id: string; texto: string; criadaEm: string; em: string }

const valida = (x: any): x is Nota => x && typeof x.id === 'string' && typeof x.texto === 'string' && typeof x.criadaEm === 'string' && typeof x.em === 'string'

/** Mais nova primeiro (pela última mudança). */
export const ordenar = (l: Nota[]) => [...l].sort((a, b) => b.em.localeCompare(a.em) || b.criadaEm.localeCompare(a.criadaEm))

/** Lê a cópia do aparelho. Aceita os formatos antigos (só o texto, ou { texto, em }) como uma nota só. */
export function lerCopiaLocal(bruto: string | null, novoId: () => string): Nota[] {
  if (!bruto) return []
  try {
    const d = JSON.parse(bruto)
    if (Array.isArray(d)) return ordenar(d.filter(valida).map((n) => ({ ...n, texto: n.texto.slice(0, MAX_NOTAS) }))).slice(0, MAX_HISTORICO)
    if (d && typeof d === 'object' && typeof d.texto === 'string') return d.texto ? [{ id: novoId(), texto: d.texto.slice(0, MAX_NOTAS), criadaEm: d.em || '', em: d.em || '' }] : []
  } catch { /* formato bem antigo: só o texto */ }
  return [{ id: novoId(), texto: bruto.slice(0, MAX_NOTAS), criadaEm: '', em: '' }]
}

/** Junta aparelho e conta por id: fica a cópia mais nova de cada nota. Diz quais o aparelho tem de mais novo para enviar. */
export function juntarNotas(local: Nota[], conta: Nota[]): { notas: Nota[]; enviar: Nota[] } {
  const porId = new Map(conta.map((n) => [n.id, n]))
  const enviar: Nota[] = []
  for (const n of local) {
    const c = porId.get(n.id)
    if (!c) { if (n.texto) { porId.set(n.id, n); enviar.push(n) } continue }
    if (n.em > c.em && n.texto !== c.texto) { porId.set(n.id, n); enviar.push(n) }
  }
  const notas = ordenar([...porId.values()]).slice(0, MAX_HISTORICO)
  return { notas, enviar: enviar.filter((n) => notas.some((x) => x.id === n.id)) }
}

/** Criar nota nova: com 20 guardadas, a mais antiga (menos mexida) sai. Nota atual vazia é reaproveitada. */
export function planoNovaNota(notas: Nota[], atualId: string | null): { reaproveita: boolean; apaga: Nota | null } {
  const atual = notas.find((n) => n.id === atualId)
  if (atual && !atual.texto.trim()) return { reaproveita: true, apaga: null }
  if (notas.length < MAX_HISTORICO) return { reaproveita: false, apaga: null }
  return { reaproveita: false, apaga: ordenar(notas)[notas.length - 1] }
}

/** Primeira linha da nota, para a lista do histórico. */
export const tituloNota = (t: string) => t.trim().split('\n')[0].slice(0, 60) || 'Nota vazia'
