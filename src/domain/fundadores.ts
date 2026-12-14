// Fundadores do Pro (decisão do dono, 30/11/2026): os primeiros 100 assinantes do Pro pagam o preço de fundador
// para sempre, enquanto mantiverem a assinatura, e ganham o selo. Lista de espera tem a vez quando abre vaga.
// A regra das vagas mora no banco (20261130130000_fundadores.sql); aqui só o que a tela mostra.

export interface VagaFundador {
  vagas: number; ocupadas: number; fundador: boolean; naLista: boolean; posicao: number; pode: boolean
  precoMensal: number; precoAnual: number
}
/** Padrões de quando o banco ainda não respondeu (o banco manda os valores de verdade). */
export const FUNDADOR_PADRAO = { vagas: 100, precoMensal: 1990, precoAnual: 19900 }
export const restantes = (v: VagaFundador) => Math.max(0, v.vagas - v.ocupadas)

/** Frase da situação da pessoa nos Fundadores. */
export function situacaoFundador(v: VagaFundador): string {
  if (v.fundador) return 'Você é Fundador do MakerCusto. Seu preço fica travado enquanto mantiver a assinatura do Pro.'
  if (v.pode && v.naLista) return 'Sua vaga de Fundador está liberada. Assine o Pro pelo preço de fundador.'
  if (v.naLista) return `Você está na lista de espera, na posição ${v.posicao}. Quando abrir vaga, ela é sua pela ordem.`
  const r = restantes(v)
  if (v.pode) return r === 1 ? 'Resta 1 vaga de Fundador.' : `Restam ${r} vagas de Fundador.`
  return 'As vagas de Fundador estão ocupadas. Entre na lista de espera: quando alguém cancelar, a vaga vai para o próximo da lista.'
}
