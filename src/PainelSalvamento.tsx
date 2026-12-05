// Mostra as etapas de cada salvamento (canto da tela) e o botão "Copiar log". Some sozinho quando dá certo; fica quando falha.
import { useEffect, useRef, useState } from 'react'
import { ouvirSalvamento, textoLog, type Sessao } from './salvamento'
import { ICONES } from './Icones'

export function PainelSalvamento() {
  const [s, setS] = useState<Sessao | null>(null)
  const [aberto, setAberto] = useState(false)
  const [copiado, setCopiado] = useState('')
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => ouvirSalvamento((x) => {
    if (!x) return
    window.clearTimeout(timer.current)
    setS(x); setAberto(true); setCopiado('')
    if (x.status === 'ok') timer.current = window.setTimeout(() => setAberto(false), 2500)
  }), [])
  if (!s || !aberto) return null
  const copiar = async () => { try { await navigator.clipboard.writeText(textoLog(s)); setCopiado('Log copiado. Cole na conversa com o suporte.') } catch { setCopiado('Não deu para copiar. Toque em "Ver log" e copie o texto.') } }
  const titulo = s.status === 'andando' ? `${s.titulo}...` : s.status === 'ok' ? `${s.titulo}: salvo` : `${s.titulo}: não salvou`
  return (
    <section className={`salvamento ${s.status}`} role={s.status === 'erro' ? 'alert' : 'status'} aria-live="polite" aria-label="Andamento do salvamento">
      <header>
        <strong>{s.status === 'ok' ? ICONES.check : null}{titulo}</strong>
        <button type="button" className="fechar" aria-label="Fechar aviso de salvamento" onClick={() => setAberto(false)}>×</button>
      </header>
      <ol>{s.passos.map((p, i) => (
        <li key={i} className={p.erro ? 'erro' : p.fim ? 'feito' : 'andando'}>
          <span className="marca" aria-hidden="true">{p.erro ? '!' : p.fim ? '✓' : '…'}</span>
          <span>{p.texto}{p.erro ? `: ${p.erro}` : ''}</span>
          <span className="sr">{p.erro ? ' (falhou)' : p.fim ? ' (feito)' : ' (andando)'}</span>
        </li>))}</ol>
      {s.status === 'erro' && <p className="msg">{s.erro?.msg}</p>}
      <div className="acoes">
        <button type="button" onClick={() => void copiar()}>{ICONES.duplicar}<span>Copiar log</span></button>
        <details><summary>Ver log</summary><pre>{textoLog(s)}</pre></details>
      </div>
      {copiado && <p className="note">{copiado}</p>}
    </section>
  )
}
