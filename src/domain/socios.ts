// Sócios da empresa (Financeiro, plano Pro). Decisão do dono em 01/12/2026: 1 a 10 sócios, cada um com a sua participação.
// O que cada um pôs, o que a empresa deve devolver e o que cada um retirou sai dos lançamentos (domain/financeiro.ts):
// - crédito do sócio = despesa paga por ele + aporte dele; "devolver" = a empresa deve; senão é investimento (capital);
// - devolução abate o que a empresa deve, do mais antigo (ou que vence antes) para o mais novo;
// - retirada: pró-labore (trabalho) e divisão de lucro. A divisão sugerida usa a participação de cada um.
// Dinheiro em centavos; participação em % inteiro.
import { checar, mensagens, type Falta } from './faltas'
import { titleCase } from './texto'
import type { Lancamento } from './financeiro'
import type { Registro } from './consumo'
import type { Filament } from './filament'
import type { Supply } from './supply'
import { foldText } from './texto'

export interface Socio { id: string; nome: string; participacao: number; ativo: boolean }
export type SocioDraft = Omit<Socio, 'id'>
export const MAX_SOCIOS = 10

export function faltasSocio(d: SocioDraft): Falta[] {
  const l: Falta[] = []; const e = checar(l)
  e('nome', !d.nome.trim() || d.nome.trim().length > 40, 'Informe o nome do sócio (até 40 letras).')
  e('participacao', !(Number.isInteger(d.participacao) && d.participacao >= 0 && d.participacao <= 100), 'Participação entre 0 e 100%.')
  return l
}
export const validarSocio = (d: SocioDraft) => mensagens(faltasSocio(d))
export const normalizarSocio = (d: SocioDraft): SocioDraft => ({ ...d, nome: titleCase(d.nome.trim()) })
export const ordenarSocios = (l: Socio[]) => [...l].sort((a, b) => b.participacao - a.participacao || a.nome.localeCompare(b.nome, 'pt-BR'))
export function addSocio(l: Socio[], d: SocioDraft, id: string): Socio[] {
  const e = validarSocio(d)
  if (e.length) throw new Error(e[0])
  if (l.length >= MAX_SOCIOS) throw new Error(`Limite de ${MAX_SOCIOS} sócios.`)
  if (l.some((s) => s.nome.toLowerCase() === normalizarSocio(d).nome.toLowerCase())) throw new Error('Já existe um sócio com esse nome.')
  return ordenarSocios([...l, { id, ...normalizarSocio(d) }])
}
const ehSocio = (x: any): x is Socio => !!x && typeof x.id === 'string' && typeof x.nome === 'string' && typeof x.participacao === 'number' &&
  typeof x.ativo === 'boolean' && validarSocio(x).length === 0
export function parseSocios(raw: string | null): Socio[] {
  try { const d = JSON.parse(raw ?? '[]'); return Array.isArray(d) ? ordenarSocios(d.filter(ehSocio)).slice(0, MAX_SOCIOS) : [] } catch { return [] }
}
/** Soma das participações dos sócios ativos (o certo é 100). */
export const somaParticipacao = (l: Socio[]) => l.filter((s) => s.ativo).reduce((t, s) => t + s.participacao, 0)

export interface Pendente { lanc: Lancamento; saldo: number; atrasado: boolean }
export interface ResumoSocio {
  socio: Socio
  investido: number // fica na empresa (capital)
  aDevolver: number; pendentes: Pendente[] // a empresa deve; do que vence antes para o que vence depois
  devolvido: number
  proLabore: number; lucro: number; outras: number // retiradas
}
const credito = (l: Lancamento) => (l.tipo === 'despesa' || l.tipo === 'aporte') && !!l.socioId
const prazo = (l: Lancamento) => l.vence || l.data

/** Resumo de cada sócio a partir de todos os lançamentos (de todos os meses). */
export function resumoSocios(socios: Socio[], lancs: Lancamento[], hoje: string): ResumoSocio[] {
  return socios.map((socio) => {
    const dele = lancs.filter((l) => l.socioId === socio.id)
    const soma = (f: (l: Lancamento) => boolean) => dele.filter(f).reduce((t, l) => t + l.valorCents, 0)
    const devolvido = soma((l) => l.tipo === 'devolucao')
    let sobra = devolvido
    const pendentes: Pendente[] = []
    for (const l of dele.filter((x) => credito(x) && x.devolver).sort((a, b) => prazo(a).localeCompare(prazo(b)) || a.data.localeCompare(b.data))) {
      const abatido = Math.min(sobra, l.valorCents); sobra -= abatido
      const saldo = l.valorCents - abatido
      if (saldo > 0) pendentes.push({ lanc: l, saldo, atrasado: !!l.vence && l.vence < hoje })
    }
    return {
      socio, investido: soma((l) => credito(l) && !l.devolver), aDevolver: pendentes.reduce((t, p) => t + p.saldo, 0), pendentes, devolvido,
      proLabore: soma((l) => l.tipo === 'retirada' && l.categoria === 'Pró-labore'),
      lucro: soma((l) => l.tipo === 'retirada' && l.categoria === 'Divisão de lucro'),
      outras: soma((l) => l.tipo === 'retirada' && l.categoria !== 'Pró-labore' && l.categoria !== 'Divisão de lucro'),
    }
  })
}

/** Divide um valor pela participação dos sócios ativos. Se a soma não der 100, divide na proporção. Os centavos que sobram vão para o primeiro. */
export function dividir(socios: Socio[], valor: number): { socio: Socio; valor: number }[] {
  const at = ordenarSocios(socios.filter((s) => s.ativo && s.participacao > 0))
  const total = at.reduce((t, s) => t + s.participacao, 0)
  if (!at.length || valor <= 0) return []
  const partes = at.map((socio) => ({ socio, valor: Math.floor((valor * socio.participacao) / total) }))
  partes[0].valor += valor - partes.reduce((t, p) => t + p.valor, 0)
  return partes
}

// ---------- Reinvestimento antes da divisão (01/12/2026, pedido do dono) ----------
// Antes de dividir o lucro: pró-labore, repor o material usado nas produções do mês e uma reserva (% do que sobra) para
// equipamento e manutenção. A reposição usa o preço de cada rolo e o custo de cada insumo (hipótese: repor pelo mesmo preço).
export const RESERVA_PADRAO = 10

/** Material gasto nas produções registradas no mês (AAAA-MM): filamento pelo preço do rolo, insumos pelo custo cadastrado. */
export function materialDoMes(regs: Registro[], rolos: Filament[], insumos: Supply[], mes: string): { filamento: number; insumos: number; producoes: number } {
  const doMes = regs.filter((r) => r.quando.slice(0, 7) === mes)
  const rolo = new Map(rolos.map((f) => [f.id, f]))
  const insumo = new Map(insumos.map((s) => [foldText(s.name.trim()), s]))
  let filamento = 0, ins = 0
  for (const r of doMes) {
    for (const d of r.descontos) { const f = rolo.get(d.id); if (f && f.weightG > 0) filamento += (d.g * f.priceCents) / f.weightG }
    for (const i of r.insumos ?? []) { const s = insumo.get(foldText(i.nome.trim())); if (s) ins += i.qtd * s.costCents }
  }
  return { filamento: Math.round(filamento), insumos: Math.round(ins), producoes: doMes.length }
}

export interface Divisao { depoisProLabore: number; reposicao: number; reserva: number; paraDividir: number }
/** Ordem: o que sobrou, menos o pró-labore já pago, menos a reposição do material (até o que tiver), menos a reserva (%), e o resto divide. */
export function divisaoDoMes(o: { sobrou: number; proLabore: number; material: number; reservaPct: number }): Divisao {
  const depoisProLabore = o.sobrou - o.proLabore
  const reposicao = Math.max(0, Math.min(depoisProLabore, o.material))
  const resto = depoisProLabore - reposicao
  const pct = Math.min(100, Math.max(0, o.reservaPct))
  const reserva = resto > 0 ? Math.round((resto * pct) / 100) : 0
  return { depoisProLabore, reposicao, reserva, paraDividir: Math.max(0, resto - reserva) }
}
export const reservaValida = (n: number) => Number.isInteger(n) && n >= 0 && n <= 100
