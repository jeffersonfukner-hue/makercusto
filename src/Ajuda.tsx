// Mais > Ajuda: perguntas e respostas do app (07/12/2026, pedido do dono). Conteúdo em docs/AJUDA.md.
// Link direto para uma pergunta: #/ajuda?p=<id> (ex.: linkAjuda('Importei o extrato errado...')).
import { Fragment, useEffect, useMemo, useState } from 'react'
import md from '../docs/AJUDA.md?raw'
import { buscarFaq, idPergunta, parseFaq, pedacos, type Bloco } from './domain/faq'

export const FAQ = parseFaq(md)
export const linkAjuda = (pergunta: string) => `#/ajuda?p=${idPergunta(pergunta)}`

const Texto = ({ t }: { t: string }) => <>{pedacos(t).map((x, i) => (x.forte ? <strong key={i}>{x.texto}</strong> : <Fragment key={i}>{x.texto}</Fragment>))}</>
const Resposta = ({ blocos }: { blocos: Bloco[] }) => <>{blocos.map((b, i) => (b.tipo === 'p' ? <p key={i}><Texto t={b.texto} /></p> : <ul key={i}>{b.itens.map((x, j) => <li key={j}><Texto t={x} /></li>)}</ul>))}</>

export function Ajuda() {
  const alvo = new URLSearchParams(location.hash.split('?')[1] ?? '').get('p') ?? ''
  const [busca, setBusca] = useState('')
  const lista = useMemo(() => buscarFaq(FAQ, busca), [busca])
  useEffect(() => { if (alvo) document.getElementById(`faq-${alvo}`)?.scrollIntoView({ block: 'start' }) }, [alvo])
  return (
    <section className="card2 ajudafaq">
      <label className="lab" htmlFor="faq-busca">Buscar uma dúvida</label>
      <input id="faq-busca" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Ex.: desfazer importação" />
      {lista.length ? lista.map((a) => (
        <div key={a.titulo}>
          <h2>{a.titulo}</h2>
          {a.perguntas.map((p) => (
            <details key={p.id} id={`faq-${p.id}`} open={p.id === alvo || (!!busca && lista.reduce((t, x) => t + x.perguntas.length, 0) <= 3)}>
              <summary>{p.pergunta}</summary>
              <Resposta blocos={p.resposta} />
            </details>
          ))}
        </div>
      )) : <p className="note">Nada encontrado. Tente outra palavra.</p>}
    </section>
  )
}
