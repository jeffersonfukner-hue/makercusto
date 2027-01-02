import { useEffect, useState, type ReactNode } from 'react'
import { Abas } from './Abas'
import { CONVITE_PADRAO, DICAS, TIPOS_DICA, agruparAjustes, buscarDicas, idAba, temArtigo, temOpcoes, type Ajuste, type Dica, type TipoDica, type Variacao } from './dicas'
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

/** Caso real contado antes do checklist (no card e no artigo). */
function CasoDica({ caso }: { caso: NonNullable<Dica['caso']> }) {
  return (
    <div className="dica-caso">
      <p className="dica-caso-rotulo">Caso real</p>
      <p><b>O que aconteceu:</b> {caso.aconteceu}</p>
      {caso.pista && <p><b>A pista ignorada:</b> {caso.pista}</p>}
      <p><b>A causa:</b> {caso.causa}</p>
      <p className="dica-caso-resumo">{caso.resumo}</p>
    </div>
  )
}

export const AVISO_ABAS = 'Aparecem só as abas do fatiador que mudam nesta dica. O que não está aqui, deixe como está no seu perfil.'

/** Card de configuração: checklist dos ajustes. As marcações não ficam salvas; o botão Limpar zera. */
/** `pagina`: na página pública da dica o título é o h1 e as imagens usam o caminho a partir da raiz do site. */
/** `opcao`: no artigo com várias opções, o checklist de uma só (o índice da variação), sem os botões de troca. */
/** `checklist`: o card vira o checklist resumido dentro do artigo (título h2, sem o que o artigo já explica). */
export function CardDica({ d, pub, hrefCalc, pagina, checklist, opcao }: { d: Dica; pub?: Publicacao; hrefCalc?: string; pagina?: boolean; checklist?: boolean; opcao?: number }) {
  const Titulo = pagina && !checklist ? 'h1' : 'h2'
  useEffect(() => { if (pagina && !checklist) registrar('dica_aberta') }, [pagina, checklist])
  const raiz = pagina ? '/' : import.meta.env.BASE_URL
  const [vi, setVi] = useState(opcao ?? 0)
  const [feitos, setFeitos] = useState<Set<number>>(new Set())
  const v = d.variacoes[vi] ?? d.variacoes[0]
  const total = v.ajustes.length
  const imagens = [...(d.fotos ?? []), ...(d.prints ?? [])]
  const grupos = agruparAjustes(v.ajustes)
  const troca = (i: number) => setFeitos((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n })
  const mudaVariacao = (i: number) => { setVi(i); setFeitos(new Set()) }
  const linha = (a: Ajuste, i: number) => (
    <li key={a.campo} className={feitos.has(i) ? 'ok' : ''}>
      <label>
        <input type="checkbox" checked={feitos.has(i)} onChange={() => troca(i)} />
        <span className="dica-campo"><span className="nm">{a.campo}{a.opcional && <small> (opcional)</small>}</span><small>{a.onde}</small></span>
        <code className="dica-valor">{a.valor}</code>
      </label>
    </li>
  )
  return (
    <article className={`card dica${checklist ? ' dica-resumo' : ''}`} id={checklist && opcao === undefined ? 'checklist' : undefined}>
      {!checklist && (
        <div className="dica-tags">
          <span className="tag">{d.tipo}</span>
          {d.caso && <span className="tag tag-caso">Caso real</span>}
          {d.variacoes.length === 1 ? <small>{v.fatiador}</small> : d.ferramenta && <small>{d.ferramenta}</small>}
          {pub && <span className={`dica-sit ${pub.publicada ? 'pub' : ''}`}>{pub.publicada ? 'Publicada' : 'A testar'}</span>}
        </div>
      )}
      <div className="dica-topo">
        {opcao !== undefined ? <h3>{`Checklist: ${v.fatiador}`}</h3> : <Titulo>{checklist ? `Checklist: ${d.titulo}` : d.titulo}</Titulo>}
        <span className="dica-cnt" aria-live="polite">{`${feitos.size} de ${total}`}</span>
      </div>
      {!checklist && d.caso && <CasoDica caso={d.caso} />}
      {!checklist && d.sintoma && !d.caso && <p className="dica-quando"><b>Sintoma:</b> {d.sintoma}</p>}
      {!checklist && <p className="dica-quando"><b>Quando usar:</b> {d.quando}</p>}
      <div className="dica-barra" aria-hidden="true"><span style={{ width: `${total ? (feitos.size / total) * 100 : 0}%` }} /></div>
      {d.variacoes.length > 1 && opcao === undefined && (
        <div className="dica-var" role="group" aria-label={d.rotuloVariacao ?? 'Fatiador'}>
          {d.variacoes.map((x, i) => <button type="button" key={x.fatiador} aria-pressed={i === vi} onClick={() => mudaVariacao(i)}>{x.fatiador}</button>)}
        </div>
      )}
      {grupos ? (
        <>
          <p className="dica-so-abas">{AVISO_ABAS}</p>
          {grupos.map((g) => (
            <div className="dica-grupo" key={g.aba}>
              <p className="dica-grupo-nome"><span>{g.aba}</span><small className="dica-grupo-cnt">{`${g.itens.filter((x) => feitos.has(x.i)).length} de ${g.itens.length}`}</small></p>
              <ul className="dica-lista">{g.itens.map(({ a, i }) => linha(a, i))}</ul>
            </div>
          ))}
        </>
      ) : (
        <ul className="dica-lista">{v.ajustes.map((a, i) => linha(a, i))}</ul>
      )}
      {!checklist && d.prompt && <PromptDica texto={d.prompt} />}
      {!checklist && d.aviso && <p className="aviso-dica">{d.aviso}</p>}
      {!checklist && <ConviteCalculadora texto={d.convite} href={hrefCalc} />}
      <div className="dica-acoes">
        {!checklist && temArtigo(d) && !temOpcoes(d) && (
          <details>
            <summary>Explicação de cada ajuste</summary>
            <ExplicacaoAjustes d={d} v={v} nivel={3} />
          </details>
        )}
        {!checklist && d.porque && <details><summary>Ver por quê</summary><p>{d.porque}</p></details>}
        {!checklist && !!d.duvidas?.length && (
          <details>
            <summary>Dúvidas comuns</summary>
            <dl className="dica-duvidas">
              {d.duvidas.map((q) => <div key={q.pergunta}><dt>{q.pergunta}</dt><dd>{q.resposta}</dd></div>)}
            </dl>
          </details>
        )}
        {!checklist && !!imagens.length && (
          <details>
            <summary>{d.fotos ? 'Ver fotos' : 'Ver prints'}</summary>
            <div className="dica-prints">
              {imagens.map((p) => <figure key={p.imagem}><img src={`${raiz}${p.imagem}`} alt={p.legenda} loading="lazy" /><figcaption>{p.legenda}</figcaption></figure>)}
            </div>
          </details>
        )}
        {checklist && opcao === undefined && <a className="dica-abrir" href="#explicacao">Ver a explicação de cada ajuste</a>}
        <span className="dica-botoes">
          {pub?.publicada && <a className="dica-limpar dica-pagina" href={`/dicas/${d.id}/`} target="_blank" rel="noopener">Página pública</a>}
          {pub && <button type="button" className="dica-limpar" disabled={pub.ocupado} onClick={pub.onTrocar}>{pub.publicada ? 'Tirar do ar' : 'Publicar'}</button>}
          <button type="button" className="dica-limpar" onClick={() => setFeitos(new Set())}>Limpar</button>
        </span>
      </div>
    </article>
  )
}

/** Explicação de cada ajuste, aba por aba (no artigo e no "Explicação de cada ajuste" do card). Mesmos dados do checklist. */
export function ExplicacaoAjustes({ d, v, nivel = 2 }: { d: Dica; v: Variacao; nivel?: 2 | 3 }) {
  const grupos = agruparAjustes(v.ajustes) ?? [{ aba: 'Ajustes', itens: v.ajustes.map((a, i) => ({ a, i })) }]
  const H = nivel === 2 ? 'h2' : 'h3'
  const Hi = nivel === 2 ? 'h3' : 'h4'
  return (
    <div className="artigo-abas">
      {grupos.map((g) => {
        const info = d.abas?.find((x) => x.nome === g.aba)
        return (
          <section key={g.aba} id={nivel === 2 ? idAba(g.aba) : undefined} className="artigo-aba">
            {info && <p className="artigo-onde">Onde fica: {info.onde}</p>}
            <H>{g.aba}</H>
            {info && <p className="artigo-aba-intro">{info.intro}</p>}
            {g.itens.map(({ a }) => (
              <div className="artigo-ajuste" key={a.campo}>
                <div className="artigo-ajuste-topo">
                  <Hi>{a.campo}{a.opcional && <small className="artigo-opcional">opcional</small>}</Hi>
                  <code className="artigo-valor">{a.valor}</code>
                </div>
                {a.explica && <p>{a.explica}</p>}
                {a.exemplo && <p className="artigo-exemplo"><b>Na prática:</b> {a.exemplo}</p>}
                <dl className="artigo-meta">
                  <div><dt>Onde fica:</dt><dd>{a.onde}</dd></div>
                  {a.padrao && <div><dt>Padrão de fábrica:</dt><dd>{a.padrao}</dd></div>}
                </dl>
              </div>
            ))}
          </section>
        )
      })}
    </div>
  )
}

/** Dica em formato de artigo (página pública): texto para o Google e para quem está aprendendo,
 *  atalho no topo para o checklist resumido, que é o mesmo CardDica. Mudou a dica, muda tudo. */
export function ArtigoDica({ d, hrefCalc, url }: { d: Dica; hrefCalc?: string; url?: string }) {
  useEffect(() => { registrar('dica_aberta') }, [])
  const v = d.variacoes[0]
  const opcoes = temOpcoes(d)
  const grupos = opcoes ? [] : agruparAjustes(v.ajustes) ?? []
  return (
    <article className="artigo">
      <div className="dica-tags">
        <span className="tag">{d.tipo}</span>
        {d.caso && <span className="tag tag-caso">Caso real</span>}
        <small>{d.variacoes.length === 1 ? v.fatiador : d.ferramenta}</small>
      </div>
      <h1>{d.titulo}</h1>
      <p className="artigo-lead">{d.intro}</p>
      <div className="artigo-acoes">
        {!opcoes && <a className="btn-convite" href="#checklist">Já sei, quero só o checklist</a>}
        {url && <button type="button" className="artigo-copiar" data-url={url}>Copiar link</button>}
      </div>
      {!!d.fotos?.length && <div className="dica-prints dica-fotos">{d.fotos.map((p) => <figure key={p.imagem}><img src={`/${p.imagem}`} alt={p.legenda} /><figcaption>{p.legenda}</figcaption></figure>)}</div>}
      {opcoes && (
        <div className="artigo-mapa">
          <p>Vá direto para o seu {(d.rotuloVariacao ?? 'Fatiador').toLowerCase()}:</p>
          <nav aria-label="Opções">{d.variacoes.map((x) => <a key={x.fatiador} href={`#${idAba(x.fatiador, 'opcao')}`}>{x.fatiador}</a>)}</nav>
        </div>
      )}
      {d.tabela && (
        <section id="tabela">
          <h2>{d.tabela.titulo}</h2>
          <div className="tabelarolagem" tabIndex={0} role="region" aria-label={d.tabela.titulo}>
            <table className="artigo-tabela">
              <thead><tr>{d.tabela.colunas.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
              <tbody>{d.tabela.linhas.map((l) => <tr key={l[0]}>{l.map((c, i) => i ? <td key={i}>{c}</td> : <th key={i} scope="row">{c}</th>)}</tr>)}</tbody>
            </table>
          </div>
        </section>
      )}
      {!!grupos.length && (
        <div className="artigo-mapa">
          <p>Esta dica mexe em <b>{grupos.length === 1 ? '1 lugar' : `${grupos.length} lugares`}</b>. O que não aparece aqui fica como está no seu perfil.</p>
          <nav aria-label="Lugares que mudam">{grupos.map((g) => <a key={g.aba} href={`#${idAba(g.aba)}`}>{g.aba} <small>· {g.itens.length}</small></a>)}</nav>
        </div>
      )}
      {d.caso && <CasoDica caso={d.caso} />}
      {(d.sintoma || d.quando) && (
        <section id="sintoma">
          <h2>{d.sintoma ? 'O sintoma' : 'Quando usar'}</h2>
          {d.sintoma && <p>{d.sintoma}</p>}
          <p><b>Quando usar esta dica:</b> {d.quando}</p>
        </section>
      )}
      {d.porque && <section id="porque"><h2>Por que acontece</h2><p>{d.porque}</p></section>}
      {opcoes ? d.variacoes.map((x, i) => (
        <section key={x.fatiador} id={idAba(x.fatiador, 'opcao')} className="artigo-opcao">
          <h2>{x.titulo ?? x.fatiador}</h2>
          <p>{x.intro}</p>
          <CardDica d={d} pagina checklist opcao={i} hrefCalc={hrefCalc} />
        </section>
      )) : (
        <>
          <div id="explicacao"><ExplicacaoAjustes d={d} v={v} /></div>
          <CardDica d={d} pagina checklist hrefCalc={hrefCalc} />
        </>
      )}
      {!!d.duvidas?.length && (
        <section id="duvidas" className="artigo-duvidas">
          <h2>Dúvidas comuns</h2>
          {d.duvidas.map((q) => <details key={q.pergunta}><summary>{q.pergunta}</summary><p>{q.resposta}</p></details>)}
        </section>
      )}
      {!!d.prints?.length && (
        <section id="prints">
          <h2>Prints</h2>
          <div className="dica-prints">{d.prints.map((p) => <figure key={p.imagem}><img src={`/${p.imagem}`} alt={p.legenda} loading="lazy" /><figcaption>{p.legenda}</figcaption></figure>)}</div>
        </section>
      )}
      {d.prompt && <PromptDica texto={d.prompt} />}
      <ConviteCalculadora texto={d.convite} href={hrefCalc} />
      {d.aviso ? <p className="note">{d.aviso}</p> : <p className="note">Os valores são ponto de partida. Use o que o fabricante do filamento indica no rolo.</p>}
    </article>
  )
}

/** Índice "Nesta página" do artigo. */
export function IndiceArtigo({ d }: { d: Dica }) {
  const opcoes = temOpcoes(d)
  const grupos = opcoes ? [] : agruparAjustes(d.variacoes[0].ajustes) ?? []
  const itens: [string, string][] = [
    ...(d.tabela ? [['#tabela', 'Tabela'] as [string, string]] : []),
    ...(d.sintoma || d.quando ? [['#sintoma', d.sintoma ? 'O sintoma' : 'Quando usar'] as [string, string]] : []),
    ...(d.porque ? [['#porque', 'Por que acontece'] as [string, string]] : []),
    ...grupos.map((g) => [`#${idAba(g.aba)}`, g.aba] as [string, string]),
    ...(opcoes ? d.variacoes.map((x) => [`#${idAba(x.fatiador, 'opcao')}`, x.fatiador] as [string, string]) : [['#checklist', 'Checklist resumido'] as [string, string]]),
    ...(d.duvidas?.length ? [['#duvidas', 'Dúvidas comuns'] as [string, string]] : []),
  ]
  return (
    <nav className="artigo-indice" aria-label="Nesta página">
      <p>Nesta página</p>
      <ul>{itens.map(([h, t]) => <li key={h}><a href={h} className={h === '#checklist' ? 'forte' : undefined}>{t}</a></li>)}</ul>
    </nav>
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
