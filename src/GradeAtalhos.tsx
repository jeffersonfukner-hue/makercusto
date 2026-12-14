import type { ReactNode } from 'react'

// Botões grandes de "o que você quer fazer?" (Início, Personalizador e o que vier). Um componente só: mudou aqui, muda em todos.
// destaque: o atalho principal (fundo cheio). largo: ocupa a linha toda, com borda e fundo suaves (novidade que merece aparecer).
export interface Atalho { nome: string; sub: string; icone: ReactNode; href: string; antes?: () => void; destaque?: boolean; largo?: boolean; selo?: string }

export function GradeAtalhos({ itens }: { itens: Atalho[] }) {
  return (
    <div className="grade-atalhos">
      {itens.map((a) => (
        <a key={a.nome} href={a.href} className={[a.destaque && 'destaque', a.largo && 'largo'].filter(Boolean).join(' ') || undefined} onClick={a.antes}>
          {a.icone}<span><strong>{a.nome}{a.selo && <span className="tag selo">{a.selo}</span>}</strong><small>{a.sub}</small></span>
        </a>
      ))}
    </div>
  )
}
