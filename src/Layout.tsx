// Layout do app (26/12/2026, pedido do dono): "palco" (padrão do MakerMolde) e "classico" (o de antes, guardado inteiro).
// É uma chave só: as telas, os cálculos e o banco são os mesmos. Palco: resultado grande no centro, painel de ajustes ao lado, menu no topo.
// Desde 27/12/2026 o palco é o padrão de todas as contas e da demonstração. O clássico é provisório: só o dono e o sócio (Laboratório) podem voltar a ele.
// Sem conta, a página inicial (calculadora + venda) continua no clássico, que é onde ela foi desenhada.
import { useSyncExternalStore } from 'react'

export type LayoutId = 'palco' | 'classico'
const KEY = 'makercusto.layout'
const guardado = (): LayoutId | null => { try { const v = localStorage.getItem(KEY); return v === 'palco' || v === 'classico' ? v : null } catch { return null } }

let escolha: LayoutId | null = guardado()
/** undefined: ainda conferindo a conta (vale o que está guardado, para não piscar). */
const acesso: { dono?: boolean; lab?: boolean } = {}
/** Sem conta. Antes de a conta responder, vale se há sessão guardada neste aparelho, para a tela não piscar. */
const temSessao = () => { try { return Object.keys(localStorage).some((k) => /^sb-.+-auth-token/.test(k)) } catch { return false } }
let bloqueado = !temSessao()
const ouvintes = new Set<() => void>()

const semAcesso = () => acesso.dono === false && acesso.lab === false
export const layoutAtual = (): LayoutId => (bloqueado || (escolha === 'classico' && !semAcesso()) ? 'classico' : 'palco')
const aplicar = () => { if (typeof document !== 'undefined') document.documentElement.dataset.layout = layoutAtual(); ouvintes.forEach((f) => f()) }

export function trocarLayout(l: LayoutId) {
  escolha = l
  try { localStorage.setItem(KEY, l) } catch { /* sem armazenamento: vale só nesta visita */ }
  aplicar()
}
/** O App avisa quem é a pessoa. */
export function acessoAoLayout(a: { dono?: boolean; lab?: boolean; bloqueado?: boolean }) {
  if (a.bloqueado !== undefined) bloqueado = a.bloqueado
  if (a.dono !== undefined) acesso.dono = a.dono
  if (a.lab !== undefined) acesso.lab = a.lab
  aplicar()
}
/** Pode ver o botão de trocar: dono e sócio do Laboratório (e o aparelho em que um deles já escolheu, ex.: o dono abrindo a demonstração). */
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
