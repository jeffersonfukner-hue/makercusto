// Padrão "formulário + lista" (docs/PADROES.md): no computador, o formulário de um lado e a lista do outro,
// com a lista do tamanho do formulário e rolagem própria (nada de lista infinita embaixo). No celular, um embaixo do outro.
// Clicar num item abre a ficha em modo leitura; "Editar" passa para o formulário. Mexeu e não salvou? Pergunta antes de trocar.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CartoesResumo, FichaTopo, type Cartao } from './FichaBase'
import { BotaoConfirmar, Modal } from './Janela'
import { ICONES } from './Icones'
import { useConferir } from './Pendencias'
import type { Falta } from './domain/faltas'

/** `inverte` (layout palco): a lista vira o painel e o formulário ou a ficha fica no palco (Produto). */
export function FormComLista({ form, lista, janela, larga, inverte }: { form: ReactNode; lista: ReactNode; janela?: ReactNode; larga?: boolean; inverte?: boolean }) {
  return (
    <div className={['formlista', larga && 'larga', inverte && 'inverte'].filter(Boolean).join(' ')}>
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
/** Ficha de um cadastro. Layout novo (10/12/2026): topo com subtítulo e selo, cartões de resumo opcionais (`FichaBase`), dados e ações. */
export function Ficha({ titulo, linhas, acoes, children, id = 'ficha-topo', sub, selo, resumo, antes }: {
  titulo: string; linhas: { rotulo: string; valor: ReactNode }[]; acoes?: ReactNode; children?: ReactNode; id?: string
  sub?: ReactNode; selo?: ReactNode; resumo?: Cartao[]; antes?: ReactNode
}) {
  const dados = linhas.filter((l) => l.valor !== '' && l.valor !== null && l.valor !== undefined)
  return (
    <section className="card2 ficha" id={id} tabIndex={-1}>
      <FichaTopo titulo={titulo} sub={sub} selo={selo} />
      {resumo && resumo.length > 0 && <CartoesResumo itens={resumo} />}
      {antes}
      {dados.length > 0 && <dl className="ficha-dados">{dados.map((l) => (
        <div key={l.rotulo}><dt>{l.rotulo}</dt><dd>{l.valor}</dd></div>))}</dl>}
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

type Modo = { tipo: 'novo' } | { tipo: 'ver' | 'editar'; id: string }
/**
 * Tudo que uma tela "formulário + lista" precisa, num lugar só: modo (novo, ver, editar), o formulário e como ele estava
 * ao abrir (para saber se há alteração sem salvar), a conferência dos campos, salvar, abrir, editar, novo, cancelar,
 * a pergunta antes de trocar e o destaque do item salvo.
 * `gravar(f, id)`: id null = item novo. `depoisDeNovo(f)` monta o formulário vazio seguinte (ex.: mantém a data).
 */
export function useFormLista<F, T extends { id: string }>(o: {
  itens: T[]; vazio: () => F; paraForm: (t: T) => F; faltas: (f: F) => Falta[]; prefixo: string
  gravar: (f: F, id: string | null) => Promise<void>; depoisDeNovo?: (f: F) => F
}) {
  const [f, setF] = useState<F>(o.vazio)
  const [base, setBase] = useState<F>(f)
  const [modo, setModo] = useState<Modo>({ tipo: 'novo' })
  const [nota, setNota] = useState('')
  const c = useConferir(o.faltas(f), o.prefixo)
  const dest = useDestaque(o.itens.map((x) => x.id))
  const formId = `${o.prefixo}-form`
  const fichaId = `${o.prefixo}-ficha`
  const editando = modo.tipo === 'editar' ? modo.id : null
  const aberto = modo.tipo === 'ver' ? o.itens.find((x) => x.id === modo.id) : undefined
  const carregar = (x: F) => { setF(x); setBase(x); setNota(''); c.limpar() }
  const salvar = async (): Promise<boolean> => {
    if (!c.conferir()) { setNota(''); return false }
    try {
      if (editando) { await o.gravar(f, editando); setBase(f); setModo({ tipo: 'ver', id: editando }); setNota('Alterações salvas.'); irParaTopo(fichaId); dest.destacar(editando) }
      else { dest.antesDeCriar(); await o.gravar(f, null); const n = o.depoisDeNovo ? o.depoisDeNovo(f) : o.vazio(); setF(n); setBase(n); setNota('Salvo. Ele está piscando na lista.') }
      c.limpar(); return true
    } catch (e) { dest.cancelar(); setNota((e as Error).message); return false }
  }
  const troca = useTrocaSegura(modo.tipo !== 'ver' && JSON.stringify(f) !== JSON.stringify(base), salvar)
  return {
    f, setF, c, nota, setNota, modo, editando, aberto, troca, dest, formId, fichaId, salvar,
    /** Abre a ficha (modo leitura) do item. */
    abrir: (id: string) => troca.pedir(() => { setModo({ tipo: 'ver', id }); setNota(''); c.limpar(); irParaTopo(fichaId) }),
    /** Mostra a ficha sem rolar nem mudar o foco (ao entrar na tela, no layout palco). */
    mostrar: (id: string) => setModo({ tipo: 'ver', id }),
    editar: (t: T) => { carregar(o.paraForm(t)); setModo({ tipo: 'editar', id: t.id }); irParaTopo(formId) },
    novo: () => troca.pedir(() => { carregar(o.vazio()); setModo({ tipo: 'novo' }); irParaTopo(formId) }),
    cancelar: () => troca.pedir(() => { if (editando) setModo({ tipo: 'ver', id: editando }); c.limpar() }),
    /** Depois de excluir o item aberto. */
    fechar: () => setModo({ tipo: 'novo' }),
    /** Carregar um formulário pronto como item novo (ex.: copiar, nota importada). */
    preencher: (x: F) => { setF(x); setModo({ tipo: 'novo' }) },
  }
}

/** Botões padrão da ficha: Editar, Excluir (com confirmação) e Novo. */
export function AcoesFicha({ nome, onEditar, onExcluir, onNovo, novoLabel = 'Novo' }: { nome: string; onEditar?: () => void; onExcluir?: () => void; onNovo: () => void; novoLabel?: string }) {
  return <>
    {onEditar && <button type="button" className="primary" onClick={onEditar}>{ICONES.editar}<span>Editar</span></button>}
    {onExcluir && <BotaoConfirmar label="Excluir" classe="danger" titulo={`Excluir "${nome}"?`} texto="Não dá para desfazer." acao="Excluir" onConfirm={onExcluir} />}
    <button type="button" onClick={onNovo}>{ICONES.mais}<span>{novoLabel}</span></button>
  </>
}

/** Título da lista lateral com a contagem. */
export const TituloLista = ({ titulo, n }: { titulo: string; n: number }) => <h2>{titulo} <span className="note">({n})</span></h2>
