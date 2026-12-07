// Texto comprido em lista (07/12/2026: descrição do Pix ocupava a tela e a lista rolava para o lado).
// Mostra o resumo numa linha com "…"; um toque nos 3 pontinhos abre o texto todo.
import { useState } from 'react'

export function TextoLongo({ texto, resumo, max = 48 }: { texto: string; resumo?: string; max?: number }) {
  const [aberto, setAberto] = useState(false)
  const curto = resumo && resumo !== texto ? resumo : texto.length > max ? `${texto.slice(0, max).trimEnd()}` : texto
  if (curto === texto) return <span className="textolongo">{texto}</span>
  return (
    <span className={`textolongo${aberto ? ' aberto' : ''}`}>
      <span>{aberto ? texto : curto}</span>
      <button type="button" className="mais3" aria-expanded={aberto} aria-label={aberto ? 'Mostrar menos' : 'Mostrar o texto todo'} onClick={() => setAberto(!aberto)}>{aberto ? 'menos' : '…'}</button>
    </span>
  )
}
