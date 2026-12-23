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

/** Troca pedida de fora do React (a página do MakerMolde): aplica, avisa os botões do app e guarda na conta. */
export function trocarTema(t: string) {
  if (!TEMAS.some((x) => x.id === t)) return
  aplicarTemaDaConta(t); guardarNaConta?.(t as TemaId)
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

