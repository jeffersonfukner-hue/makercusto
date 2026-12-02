import { useState } from 'react'
import { Abas } from './Abas'
import { DICAS, TIPOS_DICA, type Dica, type TipoDica } from './dicas'

type Filtro = 'todas' | TipoDica

/** Card de configuração: checklist dos ajustes. As marcações não ficam salvas; o botão Limpar zera. */
export function CardDica({ d }: { d: Dica }) {
  const [vi, setVi] = useState(0)
  const [feitos, setFeitos] = useState<Set<number>>(new Set())
  const v = d.variacoes[vi] ?? d.variacoes[0]
  const total = v.ajustes.length
  const troca = (i: number) => setFeitos((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n })
  const mudaVariacao = (i: number) => { setVi(i); setFeitos(new Set()) }
  return (
    <article className="card dica">
      <div className="dica-tags"><span className="tag">{d.tipo}</span>{d.variacoes.length === 1 && <small>{v.fatiador}</small>}</div>
      <div className="dica-topo">
        <h2>{d.titulo}</h2>
        <span className="dica-cnt" aria-live="polite">{`${feitos.size} de ${total}`}</span>
      </div>
      <p className="dica-quando"><b>Quando usar:</b> {d.quando}</p>
      <div className="dica-barra" aria-hidden="true"><span style={{ width: `${total ? (feitos.size / total) * 100 : 0}%` }} /></div>
      {d.variacoes.length > 1 && (
        <div className="dica-var" role="group" aria-label="Fatiador">
          {d.variacoes.map((x, i) => <button type="button" key={x.fatiador} aria-pressed={i === vi} onClick={() => mudaVariacao(i)}>{x.fatiador}</button>)}
        </div>
      )}
      <ul className="dica-lista">
        {v.ajustes.map((a, i) => (
          <li key={a.campo} className={feitos.has(i) ? 'ok' : ''}>
            <label>
              <input type="checkbox" checked={feitos.has(i)} onChange={() => troca(i)} />
              <span className="dica-campo"><span className="nm">{a.campo}{a.opcional && <small> (opcional)</small>}</span><small>{a.onde}</small></span>
              <code className="dica-valor">{a.valor}</code>
            </label>
          </li>
        ))}
      </ul>
      {d.aviso && <p className="aviso-dica">{d.aviso}</p>}
      <div className="dica-acoes">
        {d.porque && <details><summary>Ver por quê</summary><p>{d.porque}</p></details>}
        {!!d.duvidas?.length && (
          <details>
            <summary>Dúvidas comuns</summary>
            <dl className="dica-duvidas">
              {d.duvidas.map((q) => <div key={q.pergunta}><dt>{q.pergunta}</dt><dd>{q.resposta}</dd></div>)}
            </dl>
          </details>
        )}
        {!!d.prints?.length && (
          <details>
            <summary>Ver prints</summary>
            <div className="dica-prints">
              {d.prints.map((p) => <figure key={p.imagem}><img src={`${import.meta.env.BASE_URL}${p.imagem}`} alt={p.legenda} loading="lazy" /><figcaption>{p.legenda}</figcaption></figure>)}
            </div>
          </details>
        )}
        <button type="button" className="dica-limpar" onClick={() => setFeitos(new Set())}>Limpar</button>
      </div>
    </article>
  )
}

export function Dicas() {
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const usados = TIPOS_DICA.filter((t) => DICAS.some((d) => d.tipo === t))
  const lista = filtro === 'todas' ? DICAS : DICAS.filter((d) => d.tipo === filtro)
  return (
    <>
      <Abas<Filtro> rotulo="Tipo de dica" ativa={filtro} onChange={setFiltro}
        abas={[{ chave: 'todas', titulo: 'Todas', contagem: DICAS.length }, ...usados.map((t) => ({ chave: t, titulo: t, contagem: DICAS.filter((d) => d.tipo === t).length }))]} />
      <div className="dicas" role="tabpanel" id={`painel-${filtro}`} aria-labelledby={`tab-${filtro}`}>
        {lista.map((d) => <CardDica key={d.id} d={d} />)}
      </div>
    </>
  )
}
