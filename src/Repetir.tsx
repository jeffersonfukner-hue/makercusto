// Listas que crescem dentro de um formulário (itens, peças, cores, faixas, partes). Padrão único do app:
// cada item é um bloco com o título e a lixeira no topo; "Adicionar" é uma faixa tracejada com "+" no fim da lista.
import type { ReactNode } from 'react'
import { Acao, ICONES } from './Icones'

/** Bloco de um item repetido. `onRemover` só quando pode remover (ex.: mais de um item). */
export function Bloco({ titulo, onRemover, rotuloRemover, children, className = '' }: {
  titulo: ReactNode; onRemover?: () => void; rotuloRemover: string; children: ReactNode; className?: string
}) {
  return (
    <div className={`bloco ${className}`.trim()} role="group" aria-label={typeof titulo === 'string' ? titulo : undefined}>
      <div className="blocotopo">
        <span className="blocotit">{titulo}</span>
        {onRemover && <Acao icone="excluir" perigo label={rotuloRemover} onClick={onRemover} />}
      </div>
      {children}
    </div>
  )
}

/** Botão "+ Adicionar ..." no fim de uma lista que cresce. */
export function Adicionar({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return <button type="button" className="addbtn" onClick={onClick} disabled={disabled}>{ICONES.mais}<span>{children}</span></button>
}
