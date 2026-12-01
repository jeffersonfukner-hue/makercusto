import { useEffect, useState } from 'react'
import { BotaoIcone, ICONES } from './Icones'

// Dois temas, num botão só (decisão do dono, 30/11/2026): claro (o do quadro aprovado) e escuro (Oficina).
// Todas as telas usam as mesmas variáveis de cor; o escuro só troca as variáveis no bloco :root[data-tema="oficina"] de styles.css.
export const TEMAS = [
  { id: 'normal', label: 'Claro' },
  { id: 'oficina', label: 'Escuro' },
] as const
export type TemaId = (typeof TEMAS)[number]['id']
const KEY = 'makercusto.tema'
const PADRAO: TemaId = 'normal'  // tema de quem ainda não escolheu (visual aprovado em 30/11/2026)

function lido(): TemaId {
  try { const v = localStorage.getItem(KEY); return TEMAS.some((t) => t.id === v) ? (v as TemaId) : PADRAO } catch { return PADRAO }
}

// Aplica o tema salvo assim que o app abre, antes de qualquer tela.
if (typeof document !== 'undefined') document.documentElement.dataset.tema = lido()

// Quem guarda o tema na conta (App registra quando a pessoa entra). Melhor esforço: erro aqui não atrapalha.
let guardarNaConta: ((t: TemaId) => void) | null = null
export const registrarGuardarTema = (f: ((t: TemaId) => void) | null) => { guardarNaConta = f }
const EVENTO = 'makercusto:tema'
/** Aplica um tema vindo da conta (ao entrar), sem gravar de volta. */
export function aplicarTemaDaConta(t: string) {
  if (!TEMAS.some((x) => x.id === t)) return
  try { localStorage.setItem(KEY, t) } catch { /* ignora */ }
  document.documentElement.dataset.tema = t
  window.dispatchEvent(new Event(EVENTO))
}

export function useTema(): [TemaId, (t: TemaId) => void] {
  const [tema, setTemaLocal] = useState<TemaId>(lido)
  useEffect(() => { const on = () => setTemaLocal(lido()); window.addEventListener(EVENTO, on); return () => window.removeEventListener(EVENTO, on) }, [])
  const setTema = (t: TemaId) => { setTemaLocal(t); guardarNaConta?.(t) }
  useEffect(() => {
    document.documentElement.dataset.tema = tema
    try { localStorage.setItem(KEY, tema) } catch { /* sem armazenamento: vale só nesta visita */ }
  }, [tema])
  return [tema, setTema]
}

/** Botão claro/escuro: mostra o ícone do tema para onde vai (lua no claro, sol no escuro). */
export function TemaSeletor() {
  const [tema, setTema] = useTema()
  const escuro = tema === 'oficina'
  const label = escuro ? 'Mudar para o tema claro' : 'Mudar para o tema escuro'
  return <BotaoIcone icone={escuro ? ICONES.sol : ICONES.lua} label={label} onClick={() => setTema(escuro ? 'normal' : 'oficina')} />
}

// Layout em teste (01/12/2026, pedido do dono): "cartoes" (padrão, com borda) ou "linhas" (sem borda, seções separadas por linha).
// Só neste aparelho, para comparar. O CSS fica no bloco :root[data-layout="linhas"] de styles.css.
type LayoutId = 'cartoes' | 'linhas'
const KEY_LAYOUT = 'makercusto.layout'
function layoutLido(): LayoutId {
  try { return localStorage.getItem(KEY_LAYOUT) === 'linhas' ? 'linhas' : 'cartoes' } catch { return 'cartoes' }
}
if (typeof document !== 'undefined') document.documentElement.dataset.layout = layoutLido()

/** Botão para alternar o layout em teste: cartões com borda ou seções separadas por linhas. */
export function LayoutSeletor() {
  const [layout, setLayout] = useState<LayoutId>(layoutLido)
  useEffect(() => {
    document.documentElement.dataset.layout = layout
    try { localStorage.setItem(KEY_LAYOUT, layout) } catch { /* sem armazenamento: vale só nesta visita */ }
  }, [layout])
  const linhas = layout === 'linhas'
  return <BotaoIcone icone={linhas ? ICONES.layoutCartoes : ICONES.layoutLinhas} label={linhas ? 'Mudar para o layout com cartões' : 'Mudar para o layout com linhas'} onClick={() => setLayout(linhas ? 'cartoes' : 'linhas')} />
}
