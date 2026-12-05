import { useEffect, useState } from 'react'
import { Abas } from './Abas'
import { DICAS, TIPOS_DICA, buscarDicas, type Dica, type TipoDica } from './dicas'
import { cloud } from './supabase'

type Filtro = 'todas' | TipoDica
type Situacao = 'todas' | 'a-testar' | 'publicadas'
/** Só o dono vê a situação e o botão. Sem banco configurado, não há situação (tudo aparece). */
export type Publicacao = { publicada: boolean; ocupado: boolean; onTrocar: () => void }

/** Card de configuração: checklist dos ajustes. As marcações não ficam salvas; o botão Limpar zera. */
export function CardDica({ d, pub }: { d: Dica; pub?: Publicacao }) {
  const [vi, setVi] = useState(0)
  const [feitos, setFeitos] = useState<Set<number>>(new Set())
  const v = d.variacoes[vi] ?? d.variacoes[0]
  const total = v.ajustes.length
  const troca = (i: number) => setFeitos((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n })
  const mudaVariacao = (i: number) => { setVi(i); setFeitos(new Set()) }
  return (
    <article className="card dica">
      <div className="dica-tags">
        <span className="tag">{d.tipo}</span>
        {d.variacoes.length === 1 && <small>{v.fatiador}</small>}
        {pub && <span className={`dica-sit ${pub.publicada ? 'pub' : ''}`}>{pub.publicada ? 'Publicada' : 'A testar'}</span>}
      </div>
      <div className="dica-topo">
        <h2>{d.titulo}</h2>
        <span className="dica-cnt" aria-live="polite">{`${feitos.size} de ${total}`}</span>
      </div>
      {d.sintoma && <p className="dica-quando"><b>Sintoma:</b> {d.sintoma}</p>}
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
        <span className="dica-botoes">
          {pub && <button type="button" className="dica-limpar" disabled={pub.ocupado} onClick={pub.onTrocar}>{pub.publicada ? 'Tirar do ar' : 'Publicar'}</button>}
          <button type="button" className="dica-limpar" onClick={() => setFeitos(new Set())}>Limpar</button>
        </span>
      </div>
    </article>
  )
}

/** Quais dicas aparecem: o dono vê todas; o público só as publicadas. Sem banco (uso local), todas. */
export function dicasVisiveis(lista: Dica[], publicadas: Set<string> | null, dono: boolean, situacao: Situacao = 'todas'): Dica[] {
  if (!publicadas) return lista
  if (!dono) return lista.filter((d) => publicadas.has(d.id))
  if (situacao === 'publicadas') return lista.filter((d) => publicadas.has(d.id))
  if (situacao === 'a-testar') return lista.filter((d) => !publicadas.has(d.id))
  return lista
}

export function Dicas({ dono = false, inicial }: { dono?: boolean; inicial?: string[] }) {
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [q, setQ] = useState('')
  const [situacao, setSituacao] = useState<Situacao>('todas')
  const [publicadas, setPublicadas] = useState<Set<string> | null>(inicial ? new Set(inicial) : null)
  const [carregando, setCarregando] = useState(!!cloud && !inicial)
  const [ocupado, setOcupado] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    if (!cloud || inicial) return
    let vivo = true
    cloud.dicas.publicadas()
      .then((ids) => { if (vivo) setPublicadas(new Set(ids)) })
      .catch((e: Error) => { if (vivo) { setPublicadas(new Set()); setMsg(e.message) } })
      .finally(() => { if (vivo) setCarregando(false) })
    return () => { vivo = false }
  }, [inicial])

  const trocar = async (id: string) => {
    if (!cloud || !publicadas) return
    const publicar = !publicadas.has(id)
    setOcupado(id); setMsg('')
    try {
      await cloud.dicas.publicar(id, publicar)
      setPublicadas((s) => { const n = new Set(s); if (publicar) n.add(id); else n.delete(id); return n })
    } catch (e) { setMsg((e as Error).message) } finally { setOcupado('') }
  }

  if (carregando) return <p className="note">Carregando as dicas...</p>
  const base = dicasVisiveis(DICAS, publicadas, dono, situacao)
  const usados = TIPOS_DICA.filter((t) => base.some((d) => d.tipo === t))
  const ativa: Filtro = filtro === 'todas' || usados.includes(filtro) ? filtro : 'todas'
  const lista = buscarDicas(ativa === 'todas' ? base : base.filter((d) => d.tipo === ativa), q)
  const mostraSituacao = dono && !!publicadas
  const nPub = publicadas ? DICAS.filter((d) => publicadas.has(d.id)).length : 0

  if (!base.length && !mostraSituacao) return <p className="note">As primeiras dicas estão em teste. Volte em breve.</p>
  return (
    <>
      {mostraSituacao && (
        <div className="dica-dono">
          <p className="note">Só você vê esta barra. {nPub} de {DICAS.length} dicas publicadas; as outras ficam só para você até serem testadas.</p>
          <div className="dica-var" role="group" aria-label="Situação">
            {([['todas', 'Todas'], ['a-testar', 'A testar'], ['publicadas', 'Publicadas']] as const).map(([k, t]) =>
              <button type="button" key={k} aria-pressed={situacao === k} onClick={() => setSituacao(k)}>{t}</button>)}
          </div>
        </div>
      )}
      {msg && <p className="aviso-dica" role="alert">{msg}</p>}
      <input type="search" className="pendsearch dica-busca" placeholder="Buscar: fios, warping, plug, ímã..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar dica" />
      <Abas<Filtro> rotulo="Tipo de dica" ativa={ativa} onChange={setFiltro}
        abas={[{ chave: 'todas', titulo: 'Todas', contagem: base.length }, ...usados.map((t) => ({ chave: t, titulo: t, contagem: base.filter((d) => d.tipo === t).length }))]} />
      <div className="dicas" role="tabpanel" id={`painel-${ativa}`} aria-labelledby={`tab-${ativa}`}>
        {lista.map((d) => (
          <CardDica key={d.id} d={d} pub={mostraSituacao ? { publicada: publicadas!.has(d.id), ocupado: ocupado === d.id, onTrocar: () => void trocar(d.id) } : undefined} />
        ))}
        {!lista.length && <p className="note">Nenhuma dica com "{q}". Tente outra palavra.</p>}
      </div>
    </>
  )
}
