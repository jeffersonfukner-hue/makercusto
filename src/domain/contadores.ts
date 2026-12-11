// Contadores (11/12/2026, aprovado pelo dono). Regras puras: quando contar e quando mostrar.
// Acesso: 1 por navegador por dia, contando à parte sem conta e com conta. Cálculo: 1 por combinação de valores.

/** O público só vê o número depois que ele impressiona. Abaixo disso, só o dono vê (no Resumo). */
export const MIN_VISITAS_PUBLICO = 1000
export const MIN_CALCULOS_PUBLICO = 100
/** No máximo tantos cálculos contados por aba aberta (evita número inflado por quem fica mexendo). */
export const MAX_CALCULOS_SESSAO = 30
/** Tempo com o resultado parado para valer como cálculo (digitar "100" não vira três). */
export const ESPERA_CALCULO_MS = 4000

export type AreaAcesso = 'visitante' | 'gratis' | 'comunidade' | 'pro' | 'dono'
export const ROTULO_AREA: Record<AreaAcesso, string> = {
  visitante: 'Sem conta (visitante)', gratis: 'Grátis', comunidade: 'Comunidade (compartilhado)', pro: 'Pro', dono: 'Você (dono)',
}
export const ORDEM_AREAS: AreaAcesso[] = ['visitante', 'gratis', 'comunidade', 'pro', 'dono']
export type Periodos = { hoje: number; d7: number; d30: number; total: number }
export type Acessos = { areas: ({ area: AreaAcesso } & Periodos)[]; calculos: Periodos }

/** Dia no fuso do Brasil (AAAA-MM-DD), igual ao banco. */
export const diaBrasil = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(d)

/** Conta o acesso de hoje? `salvo` é o que o navegador guardou ("AAAA-MM-DD"). */
export const contarVisita = (salvo: string | null, hoje: string) => salvo !== hoje

export const mostrarPublico = (n: number | null | undefined, min: number) => typeof n === 'number' && n >= min

/** Linha por tipo de conta, na ordem fixa, com zero onde não houve acesso; e a soma sem o dono. */
export function tabelaAcessos(a: Acessos): { linhas: ({ area: AreaAcesso } & Periodos)[]; semDono: Periodos } {
  const zero = (): Periodos => ({ hoje: 0, d7: 0, d30: 0, total: 0 })
  const linhas = ORDEM_AREAS.map((area) => ({ area, ...zero(), ...Object.fromEntries(Object.entries(a.areas.find((x) => x.area === area) ?? {}).filter(([k]) => k !== 'area').map(([k, v]) => [k, Number(v) || 0])) }))
  const semDono = linhas.filter((l) => l.area !== 'dono').reduce((t, l) => ({ hoje: t.hoje + l.hoje, d7: t.d7 + l.d7, d30: t.d30 + l.d30, total: t.total + l.total }), zero())
  return { linhas, semDono }
}
