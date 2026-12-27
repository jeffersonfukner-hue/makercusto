// Peças da ficha no layout novo (10/12/2026, quadro "navegação simplificada"): um lugar só para o topo, os cartões de resumo,
// os blocos e o painel "Espiar". Usadas nas fichas de Produto, Pedido e Cliente: mudou aqui, muda nas três.
import type { ReactNode } from 'react'
import { Info } from './Campos'
import { Modal } from './Janela'

export type Sinal = 'bom' | 'atencao' | 'ruim' | ''

export function FichaTopo({ titulo, sub, selo }: { titulo: ReactNode; sub?: ReactNode; selo?: ReactNode }) {
  return (
    <header className="fp-topo">
      <div><h2>{titulo}</h2>{sub && <p>{sub}</p>}</div>
      {selo && (typeof selo === 'string' ? <span className="fp-selo">{selo}</span> : selo)}
    </header>
  )
}

export interface Cartao { rotulo: string; valor: ReactNode; sub?: ReactNode; info?: string; sinal?: Sinal }
export function CartoesResumo({ itens }: { itens: Cartao[] }) {
  return (
    <div className={`fp-resumo n${itens.length}`}>
      {itens.map((c) => (
        <div key={c.rotulo} className={c.sinal ? `fp-sinal ${c.sinal}` : undefined}>
          <span>{c.rotulo}{c.info && <Info label={c.rotulo} text={c.info} />}</span>
          <strong>{c.valor}</strong>
          {c.sub && <small>{c.sub}</small>}
        </div>
      ))}
    </div>
  )
}

export function BlocoFicha({ titulo, nota, children }: { titulo: string; nota?: string; children: ReactNode }) {
  return (
    <section className="fp-bloco">
      <h3>{titulo}</h3>
      {nota && <p className="note">{nota}</p>}
      {children}
    </section>
  )
}

/** Painel por cima da ficha: à direita no computador, de baixo no celular. Ao fechar, a pessoa continua onde estava. */
export function PainelEspiar({ titulo, sub, onFechar, children, fechar = 'Fechar e voltar à ficha', foco = 'button' }: { titulo: string; sub?: string; onFechar: () => void; children: ReactNode; fechar?: string; foco?: string }) {
  return (
    <Modal titulo={titulo} onClose={onFechar} className="espiar" foco={foco}>
      {sub && <p className="note">{sub}</p>}
      {children}
      <button type="button" onClick={onFechar}>{fechar}</button>
    </Modal>
  )
}
