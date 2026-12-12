// Notas rápidas (11/12/2026): cópia no aparelho + cópia na conta. Vale a mais nova.
export const MAX_NOTAS = 5000
export type CopiaNotas = { texto: string; em: string }

/** Lê a cópia do aparelho. Aceita o formato antigo (só o texto, de antes de ir para a conta). */
export function lerCopiaLocal(bruto: string | null): CopiaNotas {
  if (!bruto) return { texto: '', em: '' }
  try {
    const d = JSON.parse(bruto)
    if (d && typeof d === 'object' && typeof d.texto === 'string') return { texto: d.texto.slice(0, MAX_NOTAS), em: typeof d.em === 'string' ? d.em : '' }
  } catch { /* formato antigo */ }
  return { texto: bruto.slice(0, MAX_NOTAS), em: '' }
}

/** Qual cópia fica ao abrir: a da conta, a não ser que o aparelho tenha mudança mais nova (ou a conta ainda não tenha nada). */
export function escolherNotas(local: CopiaNotas, conta: { texto: string; atualizadoEm: string } | null): { texto: string; enviar: boolean } {
  if (!conta) return { texto: local.texto, enviar: local.texto !== '' }
  if (local.texto === conta.texto) return { texto: conta.texto, enviar: false }
  const tl = Date.parse(local.em), tc = Date.parse(conta.atualizadoEm)
  if (local.texto && Number.isFinite(tl) && (!Number.isFinite(tc) || tl > tc)) return { texto: local.texto, enviar: true }
  if (!conta.texto && local.texto) return { texto: local.texto, enviar: true }
  return { texto: conta.texto, enviar: false }
}
