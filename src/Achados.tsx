// Achados: links de anúncios (Mercado Livre e outros) e do STL ao lado, para analisar depois. Regras em domain/achados.ts.
import { useEffect, useRef, useState } from 'react'
import { Aviso } from './Aviso'
import { AJUDA } from './ajuda'
import { Fld, Segmentos } from './Campos'
import { AcoesFicha, Ficha, FormComLista, ListaLateral, TituloLista, useFormLista } from './FormLista'
import { ListaFaltas } from './Pendencias'
import { money } from './format'
import { tituloDoStl, SITUACOES_ACHADO, aplicarLeitura, codigoML, podeLerAnuncio, type AnuncioLido, faltasAchado, filtrarAchados, normalizarLink, repetido, siteDoLink, tituloAchado, type Achado, type AchadoDraft, type SituacaoAchado } from './domain/achados'

type Form = AchadoDraft
const vazio = (): Form => ({ nome: '', linkAnuncio: '', linkStl: '', obs: '', situacao: 'nova', precoCentavos: null, vendidos: '', foto: '' })
const paraForm = (a: Achado): Form => ({ nome: a.nome, linkAnuncio: a.linkAnuncio, linkStl: a.linkStl, obs: a.obs, situacao: a.situacao, precoCentavos: a.precoCentavos, vendidos: a.vendidos, foto: a.foto })
const nomeSituacao = (s: SituacaoAchado) => SITUACOES_ACHADO.find((x) => x.value === s)?.label ?? s
const dataCurta = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) }
/** Preço e vendidos lidos do anúncio, numa linha. */
const resumoAnuncio = (a: Pick<Achado, 'precoCentavos' | 'vendidos'>) => [a.precoCentavos !== null ? money(a.precoCentavos) : '', a.vendidos && `${a.vendidos} vendidos`].filter(Boolean).join(' · ')
const sitesDe = (a: Pick<Achado, 'linkAnuncio' | 'linkStl'>) => [a.linkAnuncio && siteDoLink(a.linkAnuncio), a.linkStl && `STL: ${siteDoLink(a.linkStl)}`].filter(Boolean).join(' · ')

function LinkAberto({ href }: { href: string }) {
  if (!href) return <>—</>
  return <a href={href} target="_blank" rel="noopener noreferrer">{siteDoLink(href)}{codigoML(href) ? ` ${codigoML(href)}` : ''}</a>
}

export function Achados({ list, onAdd, onUpdate, onRemove, msg, ler }: { list: Achado[]; onAdd: (d: AchadoDraft) => Promise<void>; onUpdate: (a: Achado) => Promise<void>; onRemove: (id: string) => void; msg: string; ler: ((url: string) => Promise<AnuncioLido>) | null }) {
  const [busca, setBusca] = useState('')
  const [lendo, setLendo] = useState(false)
  const [aviso, setAviso] = useState('')
  const [filtro, setFiltro] = useState<SituacaoAchado | 'todas'>('todas')
  const fl = useFormLista<Form, Achado>({ itens: list, vazio, paraForm, faltas: faltasAchado, prefixo: 'achado',
    gravar: (f, id) => {
      const igual = repetido(list, f, id ?? undefined)
      if (igual) throw new Error(`Esse anúncio já está na lista: ${tituloAchado(igual)}.`)
      if (!id) return onAdd(f)
      const a = list.find((x) => x.id === id)!
      return onUpdate({ ...a, ...f, linkAnuncio: normalizarLink(f.linkAnuncio), linkStl: normalizarLink(f.linkStl) })
    } })
  const { f, setF, c } = fl
  // Colou um link do Mercado Livre: busca título, preço, vendidos e foto sozinho (uma vez por link).
  const lidoDe = useRef('')
  const buscar = async (alvo: Form, aplicar: (d: Form) => void | Promise<void>) => {
    if (!ler) return
    const url = normalizarLink(alvo.linkAnuncio)
    lidoDe.current = url; setLendo(true); setAviso('')
    try { await aplicar(aplicarLeitura(alvo, await ler(url))) } catch (e) { setAviso((e as Error).message) } finally { setLendo(false) }
  }
  useEffect(() => {
    const url = normalizarLink(f.linkAnuncio)
    if (!ler || fl.aberto || !podeLerAnuncio(url) || lidoDe.current === url || f.foto || f.precoCentavos !== null) return
    const t = setTimeout(() => { void buscar(f, (d) => setF(d)) }, 600)
    return () => clearTimeout(t)
  }, [f.linkAnuncio, fl.aberto]) // eslint-disable-line react-hooks/exhaustive-deps
  const visiveis = filtrarAchados(list, busca, filtro)
  const mudarSituacao = (a: Achado, s: SituacaoAchado) => onUpdate({ ...a, situacao: s })
  const ficha = (a: Achado) => (
    <Ficha id={fl.fichaId} titulo={tituloAchado(a)} linhas={[
      { rotulo: 'Foto', valor: a.foto ? <img className="achado-foto" src={a.foto} alt={`Foto do anúncio ${tituloAchado(a)}`} loading="lazy" referrerPolicy="no-referrer" /> : '' },
      { rotulo: 'Anúncio', valor: <LinkAberto href={a.linkAnuncio} /> },
      { rotulo: 'Preço no anúncio', valor: a.precoCentavos !== null ? money(a.precoCentavos) : '' },
      { rotulo: 'Vendidos', valor: a.vendidos },
      { rotulo: 'STL', valor: a.linkStl ? <><LinkAberto href={a.linkStl} />{tituloDoStl(a.linkStl) && <><br />{tituloDoStl(a.linkStl)}</>}</> : '—' },
      { rotulo: 'Guardado em', valor: dataCurta(a.criadoEm) },
      { rotulo: 'Observação', valor: a.obs || '—' },
    ]} acoes={<AcoesFicha nome={tituloAchado(a)} onEditar={() => fl.editar(a)} onExcluir={() => { onRemove(a.id); fl.fechar() }} onNovo={fl.novo} novoLabel="Novo achado" />}>
      <Segmentos legend="Situação" info={AJUDA.situacaoAchado} value={a.situacao} options={SITUACOES_ACHADO} onChange={(s) => void mudarSituacao(a, s)} />
      {ler && podeLerAnuncio(a.linkAnuncio) && (
        <p className="rowacts"><button type="button" disabled={lendo} onClick={() => void buscar(paraForm(a), (d) => onUpdate({ ...a, ...d }))}>{lendo ? 'Buscando...' : a.foto || a.precoCentavos !== null ? 'Atualizar dados do anúncio' : 'Buscar dados do anúncio'}</button></p>
      )}
      <Aviso erro={aviso} />
    </Ficha>
  )
  return (
    <FormComLista janela={fl.troca.janela} form={fl.aberto ? ficha(fl.aberto) : (
      <section className="card2" id={fl.formId} tabIndex={-1}>
        <h2>{fl.editando ? 'Editar achado' : 'Novo achado'}</h2>
        <form onSubmit={(e) => { e.preventDefault(); void fl.salvar() }} noValidate>
          <Fld id={c.id('linkAnuncio')} missing={c.falta('linkAnuncio')} label="Link do anúncio" info={AJUDA.linkAnuncio} mode="text" value={f.linkAnuncio} onChange={(v) => setF({ ...f, linkAnuncio: v, precoCentavos: null, vendidos: '', foto: '' })} placeholder="Cole aqui o link do anúncio" maxLength={500} />
          <Fld id={c.id('linkStl')} missing={c.falta('linkStl')} label="Link do STL" info={AJUDA.linkStl} mode="text" value={f.linkStl} onChange={(v) => setF({ ...f, linkStl: v })} placeholder="Cole aqui o link do STL" maxLength={500} />
          {(f.linkAnuncio || f.linkStl) && <p className="note">{sitesDe({ linkAnuncio: normalizarLink(f.linkAnuncio), linkStl: normalizarLink(f.linkStl) })}</p>}
          {lendo && <p className="note" role="status">Buscando os dados do anúncio...</p>}
          {!lendo && (f.foto || f.precoCentavos !== null) && (
            <p className="achado-lido">{f.foto && <img src={f.foto} alt="" width={56} height={56} loading="lazy" referrerPolicy="no-referrer" />}<span><strong>{f.nome}</strong><br />{resumoAnuncio(f)}</span></p>
          )}
          {!lendo && ler && podeLerAnuncio(f.linkAnuncio) && !f.foto && f.precoCentavos === null && lidoDe.current === normalizarLink(f.linkAnuncio) && (
            <p className="rowacts"><button type="button" onClick={() => void buscar(f, (d) => setF(d))}>Buscar dados de novo</button></p>
          )}
          <Aviso erro={aviso} />
          <Fld id={c.id('nome')} missing={c.falta('nome')} label="Nome (opcional)" info={AJUDA.nomeAchado} mode="text" value={f.nome} onChange={(v) => setF({ ...f, nome: v })} placeholder="Ex.: Suporte Alexa astronauta" maxLength={80} />
          <Fld id={c.id('obs')} missing={c.falta('obs')} label="Observação (opcional)" info={AJUDA.obsAchado}>
            <textarea rows={2} maxLength={500} value={f.obs} onChange={(e) => setF({ ...f, obs: e.target.value })} placeholder="Preço que viu, quantos vendidos, ideia de cor..." />
          </Fld>
          {fl.editando && <Segmentos legend="Situação" info={AJUDA.situacaoAchado} value={f.situacao} options={SITUACOES_ACHADO} onChange={(s) => setF({ ...f, situacao: s })} />}
          <ListaFaltas faltas={c.mostrar} prefixo="achado" />
          <p className="rowacts">
            <button type="submit" className="primary">{fl.editando ? 'Salvar alterações' : 'Guardar achado'}</button>
            {fl.editando && <button type="button" onClick={fl.cancelar}>Cancelar edição</button>}
          </p>
          <Aviso info={fl.nota} />
        </form>
      </section>
    )} lista={
      <section className="card2">
        <TituloLista titulo="Achados" n={list.length} />
        <Aviso erro={msg} info={fl.aberto ? fl.nota : ''} />
        <input type="search" className="pendsearch" placeholder="Buscar: nome, site, MLB..." value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar achado" />
        <div className="modes qafiltro" role="group" aria-label="Mostrar achados">
          {([['todas', 'Todos'], ...SITUACOES_ACHADO.map((s) => [s.value, s.label])] as [SituacaoAchado | 'todas', string][]).map(([v, l]) => (
            <button type="button" key={v} aria-pressed={filtro === v} onClick={() => setFiltro(v)}>{l}</button>
          ))}
        </div>
        {!visiveis.length ? <p className="note">{list.length ? 'Nenhum achado neste filtro.' : 'Nenhum achado ainda. Cole o link do anúncio, o do STL ou os dois e toque em Guardar.'}</p> : (
          <ListaLateral ativo={fl.modo.tipo === 'novo' ? null : fl.modo.id} destaque={fl.dest.destaque} onAbrir={fl.abrir} rotulo={(x) => `Abrir achado ${tituloAchado(list.find((a) => a.id === x.id)!)}`}
            itens={visiveis.map((a) => ({ id: a.id, titulo: tituloAchado(a), sub: sitesDe(a), nota: [resumoAnuncio(a), nomeSituacao(a.situacao), dataCurta(a.criadoEm)].filter(Boolean).join(' · ') }))} />
        )}
      </section>
    } />
  )
}
