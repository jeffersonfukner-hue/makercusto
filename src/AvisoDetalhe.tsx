import type { ReactNode } from 'react'

// Aviso curto que chama a atenção e abre a explicação ao clicar (26/12/2026). Fechado por padrão, para não pesar a tela.
export function AvisoDetalhe({ texto, children }: { texto: string; children: ReactNode }) {
  return (
    <details className="avisodet">
      <summary><span className="avisodet-icone" aria-hidden="true">!</span><span><b>Aviso:</b> {texto} <span className="avisodet-ver">Ver detalhes</span><span className="avisodet-ver fechar">Fechar</span></span></summary>
      <div className="avisodet-corpo">{children}</div>
    </details>
  )
}
