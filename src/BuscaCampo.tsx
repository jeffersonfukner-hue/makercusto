import { Info } from './Campos'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { BotaoIcone, ICONES } from './Icones'
import { irParaCampo, Pendencias, useAtalhoBusca } from './Pendencias'

/** Lupa de busca de campo (Ctrl+K): digita o nome, o campo pisca e já fica selecionado. A mesma em todas as telas. */
export function BuscaCampo({ abrirAba }: { abrirAba?: (t: string) => void }) {
  const [aberta, setAberta] = useState(false)
  useAtalhoBusca(() => setAberta(true))
  return (
    <>
      <span className="topact"><BotaoIcone icone={ICONES.lupa} label="Buscar campo (Ctrl+K)" onClick={() => setAberta(true)} /></span>
      {aberta && <Pendencias startSearch onClose={() => setAberta(false)} onGo={(it) => { setAberta(false); irParaCampo(it.el, abrirAba) }} fill={{ count: 0, filaments: [], apply: () => {} }} />}
    </>
  )
}

/** Título de tela com a lupa de busca à direita. */
/** Cabeçalho padrão das telas: título, explicação no "i" (nada de parágrafo ocupando a tela), subtítulo curto opcional,
 *  botões de ação e a busca de campo. Pedido do dono em 30/11/2026: explicações ficam nos tooltips. */
export function Cabecalho({ titulo, abrirAba, ajuda, sub, acoes, semBusca }: { titulo: string; abrirAba?: (t: string) => void; ajuda?: string; sub?: ReactNode; acoes?: ReactNode; semBusca?: boolean }) {
  return (
    <header className="top cabecalho">
      <div className="titulo"><h1>{titulo}{ajuda && <Info label={titulo} text={ajuda} />}</h1>{sub && <span className="sub">{sub}</span>}</div>
      {acoes && <div className="acoestopo">{acoes}</div>}
      {!semBusca && <BuscaCampo abrirAba={abrirAba} />}
    </header>
  )
}
