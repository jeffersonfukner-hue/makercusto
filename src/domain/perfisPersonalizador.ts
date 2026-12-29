// Perfis do Personalizador (14/12/2026): medidas salvas na conta da oficina, com nome no padrão do dono
// (minúsculas, sem acento, hífen entre palavras). Ex.: aro-conico-boca80-1-alt26.
export interface PerfilPersonalizador { id: string; tipo: string; nome: string; dados: Record<string, unknown>; criadoEm: string }

export const limparNomePerfil = (t: string) =>
  t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)

const mm = (v: number) => String(Math.round(v * 10) / 10).replace('.', '-')

/** Nome sugerido de um aro: tipo (reto quando o topo tem o mesmo externo da base) + boca interna + altura total. */
export function nomeSugeridoAro(a: { boca: number; altura: number; extTopo: number; foraD?: number }): string {
  const tipo = a.extTopo >= 93.8 ? 'reto' : 'conico'
  return `aro-${tipo}-boca${mm(a.boca)}-alt${mm(a.altura)}${a.foraD && a.foraD !== 94.5 ? `-fora${mm(a.foraD)}` : ''}`
}

export function validarPerfil(tipo: string, nome: string, dados: unknown): string[] {
  const e: string[] = []
  if (!/^[a-z]{2,20}$/.test(tipo)) e.push('Tipo de perfil inválido.')
  if (!limparNomePerfil(nome)) e.push('Dê um nome ao perfil.')
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) e.push('Medidas do perfil inválidas.')
  else if (JSON.stringify(dados).length > 3000) e.push('Medidas do perfil grandes demais.')
  return e
}
