import { Aviso } from './Aviso'
import { useState, type ReactNode } from 'react'
import { Fld } from './Campos'
import { Acao } from './Icones'
import { searchOptions } from './domain/catalogo'
import { BotaoExcluir } from './Janela'

export interface ItemLista { id: string; nome: string; detalhe?: ReactNode }

/** Lista dos cadastros (Marcas, Cores, Fornecedores, Impressoras): mesmo cartão, mesma linha, mesmo botão de excluir. */
export function ListaItens({ titulo, itens, vazio, msg, onRemove, acoes }: {
  titulo: string; itens: ItemLista[]; vazio: ReactNode; msg?: string; onRemove: (id: string) => void
  acoes?: (id: string) => ReactNode // botões extras antes do Excluir (ex.: Editar, WhatsApp)
}) {
  return (
    <section className="card">
      <h2>{titulo}</h2>
      <Aviso erro={msg} />
      {!itens.length ? <p className="note">{vazio}</p> : (
        <ul className="jobs">{itens.map((x) => (
          <li key={x.id}>
            <span className="pick"><strong>{x.nome}</strong>{x.detalhe !== undefined && <span>{x.detalhe}</span>}</span>
            <span className="acts">{acoes?.(x.id)}<BotaoExcluir nome={x.nome} onConfirm={() => onRemove(x.id)} /></span>
          </li>))}</ul>
      )}
    </section>
  )
}

/** Leva o nome copiado para o campo do formulário, com o cursor no fim, para a pessoa completar a variação. */
export function copiarParaCampo(id: string) {
  window.setTimeout(() => {
    const el = document.getElementById(id) as HTMLInputElement | null
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus()
    el.setSelectionRange(el.value.length, el.value.length)
  }, 0)
}

/**
 * Lista pronta do app (não se altera): busca e "Copiar" para criar uma variação própria.
 * Ex.: copiar "Azul" e salvar "Azul Bebê"; copiar "Bambu Lab" para guardar site e temperaturas.
 */
export function ListaPronta({ titulo, itens, onCopiar, info }: { titulo: string; itens: readonly string[]; onCopiar: (nome: string) => void; info?: string }) {
  const [busca, setBusca] = useState('')
  const [todas, setTodas] = useState(false)
  const achadas = busca.trim() ? searchOptions([...itens], busca, 30) : todas ? [...itens] : [] // fechada até buscar ou pedir todas
  return (
    <section className="card listapronta">
      <h2>{titulo} <span className="note">({itens.length})</span></h2>
      <Fld id={`pronta-${titulo.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`} label="Buscar na lista do app" info={info} mode="text" value={busca} onChange={setBusca} placeholder="Digite para achar" />
      {achadas.length ? (
        <ul className="jobs">{achadas.map((n) => (
          <li key={n}><span className="pick"><strong>{n}</strong></span>
            <span className="acts"><Acao icone="duplicar" label={`Copiar ${n} para criar uma variação`} onClick={() => onCopiar(n)} /></span></li>))}</ul>
      ) : busca.trim() ? <p className="note">Nada com esse nome. Cadastre no formulário acima.</p> : null}
      {!busca.trim() && <p><button type="button" className="linkish" onClick={() => setTodas(!todas)}>{todas ? 'Fechar a lista' : `Ver todas (${itens.length})`}</button></p>}
    </section>
  )
}
