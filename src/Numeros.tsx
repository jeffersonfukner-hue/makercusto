import type { ReactNode } from 'react'

/** Faixa de números no topo de uma tela (ex.: pedidos em aberto, a receber). O mesmo desenho em todas as telas. */
export function Numeros({ itens }: { itens: { valor: ReactNode; rotulo: string; ruim?: boolean }[] }) {
  return (
    <section className="card2 numeros" aria-live="polite">
      {itens.map((i) => <div key={i.rotulo} className={i.ruim ? 'ruim' : ''}><strong>{i.valor}</strong><small>{i.rotulo}</small></div>)}
    </section>
  )
}
