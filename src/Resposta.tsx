import { useState, type ReactNode } from 'react'

/** Cartão de resposta do Painel: pergunta pequena, resposta grande e um botão "Ver detalhes" que abre a explicação. */
export function Resposta({ pergunta, resposta, sub, alerta, children }: { pergunta: string; resposta: string; sub?: ReactNode; alerta?: boolean; children?: ReactNode }) {
  const [aberto, setAberto] = useState(false)
  return (
    <article className="resposta">
      <small>{pergunta}</small>
      <strong className={alerta ? 'loss' : undefined}>{resposta}</strong>
      {sub && <span className="sub">{sub}</span>}
      {children && (
        <>
          <button type="button" className="linkish" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>{aberto ? 'Ocultar detalhes' : 'Ver detalhes'}</button>
          {aberto && <div className="detalhe">{children}</div>}
        </>
      )}
    </article>
  )
}
