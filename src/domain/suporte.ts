// Suporte pelo WhatsApp com a versão do app (07/12/2026, pedido do dono).
/** Número do suporte só com dígitos, com país e DDD (ex.: 5543999999999). Vazio: o botão copia a versão em vez de abrir o WhatsApp. */
export const SUPORTE_WHATSAPP = '5543998650196'

export const versaoApp = () => ({ versao: String(import.meta.env.VITE_VERSAO ?? 'dev'), commit: String(import.meta.env.VITE_COMMIT ?? 'local') })

export function mensagemSuporte(o: { versao: string; commit: string; tela: string; aparelho: string; email?: string | null }) {
  return [
    'Olá! Preciso de ajuda no MakerCusto.',
    '',
    'O que aconteceu: ',
    '',
    `Versão: ${o.versao} (${o.commit})`,
    `Tela: ${o.tela || 'início'}`,
    `Aparelho: ${o.aparelho}`,
    ...(o.email ? [`Conta: ${o.email}`] : []),
  ].join('\n')
}

/** Aparelho em poucas palavras, a partir do navegador. */
export function aparelhoCurto(ua: string, instalado: boolean): string {
  const so = /iPhone|iPad/.test(ua) ? (/iPad/.test(ua) ? 'iPad' : 'iPhone') : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'outro'
  const nav = /CriOS|Chrome\//.test(ua) && !/Edg\//.test(ua) ? 'Chrome' : /Edg\//.test(ua) ? 'Edge' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'navegador'
  return `${so}, ${nav}${instalado ? ', app na tela de início' : ''}`
}
