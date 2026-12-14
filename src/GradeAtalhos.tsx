import type { ReactNode } from 'react'

// Botões grandes de "o que você quer fazer?" (Início, Personalizador e o que vier). Um componente só: mudou aqui, muda em todos.
export interface Atalho { nome: string; sub: string; icone: ReactNode; href: string; antes?: () => void; destaque?: boolean; selo?: string }

export function GradeAtalhos({ itens }: { itens: Atalho[] }) {
  return (
    <div className="grade-atalhos">
      {itens.map((a) => (
        <a key={a.nome} href={a.href} className={a.destaque ? 'destaque' : undefined} onClick={a.antes}>
          {a.icone}<span><strong>{a.nome}{a.selo && <span className="tag selo">{a.selo}</span>}</strong><small>{a.sub}</small></span>
        </a>
      ))}
    </div>
  )
}
