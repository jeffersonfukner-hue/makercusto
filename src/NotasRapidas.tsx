// Bloquinho de notas rápidas (11/12/2026, pedido do dono): ao lado da calculadora rápida, no topo de todas as telas.
// Uma folha só, salva sozinha neste aparelho enquanto digita. Mesmo painel flutuante da calculadora (classe calcrapida).
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ICONES } from './Icones'

const CHAVE = 'makercusto:notas-rapidas'
const MAX = 5000
const ler = () => { try { return (localStorage.getItem(CHAVE) ?? '').slice(0, MAX) } catch { return '' } }
const gravar = (t: string) => { try { localStorage.setItem(CHAVE, t) } catch { /* sem armazenamento: fica só na tela */ } }

export function NotasRapidas({ onFechar }: { onFechar: () => void }) {
  const [texto, setTexto] = useState(ler)
  const [aviso, setAviso] = useState('')
  const [confirmar, setConfirmar] = useState(false)
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => { gravar(texto) }, [texto])
  useEffect(() => { const el = ref.current; if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length) } }, [])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onFechar() }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [onFechar])
  const copiar = () => { void navigator.clipboard?.writeText(texto).then(() => setAviso('Notas copiadas.'), () => setAviso('Não deu para copiar.')) }
  const limpar = () => { setTexto(''); setConfirmar(false); setAviso('Notas apagadas.'); ref.current?.focus() }
  return createPortal(
    <div className="calcrapida notasrapidas" role="dialog" aria-label="Notas rápidas">
      <div className="calcrapida-topo">
        <strong>Notas rápidas</strong>
        <button type="button" className="iconbtn" aria-label="Fechar notas" title="Fechar (Esc)" onClick={onFechar}>{ICONES.fechar}</button>
      </div>
      <textarea ref={ref} className="notasrapidas-texto" aria-label="Notas" value={texto} maxLength={MAX} rows={10}
        onChange={(e) => { setAviso(''); setConfirmar(false); setTexto(e.target.value) }} placeholder="Anote aqui: medidas, telefone, ideia de produto..." />
      <p className="notasrapidas-info"><span>Salva sozinha neste aparelho.</span><span>{texto.length}/{MAX}</span></p>
      <p className="calcrapida-acoes">
        <button type="button" disabled={!texto} onClick={copiar}>Copiar</button>
        {confirmar
          ? <button type="button" className="perigo" onClick={limpar}>Apagar tudo?</button>
          : <button type="button" disabled={!texto} onClick={() => setConfirmar(true)}>Limpar</button>}
      </p>
      {aviso && <p className="note" role="status">{aviso}</p>}
    </div>,
    document.body,
  )
}
