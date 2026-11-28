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
export function Cabecalho({ titulo, abrirAba }: { titulo: string; abrirAba?: (t: string) => void }) {
  return <header className="top"><h1>{titulo}</h1><BuscaCampo abrirAba={abrirAba} /></header>
}
