import { useEffect, useState } from 'react'
import { ICONES, MenuIcone } from './Icones'

// Temas do app. Para criar um novo: 1) incluir aqui, 2) copiar o bloco :root[data-tema="..."] em styles.css e trocar as cores.
// Todas as telas usam as mesmas variáveis de cor, então o tema vale para o app inteiro.
export const TEMAS = [
  { id: 'normal', label: 'Minimalista' },
  { id: 'neon', label: 'Neon' },
  { id: 'corporativo', label: 'Corporativo' },
  { id: 'suave', label: 'Suave' },
  { id: 'contraste', label: 'Alto contraste' },
  { id: 'oficina', label: 'Oficina (escuro)' },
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

export function TemaSeletor() {
  const [tema, setTema] = useTema()
  return (
    <MenuIcone icone={ICONES.paleta} label="Tema visual">
      {(fechar) => TEMAS.map((t) => (
        <button type="button" role="menuitemradio" aria-checked={tema === t.id} key={t.id} onClick={() => { setTema(t.id); fechar() }}>
          <span>{t.label}</span>{tema === t.id && ICONES.check}
        </button>
      ))}
    </MenuIcone>
  )
}
