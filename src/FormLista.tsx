// Padrão "formulário + lista" (docs/PADROES.md): no computador, o formulário de um lado e a lista do outro,
// com a lista do tamanho do formulário e rolagem própria (nada de lista infinita embaixo). No celular, um embaixo do outro.
// Clicar num item abre a ficha em modo leitura; "Editar" passa para o formulário. Mexeu e não salvou? Pergunta antes de trocar.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Modal } from './Janela'

export function FormComLista({ form, lista, janela }: { form: ReactNode; lista: ReactNode; janela?: ReactNode }) {
  return (
    <div className="formlista">
      <div className="formlista-form">{form}</div>
      <div className="formlista-lista"><div className="formlista-rola">{lista}</div></div>
      {janela}
    </div>
  )
}

export interface ItemLateral { id: string; titulo: ReactNode; sub?: ReactNode; valor?: ReactNode; nota?: ReactNode }

/** Lista ao lado do formulário: cada linha é um botão que abre a ficha do item. */
export function ListaLateral({ itens, ativo, destaque, onAbrir, rotulo }: {
  itens: ItemLateral[]; ativo?: string | null; destaque?: string | null; onAbrir: (id: string) => void; rotulo: (x: ItemLateral) => string
}) {
  return (
    <ul className="lateral">{itens.map((x) => (
      <li key={x.id} data-item={x.id} className={[x.id === ativo ? 'on' : '', x.id === destaque ? 'pisca' : ''].filter(Boolean).join(' ') || undefined}>
        <button type="button" className="lateral-item" aria-current={x.id === ativo ? 'true' : undefined} aria-label={rotulo(x)} onClick={() => onAbrir(x.id)}>
          <span className="lateral-txt"><strong>{x.titulo}</strong>{x.sub && <small>{x.sub}</small>}</span>
          {(x.valor || x.nota) && <span className="lateral-val">{x.valor}{x.nota && <small>{x.nota}</small>}</span>}
        </button>
      </li>))}</ul>
  )
}

/** Ficha em modo leitura: rótulo e valor; linhas vazias somem. As ações (Editar, Excluir, Novo) ficam embaixo. */
export function Ficha({ titulo, linhas, acoes, children }: { titulo: string; linhas: { rotulo: string; valor: ReactNode }[]; acoes?: ReactNode; children?: ReactNode }) {
  return (
    <section className="card2 ficha" id="ficha-topo" tabIndex={-1}>
      <h2>{titulo}</h2>
      <dl className="ficha-dados">{linhas.filter((l) => l.valor !== '' && l.valor !== null && l.valor !== undefined).map((l) => (
        <div key={l.rotulo}><dt>{l.rotulo}</dt><dd>{l.valor}</dd></div>))}</dl>
      {children}
      {acoes && <p className="rowacts">{acoes}</p>}
    </section>
  )
}

/** Leva a pessoa até a ficha ou o formulário que acabou de abrir (no celular eles ficam acima da lista). */
export function irParaTopo(id: string) {
  window.setTimeout(() => {
    const el = document.getElementById(id)
    if (!el) return
    const r = el.getBoundingClientRect() // só rola se o topo estiver fora da vista (no computador, normalmente já está)
    if (r.top < 70 || r.top > window.innerHeight * 0.6) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    el.focus({ preventScroll: true })
  }, 0)
}

/**
 * Antes de trocar o que está no formulário: se tem alteração sem salvar, pergunta (Salvar e continuar, Descartar, Voltar).
 * `salvar` devolve true se salvou (se faltou campo, a troca não acontece e a pessoa vê o que falta).
 */
export function useTrocaSegura(sujo: boolean, salvar: () => Promise<boolean>) {
  const [pendente, setPendente] = useState<null | (() => void)>(null)
  const pedir = (acao: () => void) => { if (sujo) setPendente(() => acao); else acao() }
  const janela = pendente && (
    <Modal titulo="Salvar as alterações?" onClose={() => setPendente(null)} foco="button.go">
      <p>Você mexeu no formulário e ainda não salvou.</p>
      <div className="rowacts modalacts">
        <button type="button" onClick={() => setPendente(null)}>Voltar</button>
        <button type="button" className="danger" onClick={() => { const a = pendente; setPendente(null); a() }}>Descartar</button>
        <button type="button" className="go primary" onClick={async () => { const a = pendente; setPendente(null); if (await salvar()) a() }}>Salvar e continuar</button>
      </div>
    </Modal>
  )
  return { pedir, janela }
}

/**
 * Destaque de onde o item entrou: depois de salvar, a lista rola até ele e ele pisca por uns segundos.
 * Chamar `antesDeCriar()` logo antes de gravar um item novo (o id dele só aparece quando a lista volta); na edição, `destacar(id)`.
 */
export function useDestaque(ids: string[]) {
  const [destaque, setDestaque] = useState<string | null>(null)
  const antes = useRef<Set<string> | null>(null)
  const chave = ids.join('|')
  useEffect(() => {
    if (!antes.current) return
    const novo = ids.find((id) => !antes.current!.has(id))
    if (novo) { antes.current = null; setDestaque(novo) }
  }, [chave]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!destaque) return
    window.setTimeout(() => document.querySelector(`[data-item="${CSS.escape(destaque)}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50)
    const t = window.setTimeout(() => setDestaque(null), 2600)
    return () => window.clearTimeout(t)
  }, [destaque])
  return { destaque, antesDeCriar: () => { antes.current = new Set(ids) }, cancelar: () => { antes.current = null }, destacar: setDestaque }
}
