import { DICAS, type Dica } from './dicas'

function Cartao({ d }: { d: Dica }) {
  return (
    <article className="card dica">
      <div className="dica-tags"><span className="tag">{d.categoria}</span>{d.ferramenta && <small>{d.ferramenta}</small>}</div>
      <h2>{d.titulo}</h2>
      <p>{d.resumo}</p>
      <details>
        <summary>Ver passo a passo</summary>
        <ol className="dica-passos">
          {d.passos.map((p, i) => (
            <li key={i}>
              <span>{p.texto}</span>
              {p.imagem && <figure><img src={`${import.meta.env.BASE_URL}${p.imagem}`} alt={p.legenda ?? ''} loading="lazy" />{p.legenda && <figcaption>{p.legenda}</figcaption>}</figure>}
            </li>
          ))}
        </ol>
        {d.aviso && <p className="aviso-dica">{d.aviso}</p>}
      </details>
    </article>
  )
}

export function Dicas() {
  return <div className="dicas">{DICAS.map((d) => <Cartao key={d.id} d={d} />)}</div>
}
