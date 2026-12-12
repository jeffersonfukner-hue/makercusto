// Para onde o login do Mercado Livre volta (11/12/2026): só endereços do próprio app, nunca um site qualquer.
export const APP_PADRAO = 'https://makercusto.com.br'

/** Aceita o domínio, o preview do Cloudflare Pages (e os previews de branch) e o localhost. Qualquer outro vira o domínio. */
export function enderecoVolta(origem: unknown): string {
  if (typeof origem !== 'string') return APP_PADRAO
  let u: URL
  try { u = new URL(origem) } catch { return APP_PADRAO }
  const h = u.hostname
  const ok = (u.protocol === 'https:' && (h === 'makercusto.com.br' || h === 'www.makercusto.com.br' || h === 'makercusto-preview.pages.dev' || h.endsWith('.makercusto-preview.pages.dev')))
    || (u.protocol === 'http:' && (h === 'localhost' || h === '127.0.0.1'))
  return ok ? u.origin : APP_PADRAO
}

/** O state guarda o código de 10 minutos e o endereço de volta: "uuid~endereço". */
export const montarEstado = (uuid: string, volta: string) => `${uuid}~${encodeURIComponent(volta)}`
export function voltaDoEstado(estado: string | null | undefined): string {
  const i = (estado ?? '').indexOf('~')
  if (i < 0) return APP_PADRAO
  try { return enderecoVolta(decodeURIComponent(estado!.slice(i + 1))) } catch { return APP_PADRAO }
}

/** Abre a Área do dono, aba Configurações, com o resultado no endereço (o app lê e limpa). */
export function destinoRetorno(volta: string, r: { ok: true; conta: string } | { ok: false; motivo: string }): string {
  const q = new URLSearchParams(r.ok ? { ml: 'conectado', conta: r.conta } : { ml: 'erro', motivo: r.motivo })
  return `${enderecoVolta(volta)}/?${q.toString()}#/qa`
}
