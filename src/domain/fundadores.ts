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

/** Contador público (14/12/2026): vagas e quantos e-mails diferentes já reservaram (página inicial + lista com conta). */
export interface ContadorFundadores { vagas: number; interessados: number }
/** Dias que cada vaga reservada tem para assinar quando a venda abrir (confirmado pelo dono em 14/12/2026). */
export const FUNDADOR_PRAZO_DIAS = 7

export function textoContador(c: ContadorFundadores): { principal: string; detalhe: string } {
  const reservadas = Math.min(c.interessados, c.vagas)
  const espera = Math.max(0, c.interessados - c.vagas)
  const restam = c.vagas - reservadas
  return {
    principal: `${reservadas}/${c.vagas} vagas reservadas`,
    detalhe: espera > 0
      ? `${espera === 1 ? '1 pessoa' : `${espera} pessoas`} na lista de espera`
      : restam === 1 ? 'Resta 1 vaga' : `Restam ${restam} vagas`,
  }
}

/** Mensagem depois de deixar o e-mail. posicao nula: o e-mail já estava na lista (não diz mais nada, por privacidade). */
export function textoReserva(posicao: number | null, vagas: number, prazo = FUNDADOR_PRAZO_DIAS): string {
  if (posicao == null) return 'Pronto. Seu e-mail está na lista. Avisamos por e-mail quando a venda abrir.'
  if (posicao <= vagas) return `Pronto. Você reservou a vaga nº ${posicao} de ${vagas}. Quando a venda abrir, avisamos por e-mail e você terá ${prazo} dias para assinar pelo preço de Fundador.`
  return `Pronto. As ${vagas} vagas já estão reservadas e você é o nº ${posicao - vagas} da lista de espera. Se alguém não assinar no prazo, a vaga passa para o próximo da fila.`
}
