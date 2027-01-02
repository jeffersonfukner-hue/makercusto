// Regras puras do resumo de visitas para o Aurora One Hub (painel do dono). Só números por dia e tipo de conta.
// Sem dependência de Deno, para rodar também nos testes (vitest).

/** Resumo (SHA-256) da chave que o hub manda. A chave em si fica só no Cloudflare do hub; daqui não dá para descobrir qual é.
 *  Trocar: gerar outra chave no hub, colar aqui o SHA-256 dela e publicar a função de novo. */
const RESUMO_DA_CHAVE = '3297125ba877bcbe13a3bb85b36d1542748bd27b08392273e6a238039cb1a77c'
/** 5 tipos de conta por dia: 190 dias cabem nas 1.000 linhas que o Supabase devolve por consulta. */
export const DIAS_NO_MAXIMO = 190

export async function chaveConfere(autorizacao: string | null, certo = RESUMO_DA_CHAVE): Promise<boolean> {
  const chave = autorizacao?.replace(/^Bearer /, '') ?? ''
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(chave))
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('') === certo
}

/** Dia pedido, sem passar do limite. */
export function desdeQuando(pedido: string | null, agora = Date.now()): string {
  const limite = new Date(agora - DIAS_NO_MAXIMO * 864e5).toISOString().slice(0, 10)
  return pedido && /^\d{4}-\d{2}-\d{2}$/.test(pedido) && pedido > limite ? pedido : limite
}

/** Formato 1 do hub. O Maker Custo não conta página nem origem: a página vai sempre "/" e a origem leva o tipo de conta. */
export const montarResumo = (linhas: { dia: string; area: string; visitas: number }[]) => ({
  formato: 1,
  paginas: [] as string[],
  visitas: linhas.map(({ dia, area, visitas }) => ({
    dia, pagina: '/', origem: `conta-${area}`, publico: area === 'dono' ? 0 : Number(visitas), minhas: area === 'dono' ? Number(visitas) : 0,
  })),
})
