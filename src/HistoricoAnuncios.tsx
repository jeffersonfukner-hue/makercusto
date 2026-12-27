// Histórico de anúncios e o aviso de que tudo aqui é sugestão (27/12/2026, pedidos do dono).
import { useState } from 'react'
import { Aviso } from './Aviso'
import { DateParts, Fld } from './Campos'
import { PainelEspiar } from './FichaBase'
import { ListaLateral, useTrocaSegura } from './FormLista'
import { BotaoConfirmar } from './Janela'
import { AVALIACOES, fimDoAnuncio, nomeAvaliacao, ordenarHistorico, textoVendas, validarPublicado, vendasDoAnuncio, vendasParaMostrar, type Avaliacao, type Publicado, type PublicadoDraft } from './domain/historicoAnuncios'
import type { Pedido } from './domain/pedidos'
import { diaBR, money } from './format'

/** O que a tela precisa do histórico: a lista, os pedidos (null = o plano não tem) e as gravações. */
export interface HistoricoApi {
  itens: Publicado[]; pedidos: Pedido[] | null; msg: string
  onAdd: (d: PublicadoDraft) => Promise<void>; onUpdate: (p: Publicado) => Promise<void>; onRemove: (id: string) => Promise<void>
}

export const AvisoSugestao = () => (
  <p className="note aviso-sugestao"><strong>São sugestões, não garantia de venda.</strong> Procura, concorrência, fotos e as regras de cada canal também contam. Confira tudo antes de publicar.</p>
)

const vendas = (h: HistoricoApi, p: Publicado) => (h.pedidos || p.vendasInformadas !== null ? textoVendas(vendasParaMostrar(h.itens, p, h.pedidos ?? [])) : undefined)

/** Lista do histórico; tocar abre o resultado ao lado. `itens`: o recorte a mostrar (um produto ou todos). `onUsar`: volta o texto para o anúncio. */
export function ListaHistorico({ h, itens, comProduto, onUsar }: { h: HistoricoApi; itens: Publicado[]; comProduto?: boolean; onUsar?: (p: Publicado) => void }) {
  const [aberto, setAberto] = useState<string | null>(null)
  const p = h.itens.find((x) => x.id === aberto)
  return (
    <>
      <ListaLateral ativo={aberto} onAbrir={setAberto} rotulo={(x) => `Abrir o resultado de ${String(x.titulo)}`} itens={itens.map((x) => ({
        id: x.id, titulo: comProduto ? x.produto : `${x.canal}, ${diaBR(x.publicadoEm)}`, sub: comProduto ? `${x.canal}, ${diaBR(x.publicadoEm)}` : x.titulo,
        valor: <span className={`avaliacao ${x.avaliacao || 'aberta'}`}>{nomeAvaliacao(x.avaliacao)}</span>, nota: vendas(h, x),
      }))} />
      {p && <Resultado key={p.id} p={p} h={h} onFechar={() => setAberto(null)} onUsar={onUsar} />}
    </>
  )
}

function Resultado({ p, h, onFechar, onUsar }: { p: Publicado; h: HistoricoApi; onFechar: () => void; onUsar?: (p: Publicado) => void }) {
  const inicial = { avaliacao: p.avaliacao, nota: p.nota, link: p.link, publicadoEm: p.publicadoEm, vendas: p.vendasInformadas === null ? '' : String(p.vendasInformadas) }
  const [f, setF] = useState(inicial)
  const [erro, setErro] = useState('')
  const fim = fimDoAnuncio(h.itens, p)
  const salvar = async () => {
    const novo: Publicado = { ...p, avaliacao: f.avaliacao, nota: f.nota.trim(), link: f.link.trim(), publicadoEm: f.publicadoEm, vendasInformadas: f.vendas.trim() === '' ? null : Number(f.vendas.replace(',', '.')) }
    const e = validarPublicado(novo)
    if (e.length) { setErro(e[0]); return false }
    try { await h.onUpdate(novo); return true } catch (x) { setErro((x as Error).message); return false }
  }
  const troca = useTrocaSegura(JSON.stringify(f) !== JSON.stringify(inicial), salvar)
  const escolher = (a: Avaliacao) => setF({ ...f, avaliacao: f.avaliacao === a ? '' : a })
  return (
    <PainelEspiar titulo="Resultado do anúncio" sub={`${p.produto}, ${p.canal}. ${fim ? `No ar de ${diaBR(p.publicadoEm)} a ${diaBR(fim)}` : `No ar desde ${diaBR(p.publicadoEm)}`}.`} onFechar={() => troca.pedir(onFechar)} fechar="Fechar" foco=".hist-notas button">
      <form className="hist-form" noValidate onSubmit={(e) => { e.preventDefault(); void salvar().then((ok) => { if (ok) onFechar() }) }}>
        <dl className="hist-dados">
          <div><dt>Preço</dt><dd>{p.precoCents === null ? '—' : money(p.precoCents)}</dd></div>
          <div><dt>Sobra por venda</dt><dd>{p.sobraCents === null ? '—' : money(p.sobraCents)}</dd></div>
          {h.pedidos && <div><dt>Vendas nos Pedidos</dt><dd>{vendasDoAnuncio(h.itens, p, h.pedidos)}</dd></div>}
        </dl>
        <h3>Como foi?</h3>
        <div className="hist-notas" role="group" aria-label="Como foi?">{AVALIACOES.map((a) => <button type="button" key={a.id} aria-pressed={f.avaliacao === a.id} onClick={() => escolher(a.id)}>{a.nome}</button>)}</div>
        <Fld label="O que você aprendeu" info="O que ajudou ou atrapalhou: a foto da capa, o preço, uma palavra do título, a época.">
          <textarea rows={3} maxLength={1000} value={f.nota} onChange={(e) => setF({ ...f, nota: e.target.value })} placeholder="Ex.: vendeu mais depois que troquei a capa" />
        </Fld>
        <Fld label="Vendas (opcional)" info="Preencha se você não lança os pedidos deste canal no app. Vazio, vale a conta dos Pedidos: este produto, neste canal, enquanto o anúncio estava no ar." mode="numeric" value={f.vendas} onChange={(v) => setF({ ...f, vendas: v })} />
        <Fld label="Link do anúncio (opcional)" mode="text" value={f.link} onChange={(v) => setF({ ...f, link: v })} placeholder="https://" maxLength={500} />
        <DateParts legend="Publicado em" value={f.publicadoEm} onChange={(v) => setF({ ...f, publicadoEm: v })} />
        <Aviso erro={erro || h.msg} />
        <button type="submit" className="primary salvarfim">Salvar resultado</button>
        <details><summary>Ver o texto publicado</summary><p><strong>{p.titulo}</strong></p><p className="pv-desc">{p.descricao || 'Sem descrição.'}</p></details>
        <p className="rowacts">
          {p.link && <a className="btnlink" href={p.link} target="_blank" rel="noopener noreferrer">Abrir o anúncio</a>}
          {onUsar && <button type="button" onClick={() => troca.pedir(() => { onUsar(p); onFechar() })}>Usar este texto de novo</button>}
          <BotaoConfirmar label="Excluir do histórico" titulo="Excluir do histórico?" texto="O anúncio no canal continua como está. Não dá para desfazer." acao="Excluir" onConfirm={() => { onFechar(); void h.onRemove(p.id) }} />
        </p>
      </form>
      {troca.janela}
    </PainelEspiar>
  )
}

/** Histórico de todos os produtos, com filtro pelo resultado. */
export function HistoricoGeral({ h }: { h: HistoricoApi }) {
  const [filtro, setFiltro] = useState<'todos' | Avaliacao>('todos')
  const todos = ordenarHistorico(h.itens)
  const itens = todos.filter((p) => filtro === 'todos' || p.avaliacao === filtro)
  const opcoes: { id: 'todos' | Avaliacao; nome: string }[] = [{ id: 'todos', nome: 'Todos' }, { id: '', nome: 'A avaliar' }, ...AVALIACOES]
  return (
    <section className="card2 hist-geral" aria-label="Histórico de anúncios">
      <h2>Histórico de anúncios</h2>
      {!todos.length ? <p className="note">Quando publicar um anúncio no canal, toque em "Publiquei este anúncio". Ele fica guardado aqui, com o preço e as vendas, para você ver o que deu certo.</p> : <>
        <div className="hist-notas" role="group" aria-label="Mostrar">{opcoes.map((o) => <button type="button" key={o.id} aria-pressed={filtro === o.id} onClick={() => setFiltro(o.id)}>{o.nome} ({o.id === 'todos' ? todos.length : todos.filter((p) => p.avaliacao === o.id).length})</button>)}</div>
        <ListaHistorico h={h} itens={itens} comProduto />
        {!itens.length && <p className="note">Nenhum anúncio com esse resultado.</p>}
      </>}
      <Aviso erro={h.msg} />
    </section>
  )
}
