// Conferência de extrato no MakerCusto: junta o motor (matching e alertas) com o que vem do banco de dados.
// Funções puras. O banco grava o resultado de uma vez (aplicar_analise_extrato) e confere a soma de novo.
import { detectAlerts, isRelevantAlert, type AlertFlag } from './alerts'
import { dayDiff, matchStatement, type MatchMovement } from './matching'
import { buildDedupKeys, transactionLabel, type OfxStatement } from './ofxParser'

export type StatusLinha = 'pendente' | 'conferida' | 'ignorada'
export type AlertaStatus = 'nenhum' | 'aberto' | 'reconhecido' | 'contestado'
export type Origem = 'lancamento' | 'recebimento'
export interface Ref { origem: Origem; origem_id: string }

export interface LinhaExtrato {
  id: string; importacaoId: string; contaId: string; data: string; valorCents: number; descricao: string
  status: StatusLinha; vinculoTipo: 'auto' | 'manual' | null; confianca: 'alta' | 'media' | null; sugestoes: Ref[]; nota: string
  alertas: string[]; alertaStatus: AlertaStatus; alertaNota: string
}
/** Movimento do sistema numa conta (função movimentos_da_conta): valor > 0 entrou, < 0 saiu. */
export interface MovimentoSistema { origem: Origem; origemId: string; grupo: string | null; rotulo: string; data: string; valorCents: number }
export interface Vinculo { linhaId: string; origem: Origem; origemId: string }
export interface Importacao { id: string; contaId: string; arquivo: string; inicio: string; fim: string; saldoCents: number | null; saldoEm: string; total: number; novas: number; criadoEm: string }

export const chaveMov = (m: { origem: string; origemId: string }) => `${m.origem}:${m.origemId}`

/** Linhas prontas para gravar, a partir do extrato lido do arquivo. A chave evita repetir linha ao importar de novo. */
export function linhasDoExtrato(st: OfxStatement) {
  const chaves = buildDedupKeys(st.transactions)
  return st.transactions.map((t, i) => ({ data: t.date, valorCents: t.amountCents, descricao: transactionLabel(t).slice(0, 300), fitid: t.fitId, tipoBanco: t.type, chave: chaves[i].slice(0, 400) }))
}

/** Período do extrato: o informado no arquivo ou, sem ele, a primeira e a última data das linhas. */
export function periodoDoExtrato(st: OfxStatement): { inicio: string; fim: string } {
  const datas = st.transactions.map((t) => t.date).sort()
  return { inicio: st.startDate ?? datas[0] ?? '', fim: st.endDate ?? datas.at(-1) ?? '' }
}

export interface ItemAnalise { linha_id: string; refs?: Ref[]; confianca?: 'alta' | 'media'; sugestoes?: Ref[]; alertas?: AlertFlag[] }

/**
 * Análise das linhas pendentes: casa com os movimentos ainda livres (mesmo sinal, até 5 dias, fatura do cartão em grupo)
 * e calcula os alertas das saídas que ficaram sem lançamento. Confiança alta é gravada como conferida; média vira sugestão.
 */
export function analisarExtrato(linhas: LinhaExtrato[], movimentos: MovimentoSistema[], vinculos: Vinculo[]): ItemAnalise[] {
  const usados = new Set(vinculos.map(chaveMov))
  const pendentes = linhas.filter((l) => l.status === 'pendente')
  const livres: MatchMovement[] = movimentos.filter((m) => !usados.has(chaveMov(m)))
    .map((m) => ({ key: chaveMov(m), source: m.origem, sourceId: m.origemId, groupKey: m.grupo, date: m.data, amountCents: m.valorCents, label: m.rotulo }))
  const r = matchStatement(pendentes.map((l) => ({ id: l.id, date: l.data, amountCents: l.valorCents, description: l.descricao })), livres)
  const refDe = (k: string): Ref => { const i = k.indexOf(':'); return { origem: k.slice(0, i) as Origem, origem_id: k.slice(i + 1) } }
  const out = new Map<string, ItemAnalise>()
  for (const l of pendentes) out.set(l.id, { linha_id: l.id })
  for (const m of r.matches) {
    const it = out.get(m.lineId)!
    if (m.confidence === 'alta') { it.refs = m.movementKeys.map(refDe); it.confianca = 'alta' } else it.sugestoes = m.movementKeys.map(refDe)
  }
  const semVinculo = pendentes.filter((l) => !out.get(l.id)!.refs && !out.get(l.id)!.sugestoes)
  const alertas = detectAlerts(
    semVinculo.map((l) => ({ id: l.id, date: l.data, amountCents: l.valorCents, description: l.descricao })),
    pendentes.map((l) => ({ id: l.id, date: l.data, amountCents: l.valorCents, description: l.descricao })),
    linhas.map((l) => ({ id: l.id, date: l.data, amountCents: l.valorCents, description: l.descricao, matched: l.status === 'conferida' })),
  )
  for (const [id, flags] of alertas) out.get(id)!.alertas = flags
  return [...out.values()]
}

/** Movimentos livres que podem conferir uma linha (mesmo sinal, até 15 dias). Os mais parecidos no valor e na data primeiro. */
export function candidatos(linha: LinhaExtrato, movimentos: MovimentoSistema[], vinculos: Vinculo[], dias = 15): MovimentoSistema[] {
  const usados = new Set(vinculos.map(chaveMov))
  return movimentos
    .filter((m) => !usados.has(chaveMov(m)) && Math.sign(m.valorCents) === Math.sign(linha.valorCents) && Math.abs(dayDiff(m.data, linha.data)) <= dias)
    .sort((a, b) => Math.abs(a.valorCents - linha.valorCents) - Math.abs(b.valorCents - linha.valorCents) || Math.abs(dayDiff(a.data, linha.data)) - Math.abs(dayDiff(b.data, linha.data)))
}

/** Linha com alerta que merece atenção: aberto e de gravidade alta ou média. */
export const temAlerta = (l: LinhaExtrato) => l.alertaStatus === 'aberto' && isRelevantAlert(l.alertas)

/** Números do topo da tela. */
export function resumoExtrato(linhas: LinhaExtrato[]) {
  const n = (s: StatusLinha) => linhas.filter((l) => l.status === s).length
  const pend = linhas.filter((l) => l.status === 'pendente')
  return {
    pendentes: n('pendente'), conferidas: n('conferida'), justificadas: n('ignorada'), alertas: linhas.filter(temAlerta).length,
    pendenteEntraCents: pend.filter((l) => l.valorCents > 0).reduce((t, l) => t + l.valorCents, 0),
    pendenteSaiCents: pend.filter((l) => l.valorCents < 0).reduce((t, l) => t - l.valorCents, 0),
  }
}

/**
 * Resumo da descrição do banco para a lista (07/12/2026): "Transferência enviada pelo Pix - 60.453.369 FULANA - 60.453.369/0001-81 - BANCO Agência..."
 * vira "Transferência enviada pelo Pix · FULANA". O texto todo continua guardado e aparece ao tocar nos 3 pontinhos.
 */
export function resumoDescricao(d: string): string {
  const partes = d.split(/\s+-\s+/).map((x) => x.trim()).filter(Boolean)
  if (partes.length < 2) return d
  const nome = partes.slice(1).map((x) => x.replace(/^[\d./*-]+\s*/, '').trim()).find((x) => /[A-Za-zÀ-ú]{2}/.test(x) && !/^(ag[eê]ncia|conta)\b/i.test(x))
  return nome ? `${partes[0]} · ${nome.replace(/\s+Ag[eê]ncia:.*$/i, '')}` : partes[0]
}
