import { useEffect, useState, type ReactNode } from 'react'
import { Abas } from './Abas'
import { CONVITE_PADRAO, DICAS, TIPOS_DICA, buscarDicas, type Dica, type TipoDica } from './dicas'
import { cloud } from './supabase'
import { registrar } from './registro'
import { LINKS, TIPOS_LINK, type Link, type TipoLink } from './links'

type Filtro = 'todas' | TipoDica
type Situacao = 'todas' | 'a-testar' | 'publicadas'
/** Só o dono vê a situação e o botão. Sem banco configurado, não há situação (tudo aparece). */
export type Publicacao = { publicada: boolean; ocupado: boolean; onTrocar: () => void }

/** Convite para a calculadora no fim de cada dica (no app e na página pública). O texto acompanha o assunto da dica. */
export function ConviteCalculadora({ texto, href = '#/calculadora' }: { texto?: string; href?: string }) {
  return (
    <aside className="dica-convite">
      <p>{texto ?? CONVITE_PADRAO}</p>
      <a className="btn-convite" href={href}>Calcular grátis, sem cadastro</a>
    </aside>
  )
}

/** Prompt pronto para colar na IA. O que está entre [colchetes] aparece marcado: é o que a pessoa troca. */
/** `acao`: botão extra ao lado do Copiar (ex.: "Abrir no Claude" nos Anúncios). */
export function PromptDica({ texto, acao }: { texto: string; acao?: ReactNode }) {
  const [copiado, setCopiado] = useState(false)
  const copiar = () => { void navigator.clipboard?.writeText(texto).then(() => { setCopiado(true); setTimeout(() => setCopiado(false), 2000) }) }
  return (
    <div className="dica-prompt">
      <p className="dica-prompt-rotulo">Prompt para copiar <small>troque o que está marcado</small></p>
      <p className="dica-prompt-texto" data-prompt={texto}>{texto.split(/(\[[^\]]+\])/).map((t, i) => (i % 2 ? <mark key={i}>{t}</mark> : t))}</p>
      <span className="dica-prompt-acoes"><button type="button" className="dica-copiar" onClick={copiar} aria-live="polite">{copiado ? 'Copiado' : 'Copiar prompt'}</button>{acao}</span>
    </div>
  )
}

/** Card de configuração: checklist dos ajustes. As marcações não ficam salvas; o botão Limpar zera. */
/** `pagina`: na página pública da dica o título é o h1 e as imagens usam o caminho a partir da raiz do site. */
export function CardDica({ d, pub, hrefCalc, pagina }: { d: Dica; pub?: Publicacao; hrefCalc?: string; pagina?: boolean }) {
  const Titulo = pagina ? 'h1' : 'h2'
  useEffect(() => { if (pagina) registrar('dica_aberta') }, [pagina])
  const raiz = pagina ? '/' : import.meta.env.BASE_URL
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
        {d.caso && <span className="tag tag-caso">Caso real</span>}
        {d.variacoes.length === 1 ? <small>{v.fatiador}</small> : d.ferramenta && <small>{d.ferramenta}</small>}
        {pub && <span className={`dica-sit ${pub.publicada ? 'pub' : ''}`}>{pub.publicada ? 'Publicada' : 'A testar'}</span>}
      </div>
      <div className="dica-topo">
        <Titulo>{d.titulo}</Titulo>
        <span className="dica-cnt" aria-live="polite">{`${feitos.size} de ${total}`}</span>
      </div>
      {d.caso && (
        <div className="dica-caso">
          <p className="dica-caso-rotulo">Caso real</p>
          <p><b>O que aconteceu:</b> {d.caso.aconteceu}</p>
          {d.caso.pista && <p><b>A pista ignorada:</b> {d.caso.pista}</p>}
          <p><b>A causa:</b> {d.caso.causa}</p>
          <p className="dica-caso-resumo">{d.caso.resumo}</p>
        </div>
      )}
      {d.sintoma && !d.caso && <p className="dica-quando"><b>Sintoma:</b> {d.sintoma}</p>}
      <p className="dica-quando"><b>Quando usar:</b> {d.quando}</p>
      <div className="dica-barra" aria-hidden="true"><span style={{ width: `${total ? (feitos.size / total) * 100 : 0}%` }} /></div>
      {d.variacoes.length > 1 && (
        <div className="dica-var" role="group" aria-label={d.rotuloVariacao ?? 'Fatiador'}>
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
      {d.prompt && <PromptDica texto={d.prompt} />}
      {d.aviso && <p className="aviso-dica">{d.aviso}</p>}
      <ConviteCalculadora texto={d.convite} href={hrefCalc} />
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
              {d.prints.map((p) => <figure key={p.imagem}><img src={`${raiz}${p.imagem}`} alt={p.legenda} loading="lazy" /><figcaption>{p.legenda}</figcaption></figure>)}
            </div>
          </details>
        )}
        <span className="dica-botoes">
          {pub?.publicada && <a className="dica-limpar dica-pagina" href={`/dicas/${d.id}/`} target="_blank" rel="noopener">Página pública</a>}
          {pub && <button type="button" className="dica-limpar" disabled={pub.ocupado} onClick={pub.onTrocar}>{pub.publicada ? 'Tirar do ar' : 'Publicar'}</button>}
          <button type="button" className="dica-limpar" onClick={() => setFeitos(new Set())}>Limpar</button>
        </span>
      </div>
    </article>
  )
}

/** Quais dicas aparecem: o dono vê todas; o público só as publicadas. Sem banco (uso local), todas. */
export function dicasVisiveis<T extends { id: string }>(lista: T[], publicadas: Set<string> | null, dono: boolean, situacao: Situacao = 'todas'): T[] {
  if (!publicadas) return lista
  if (!dono) return lista.filter((d) => publicadas.has(d.id))
  if (situacao === 'publicadas') return lista.filter((d) => publicadas.has(d.id))
  if (situacao === 'a-testar') return lista.filter((d) => !publicadas.has(d.id))
  return lista
}

/** Card de site útil. O dono vê a situação, o aviso de afiliado e o botão de publicar. */
export function CardLink({ l, pub }: { l: Link; pub?: Publicacao }) {
  return (
    <article className="card dica dica-link">
      <div className="dica-tags">
        <span className="tag">{l.tipo}</span>
        <small>{l.preco}</small>
        {l.destaque && <span className="dica-sit pub">{l.destaque}</span>}
        {pub && <span className={`dica-sit ${pub.publicada ? 'pub' : ''}`}>{pub.publicada ? 'Publicada' : 'A testar'}</span>}
      </div>
      <h2><a href={l.url} target="_blank" rel="noopener noreferrer">{l.nome}</a></h2>
      <p className="dica-quando">{l.oQueFaz}</p>
      {pub && l.afiliado && <p className="aviso-dica">Só você vê: {l.afiliado} Cadastre-se e me mande o seu link antes de publicar.</p>}
      <div className="dica-acoes">
        <a className="dica-abrir" href={l.url} target="_blank" rel="noopener noreferrer">{l.tipo === 'Fatiadores' ? 'Ir para o download' : 'Abrir o site'}</a>
        {pub && <span className="dica-botoes"><button type="button" className="dica-limpar" disabled={pub.ocupado} onClick={pub.onTrocar}>{pub.publicada ? 'Tirar do ar' : 'Publicar'}</button></span>}
      </div>
    </article>
  )
}

type Modo = 'dicas' | 'links'

export function Dicas({ dono = false, inicial }: { dono?: boolean; inicial?: string[] }) {
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [q, setQ] = useState('')
  const [situacao, setSituacao] = useState<Situacao>('todas')
  const [publicadas, setPublicadas] = useState<Set<string> | null>(inicial ? new Set(inicial) : null)
  const [carregando, setCarregando] = useState(!!cloud && !inicial)
  const [ocupado, setOcupado] = useState('')
  const [msg, setMsg] = useState('')
  const [modo, setModo] = useState<Modo>('dicas')
  const [filtroLink, setFiltroLink] = useState<'todas' | TipoLink>('todas')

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
  const mostraSituacao = dono && !!publicadas
  const pubDe = (id: string): Publicacao | undefined =>
    mostraSituacao ? { publicada: publicadas!.has(id), ocupado: ocupado === id, onTrocar: () => void trocar(id) } : undefined
  const todos = [...DICAS, ...LINKS]
  const nPub = publicadas ? todos.filter((d) => publicadas.has(d.id)).length : 0

  const baseD = dicasVisiveis(DICAS, publicadas, dono, situacao)
  const baseL = dicasVisiveis(LINKS, publicadas, dono, situacao)
  if (!dicasVisiveis(DICAS, publicadas, dono).length && !dicasVisiveis(LINKS, publicadas, dono).length && !mostraSituacao)
    return <p className="note">As primeiras dicas estão em teste. Volte em breve.</p>

  const usados = TIPOS_DICA.filter((t) => baseD.some((d) => d.tipo === t))
  const ativa: Filtro = filtro === 'todas' || usados.includes(filtro) ? filtro : 'todas'
  const lista = buscarDicas(ativa === 'todas' ? baseD : baseD.filter((d) => d.tipo === ativa), q)
  const usadosL = TIPOS_LINK.filter((t) => baseL.some((l) => l.tipo === t))
  const ativaL = filtroLink === 'todas' || usadosL.includes(filtroLink) ? filtroLink : 'todas'
  const termo = q.trim().toLowerCase()
  const listaL = (ativaL === 'todas' ? baseL : baseL.filter((l) => l.tipo === ativaL))
    .filter((l) => !termo || `${l.nome} ${l.tipo} ${l.oQueFaz}`.toLowerCase().includes(termo))

  return (
    <>
      {mostraSituacao && (
        <div className="dica-dono">
          <p className="note">Só você vê esta barra. {nPub} de {todos.length} itens publicados (dicas e sites); os outros ficam só para você até serem testados.</p>
          <div className="dica-var" role="group" aria-label="Situação">
            {([['todas', 'Todas'], ['a-testar', 'A testar'], ['publicadas', 'Publicadas']] as const).map(([k, t]) =>
              <button type="button" key={k} aria-pressed={situacao === k} onClick={() => setSituacao(k)}>{t}</button>)}
          </div>
        </div>
      )}
      {msg && <p className="aviso-dica" role="alert">{msg}</p>}
      <div className="dica-var dica-modo" role="group" aria-label="Mostrar">
        <button type="button" aria-pressed={modo === 'dicas'} onClick={() => setModo('dicas')}>{`Dicas (${baseD.length})`}</button>
        <button type="button" aria-pressed={modo === 'links'} onClick={() => setModo('links')}>{`Sites úteis (${baseL.length})`}</button>
      </div>
      <input type="search" className="pendsearch dica-busca" placeholder={modo === 'dicas' ? 'Buscar: fios, warping, plug, ímã...' : 'Buscar: Orca, STL, litofania, fundo, IA...'} value={q} onChange={(e) => setQ(e.target.value)} aria-label={modo === 'dicas' ? 'Buscar dica' : 'Buscar site'} />
      {modo === 'dicas' ? (
        <>
          <Abas<Filtro> rolar rotulo="Tipo de dica" ativa={ativa} onChange={setFiltro}
            abas={[{ chave: 'todas', titulo: 'Todas', contagem: baseD.length }, ...usados.map((t) => ({ chave: t, titulo: t, contagem: baseD.filter((d) => d.tipo === t).length }))]} />
          <div className="dicas" role="tabpanel" id={`painel-${ativa}`} aria-labelledby={`tab-${ativa}`}>
            {lista.map((d) => <CardDica key={d.id} d={d} pub={pubDe(d.id)} />)}
            {!lista.length && <p className="note">{q.trim() ? `Nenhuma dica com "${q}". Tente outra palavra.` : 'Nenhuma dica aqui ainda.'}</p>}
          </div>
        </>
      ) : (
        <>
          <p className="note">Downloads oficiais dos fatiadores e sites gratuitos (ou com plano grátis) que ajudam no dia a dia: consertar arquivo, achar modelo, fazer litofania e foto para vender.</p>
          <Abas<'todas' | TipoLink> rolar rotulo="Tipo de site" ativa={ativaL} onChange={setFiltroLink}
            abas={[{ chave: 'todas', titulo: 'Todos', contagem: baseL.length }, ...usadosL.map((t) => ({ chave: t, titulo: t, contagem: baseL.filter((l) => l.tipo === t).length }))]} />
          <div className="dicas" role="tabpanel" id={`painel-${ativaL}`} aria-labelledby={`tab-${ativaL}`}>
            {listaL.map((l) => <CardLink key={l.id} l={l} pub={pubDe(l.id)} />)}
            {!listaL.length && <p className="note">{q.trim() ? `Nenhum site com "${q}".` : 'Nenhum site aqui ainda.'}</p>}
          </div>
        </>
      )}
    </>
  )
}
