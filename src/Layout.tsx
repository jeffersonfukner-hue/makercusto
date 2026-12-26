// Layout do app (26/12/2026, pedido do dono): "palco" (padrão do MakerMolde) e "classico" (o de antes, guardado inteiro).
// É uma chave só: as telas, os cálculos e o banco são os mesmos. Palco: resultado grande no centro, painel de ajustes ao lado, menu no topo.
// Por enquanto só o dono (começa no palco) e quem tem o Laboratório (começa no clássico) podem trocar; os outros continuam no clássico.
import { useSyncExternalStore } from 'react'

export type LayoutId = 'palco' | 'classico'
const KEY = 'makercusto.layout'
const guardado = (): LayoutId | null => { try { const v = localStorage.getItem(KEY); return v === 'palco' || v === 'classico' ? v : null } catch { return null } }

let escolha: LayoutId | null = guardado()
/** undefined: ainda conferindo a conta (vale o que está guardado, para não piscar). */
const acesso: { dono?: boolean; lab?: boolean } = {}
let bloqueado = false // sem conta: a página inicial continua a de sempre
const ouvintes = new Set<() => void>()

const semAcesso = () => acesso.dono === false && acesso.lab === false
export const layoutAtual = (): LayoutId => (escolha === 'palco' && !bloqueado && !semAcesso() ? 'palco' : 'classico')
const aplicar = () => { if (typeof document !== 'undefined') document.documentElement.dataset.layout = layoutAtual(); ouvintes.forEach((f) => f()) }

export function trocarLayout(l: LayoutId) {
  escolha = l
  try { localStorage.setItem(KEY, l) } catch { /* sem armazenamento: vale só nesta visita */ }
  aplicar()
}
/** O App avisa quem é a pessoa. O dono que nunca escolheu começa no palco. */
export function acessoAoLayout(a: { dono?: boolean; lab?: boolean; bloqueado?: boolean }) {
  if (a.bloqueado !== undefined) bloqueado = a.bloqueado
  if (a.dono !== undefined) { acesso.dono = a.dono; if (a.dono && escolha === null) { trocarLayout('palco'); return } }
  if (a.lab !== undefined) acesso.lab = a.lab
  aplicar()
}
/** Pode ver o botão de trocar: dono, sócio do Laboratório ou quem já escolheu neste aparelho (ex.: o dono abrindo a demonstração). */
export const podeTrocarLayout = () => !bloqueado && (acesso.dono === true || acesso.lab === true || (escolha !== null && !semAcesso()))

const assinar = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f) } }
export const usePalco = () => useSyncExternalStore(assinar, () => layoutAtual() === 'palco', () => false)

/** Trocar de layout, no menu Mais. */
export function BotaoLayout() {
  const palco = usePalco()
  if (!podeTrocarLayout()) return null
  return <button type="button" className="linkish trocalayout" onClick={() => { trocarLayout(palco ? 'classico' : 'palco'); window.scrollTo(0, 0) }}>{palco ? 'Voltar ao layout anterior' : 'Usar o layout novo'}</button>
}

if (typeof document !== 'undefined') document.documentElement.dataset.layout = layoutAtual()
