import type { ReactNode } from 'react'

export interface Aba<K extends string> { chave: K; titulo: string; contagem?: number; pendente?: boolean; selo?: string }

/** Barra de abas única do app (Calculadora, Produto, Financeiro...). Cada aba controla o painel `painel-<chave>`; `extra` fica à direita (ex.: a lupa). */
/** `rolar`: no celular as abas ficam numa linha só, com rolagem para o lado (para listas com muitas abas, como Dicas). */
export function Abas<K extends string>({ abas, ativa, onChange, rotulo, extra, rolar }: {
  abas: Aba<K>[]; ativa: K; onChange: (k: K) => void; rotulo: string; extra?: ReactNode; rolar?: boolean
}) {
  return (
    <div className={rolar ? 'tabs rolar' : 'tabs'} role="tablist" aria-label={rotulo}>
      {abas.map((a) => (
        <button type="button" role="tab" key={a.chave} id={`tab-${a.chave}`} aria-selected={ativa === a.chave} aria-controls={`painel-${a.chave}`}
          className={ativa === a.chave ? 'on' : ''} onClick={() => onChange(a.chave)}>
          {a.titulo}{a.selo && <span className="tag mais">{a.selo}</span>}{!!a.contagem && a.contagem > 0 && <span className="cnt">{a.contagem}</span>}
          {a.pendente && <span className="dot" title="Falta preencher" aria-label="falta preencher" />}
        </button>
      ))}
      {extra}
    </div>
  )
}
