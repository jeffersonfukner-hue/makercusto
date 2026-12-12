// Bloquinho de notas rápidas (11/12/2026, pedido do dono): ao lado da calculadora rápida, no topo de todas as telas.
// Uma folha só, salva sozinha enquanto digita: neste aparelho na hora e, com conta, na nuvem (tabela notas_rapidas,
// só de quem escreveu). Vale a cópia mais nova (domain/notas.ts). Mesmo painel flutuante da calculadora (classe calcrapida).
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ICONES } from './Icones'
import { MAX_NOTAS, escolherNotas, lerCopiaLocal } from './domain/notas'

const CHAVE = 'makercusto:notas-rapidas'
const lerLocal = () => { try { return lerCopiaLocal(localStorage.getItem(CHAVE)) } catch { return { texto: '', em: '' } } }
const gravarLocal = (texto: string) => { try { localStorage.setItem(CHAVE, JSON.stringify({ texto, em: new Date().toISOString() })) } catch { /* sem armazenamento: fica só na tela */ } }
export type ApiNotas = { ler: () => Promise<{ texto: string; atualizadoEm: string } | null>; gravar: (texto: string) => Promise<void> }
type Estado = 'aparelho' | 'carregando' | 'salvando' | 'conta' | 'erro'
const ROTULO: Record<Estado, string> = { aparelho: 'Salva sozinha neste aparelho.', carregando: 'Buscando as notas da conta...', salvando: 'Salvando...', conta: 'Salva na sua conta.', erro: 'Sem conexão: salva só neste aparelho por enquanto.' }

export function NotasRapidas({ onFechar, api }: { onFechar: () => void; api: ApiNotas | null }) {
  const [texto, setTexto] = useState(() => lerLocal().texto)
  const [estado, setEstado] = useState<Estado>(api ? 'carregando' : 'aparelho')
  const [aviso, setAviso] = useState('')
  const [confirmar, setConfirmar] = useState(false)
  const ref = useRef<HTMLTextAreaElement>(null)
  const pendente = useRef<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const enviar = (t: string) => {
    if (!api) return
    pendente.current = null
    setEstado('salvando')
    api.gravar(t).then(() => setEstado((e) => (pendente.current === null ? 'conta' : e)), () => setEstado('erro'))
  }
  // Ao abrir: junta a cópia do aparelho com a da conta (fica a mais nova).
  useEffect(() => {
    if (!api) return
    let vivo = true
    api.ler().then((conta) => {
      if (!vivo || pendente.current !== null) return
      const e = escolherNotas(lerLocal(), conta)
      setTexto(e.texto); gravarLocal(e.texto)
      if (e.enviar) enviar(e.texto); else setEstado('conta')
    }, () => { if (vivo) setEstado('erro') })
    return () => { vivo = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // Ao fechar: manda o que ainda não foi.
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); if (pendente.current !== null) enviar(pendente.current) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const el = ref.current; if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length) } }, [])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onFechar() }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [onFechar])
  const mudar = (t: string) => {
    setTexto(t); gravarLocal(t)
    if (!api) return
    pendente.current = t; setEstado('salvando')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => { if (pendente.current !== null) enviar(pendente.current) }, 800)
  }
  const copiar = () => { void navigator.clipboard?.writeText(texto).then(() => setAviso('Notas copiadas.'), () => setAviso('Não deu para copiar.')) }
  const limpar = () => { mudar(''); setConfirmar(false); setAviso('Notas apagadas.'); ref.current?.focus() }
  return createPortal(
    <div className="calcrapida notasrapidas" role="dialog" aria-label="Notas rápidas">
      <div className="calcrapida-topo">
        <strong>Notas rápidas</strong>
        <button type="button" className="iconbtn" aria-label="Fechar notas" title="Fechar (Esc)" onClick={onFechar}>{ICONES.fechar}</button>
      </div>
      <textarea ref={ref} className="notasrapidas-texto" aria-label="Notas" value={texto} maxLength={MAX_NOTAS} rows={10}
        onChange={(e) => { setAviso(''); setConfirmar(false); mudar(e.target.value) }} placeholder="Anote aqui: medidas, telefone, ideia de produto..." />
      <p className="notasrapidas-info"><span role="status">{ROTULO[estado]}</span><span>{texto.length}/{MAX_NOTAS}</span></p>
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
