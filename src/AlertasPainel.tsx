// Alertas do Painel em uma faixa compacta (08/12/2026, pedido do dono: as listas ocupavam o topo e empurravam as abas para baixo).
// Cada alerta é um cartão pequeno com o número e um resumo; um toque abre a lista dele logo abaixo (um por vez).
import { useState, type ReactNode } from 'react'

export interface Alerta { chave: string; titulo: string; numero: number; resumo: string; ruim: boolean; conteudo: ReactNode }

export function AlertasPainel({ alertas }: { alertas: (Alerta | null)[] }) {
  const lista = alertas.filter((a): a is Alerta => !!a)
  const [aberto, setAberto] = useState<string | null>(null)
  if (!lista.length) return null
  const atual = lista.find((a) => a.chave === aberto) ?? null
  return (
    <section className="alertaspainel" aria-label="Alertas">
      <div className="alertas-faixa">
        {lista.map((a) => (
          <button key={a.chave} type="button" className={`alerta${a.ruim ? ' ruim' : ''}`} aria-expanded={aberto === a.chave} aria-controls="alerta-detalhe"
            onClick={() => setAberto(aberto === a.chave ? null : a.chave)}>
            <span className="alerta-topo"><strong>{a.numero}</strong><span>{a.titulo}</span></span>
            <small>{a.resumo}</small>
          </button>
        ))}
      </div>
      {atual && <div id="alerta-detalhe" className="card2 alerta-detalhe" role="region" aria-label={atual.titulo}>{atual.conteudo}</div>}
    </section>
  )
}
