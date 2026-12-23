// Bloquinho de notas rápidas (11/12/2026, pedido do dono): ao lado da calculadora rápida, no topo de todas as telas.
// Até 20 notas (histórico). Salva sozinha enquanto digita: neste aparelho na hora e, com conta, na nuvem (tabela notas,
// só de quem escreveu). Nova nota com 20 guardadas avisa que apaga a mais antiga. Regras em domain/notas.ts.
// Mesmo painel flutuante da calculadora (classe calcrapida).
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CaixaTexto } from './Campos'
import { ICONES } from './Icones'
import { MAX_HISTORICO, MAX_NOTAS, juntarNotas, lerCopiaLocal, ordenar, planoNovaNota, tituloNota, type Nota } from './domain/notas'

const CHAVE = 'makercusto:notas-rapidas'
const novoId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`)
const lerLocal = (): Nota[] => { try { return lerCopiaLocal(localStorage.getItem(CHAVE), novoId) } catch { return [] } }
const gravarLocal = (l: Nota[]) => { try { localStorage.setItem(CHAVE, JSON.stringify(l)) } catch { /* sem armazenamento: fica só na tela */ } }
const agora = () => new Date().toISOString()
const quando = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) }
export type ApiNotas = { listar: () => Promise<Nota[]>; salvar: (n: Nota) => Promise<void>; apagar: (id: string) => Promise<void> }
type Estado = 'aparelho' | 'carregando' | 'salvando' | 'conta' | 'erro'
const ROTULO: Record<Estado, string> = { aparelho: 'Salva sozinha neste aparelho.', carregando: 'Buscando as notas da conta...', salvando: 'Salvando...', conta: 'Salva na sua conta.', erro: 'Sem conexão: salva só neste aparelho por enquanto.' }

export function NotasRapidas({ onFechar, api }: { onFechar: () => void; api: ApiNotas | null }) {
  const [notas, setNotas] = useState<Nota[]>(lerLocal)
  const [atualId, setAtualId] = useState<string | null>(() => notas[0]?.id ?? null)
  const [estado, setEstado] = useState<Estado>(api ? 'carregando' : 'aparelho')
  const [aviso, setAviso] = useState('')
  const [confirmar, setConfirmar] = useState<'' | 'nova' | 'apagar'>('')
  const ref = useRef<HTMLTextAreaElement>(null)
  const pendente = useRef<Nota | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const atual = notas.find((n) => n.id === atualId) ?? null
  const fila = useRef<Promise<unknown>>(Promise.resolve())
  // Uma operação na conta por vez (apagar a mais antiga antes de criar respeita o limite do banco).
  const naConta = (f: () => Promise<void>) => {
    if (!api) return
    setEstado('salvando')
    fila.current = fila.current.then(f).then(() => setEstado(pendente.current ? 'salvando' : 'conta'), () => setEstado('erro'))
  }
  const enviarPendente = () => { const n = pendente.current; if (!n) return; pendente.current = null; naConta(() => api!.salvar(n)) }
  const trocar = (l: Nota[]) => { const o = ordenar(l); setNotas(o); gravarLocal(o) }

  // Ao abrir: junta o aparelho com a conta (em cada nota fica a cópia mais nova).
  useEffect(() => {
    if (!api) return
    let vivo = true
    api.listar().then((conta) => {
      if (!vivo || pendente.current) return
      const r = juntarNotas(lerLocal(), conta)
      trocar(r.notas)
      setAtualId((id) => (id && r.notas.some((n) => n.id === id) ? id : r.notas[0]?.id ?? null))
      if (r.enviar.length) r.enviar.forEach((n) => naConta(() => api.salvar(n))); else setEstado('conta')
    }, () => { if (vivo) setEstado('erro') })
    return () => { vivo = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // Ao fechar: manda o que ainda não foi.
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); enviarPendente() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const el = ref.current; if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length) } }, [atualId])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onFechar() }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [onFechar])

  const escrever = (texto: string) => {
    setAviso(''); setConfirmar('')
    const em = agora()
    const n: Nota = atual ? { ...atual, texto, em } : { id: novoId(), texto, criadaEm: em, em }
    if (!atual) setAtualId(n.id)
    trocar([n, ...notas.filter((x) => x.id !== n.id)])
    if (!api) return
    pendente.current = n; setEstado('salvando')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(enviarPendente, 800)
  }
  const criar = () => {
    if (timer.current) clearTimeout(timer.current)
    enviarPendente()
    const p = planoNovaNota(notas, atualId)
    if (p.reaproveita) { setConfirmar(''); ref.current?.focus(); return }
    const em = agora()
    const n: Nota = { id: novoId(), texto: '', criadaEm: em, em }
    const resto = p.apaga ? notas.filter((x) => x.id !== p.apaga!.id) : notas
    trocar([n, ...resto]); setAtualId(n.id); setConfirmar('')
    if (p.apaga) { const id = p.apaga.id; naConta(() => api!.apagar(id)) }
    setAviso(p.apaga ? `Nota mais antiga apagada: "${tituloNota(p.apaga.texto)}".` : '')
  }
  const pedirNova = () => {
    const p = planoNovaNota(notas, atualId)
    if (p.apaga) { setConfirmar('nova'); setAviso(''); return }
    criar()
  }
  const apagarAtual = () => {
    if (!atual) return
    if (timer.current) clearTimeout(timer.current)
    pendente.current = null
    const resto = notas.filter((x) => x.id !== atual.id)
    trocar(resto); setAtualId(resto[0]?.id ?? null); setConfirmar('')
    const id = atual.id
    naConta(() => api!.apagar(id))
    setAviso('Nota apagada.')
  }
  const abrir = (id: string) => { if (timer.current) clearTimeout(timer.current); enviarPendente(); setAtualId(id); setConfirmar(''); setAviso('') }
  const copiar = () => { void navigator.clipboard?.writeText(atual?.texto ?? '').then(() => setAviso('Nota copiada.'), () => setAviso('Não deu para copiar.')) }
  const maisAntiga = planoNovaNota(notas, atualId).apaga
  const outras = notas.filter((n) => n.id !== atualId)

  return createPortal(
    <div className="calcrapida notasrapidas" role="dialog" aria-label="Notas rápidas">
      <div className="calcrapida-topo">
        <strong>Notas rápidas</strong>
        <span className="notasrapidas-topoacoes">
          <button type="button" onClick={pedirNova}>+ Nova nota</button>
          <button type="button" className="iconbtn" aria-label="Fechar notas" title="Fechar (Esc)" onClick={onFechar}>{ICONES.fechar}</button>
        </span>
      </div>
      {confirmar === 'nova' && maisAntiga && (
        <div className="notasrapidas-confirma" role="alert">
          <p>Você já tem {MAX_HISTORICO} notas. Criar uma nova vai apagar a mais antiga: <b>"{tituloNota(maisAntiga.texto)}"</b>.</p>
          <p className="calcrapida-acoes"><button type="button" onClick={() => setConfirmar('')}>Cancelar</button><button type="button" className="perigo" onClick={criar}>Apagar e criar</button></p>
        </div>
      )}
      <textarea ref={ref} id="nota-rapida" className="notasrapidas-texto" aria-label="Nota" value={atual?.texto ?? ''} maxLength={MAX_NOTAS} rows={8}
        onChange={(e) => escrever(e.target.value)} placeholder="Anote aqui: medidas, telefone, ideia de produto..." />
      <p className="notasrapidas-info"><span role="status">{ROTULO[estado]}</span><span>{(atual?.texto.length ?? 0)}/{MAX_NOTAS}</span></p>
      <p className="calcrapida-acoes">
        <CaixaTexto para="nota-rapida" rotulo="Nota" />
        <button type="button" disabled={!atual?.texto} onClick={copiar}>Copiar</button>
        {confirmar === 'apagar'
          ? <button type="button" className="perigo" onClick={apagarAtual}>Apagar esta nota?</button>
          : <button type="button" disabled={!atual} onClick={() => setConfirmar('apagar')}>Apagar</button>}
      </p>
      {aviso && <p className="note" role="status">{aviso}</p>}
      {outras.length > 0 && (
        <details className="calcrapida-hist" open>
          <summary>Histórico ({notas.length}/{MAX_HISTORICO})</summary>
          <ul>{outras.map((n) => <li key={n.id}><button type="button" onClick={() => abrir(n.id)} title="Abrir esta nota"><span>{tituloNota(n.texto)}</span><strong>{quando(n.em)}</strong></button></li>)}</ul>
        </details>
      )}
    </div>,
    document.body,
  )
}
