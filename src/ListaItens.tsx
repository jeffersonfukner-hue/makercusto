import { Aviso } from './Aviso'
import type { ReactNode } from 'react'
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
