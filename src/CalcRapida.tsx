// Calculadora rápida flutuante (cabeçalho do topo): contas soltas sem sair do app.
// Fecha no X e guarda a conta e um histórico (últimas 20) neste aparelho. "Usar no campo" leva o resultado ao campo que estava em foco.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ICONES } from './Icones'
import { calcular, formatarConta } from './domain/contaRapida'

const CHAVE = 'makercusto:calc-rapida'
type Salvo = { conta: string; hist: { conta: string; res: string }[] }
const ler = (): Salvo => { try { const d = JSON.parse(localStorage.getItem(CHAVE) ?? ''); return { conta: String(d.conta ?? ''), hist: Array.isArray(d.hist) ? d.hist.slice(0, 20) : [] } } catch { return { conta: '', hist: [] } } }
const gravar = (s: Salvo) => { try { localStorage.setItem(CHAVE, JSON.stringify(s)) } catch { /* sem armazenamento: segue só na tela */ } }
const TECLAS = ['C', '⌫', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+', '(', '0', ',', ')']

/** Põe um valor num campo de texto do React (dispara o onChange dele). */
function preencher(el: HTMLInputElement, valor: string) {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
  set?.call(el, valor)
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.focus()
}

export function CalcRapida({ onFechar, campo }: { onFechar: () => void; campo: HTMLInputElement | null }) {
  const [s, setS] = useState<Salvo>(ler)
  const [aviso, setAviso] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { gravar(s) }, [s])
  useEffect(() => { ref.current?.focus() }, [])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onFechar() }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [onFechar])
  const res = calcular(s.conta)
  const texto = res === null ? '' : formatarConta(res)
  const igual = () => {
    if (res === null) { setAviso(s.conta.trim() ? 'Conta incompleta.' : ''); return }
    setAviso('')
    setS({ conta: texto, hist: [{ conta: s.conta, res: texto }, ...s.hist.filter((h) => h.conta !== s.conta)].slice(0, 20) })
  }
  const tecla = (t: string) => {
    setAviso('')
    if (t === 'C') setS({ ...s, conta: '' })
    else if (t === '⌫') setS({ ...s, conta: s.conta.slice(0, -1) })
    else setS({ ...s, conta: s.conta + t })
    ref.current?.focus()
  }
  const usar = () => {
    if (!campo || res === null) return
    preencher(campo, texto.replace(/\./g, ''))
    onFechar()
  }
  const copiar = (v: string) => { void navigator.clipboard?.writeText(v).then(() => setAviso(`${v} copiado.`), () => setAviso('')) }
  return createPortal(
    <div className="calcrapida" role="dialog" aria-label="Calculadora rápida">
      <div className="calcrapida-topo">
        <strong>Calculadora</strong>
        <button type="button" className="iconbtn" aria-label="Fechar calculadora" title="Fechar (Esc)" onClick={onFechar}>{ICONES.fechar}</button>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); igual() }}>
        <input ref={ref} className="calcrapida-conta" aria-label="Conta" inputMode="decimal" autoComplete="off" value={s.conta}
          onChange={(e) => { setAviso(''); setS({ ...s, conta: e.target.value }) }} placeholder="Ex.: 12,50 + 7,90 × 2" />
        <p className="calcrapida-res" aria-live="polite">{texto && s.conta !== texto ? <>= <strong>{texto}</strong></> : ' '}</p>
        <div className="calcrapida-teclas">
          {TECLAS.map((t) => <button key={t} type="button" className={/[÷×+\-%]/.test(t) ? 'op' : t === 'C' || t === '⌫' ? 'fn' : undefined} onClick={() => tecla(t)}
            aria-label={t === '⌫' ? 'Apagar' : t === 'C' ? 'Limpar' : undefined}>{t}</button>)}
          <button type="submit" className="primary igual">=</button>
        </div>
      </form>
      <p className="calcrapida-acoes">
        <button type="button" disabled={res === null} onClick={() => copiar(texto)}>Copiar</button>
        {campo && <button type="button" className="primary" disabled={res === null} onClick={usar}>Usar no campo</button>}
      </p>
      {aviso && <p className="note" role="status">{aviso}</p>}
      {s.hist.length > 0 && (
        <details className="calcrapida-hist">
          <summary>Histórico ({s.hist.length})</summary>
          <ul>{s.hist.map((h, n) => <li key={n}><button type="button" onClick={() => setS({ ...s, conta: h.res })} title="Usar este resultado"><span>{h.conta}</span><strong>= {h.res}</strong></button></li>)}</ul>
          <button type="button" className="linkish" onClick={() => setS({ ...s, hist: [] })}>Limpar histórico</button>
        </details>
      )}
    </div>,
    document.body,
  )
}
