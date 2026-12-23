// Achados: links de anúncios (Mercado Livre e outros) e do STL ao lado, para analisar depois. Regras em domain/achados.ts.
import { useEffect, useRef, useState } from 'react'
import { Aviso } from './Aviso'
import { AJUDA } from './ajuda'
import { Fld } from './Campos'
import { AcoesFicha, Ficha, useFormLista } from './FormLista'
import type { Sinal as SinalFicha } from './FichaBase'
import { ListaFaltas } from './Pendencias'
import { money, numero } from './format'
import type { Canal, Imposto } from './domain/canais'
import type { CostInput } from './domain/cost'
import type { Linha } from './domain/trabalhos'
import { codigoAtalho, lerAtalho } from './domain/atalhoML'
import { consumirUso } from './usoDiario'
import { analisarAchado, canalDoAchado, centavosDoTexto, type AnaliseAchado, tituloDoStl, SITUACOES_ACHADO, colunasAchados, moverSituacao, aplicarLeitura, codigoML, podeLerAnuncio, type AnuncioLido, faltasAchado, filtrarAchados, normalizarLink, repetido, siteDoLink, tituloAchado, type Achado, type AchadoDraft, type SituacaoAchado } from './domain/achados'

// Números como texto no formulário (vírgula); viram número em paraDraft.
type Form = AchadoDraft & { precoTxt: string; gramasTxt: string; horasTxt: string }
const reaisTxt = (c: number) => (c / 100).toFixed(2).replace('.', ',')
const txt = (v: number | null, casas: number) => (v === null ? '' : numero(v, casas))
const vazio = (): Form => ({ nome: '', linkAnuncio: '', linkStl: '', obs: '', situacao: 'nova', precoCentavos: null, vendidos: '', foto: '', gramas: null, horas: null, produtoId: '', precoTxt: '', gramasTxt: '', horasTxt: '' })
const paraForm = (a: Achado): Form => ({ nome: a.nome, linkAnuncio: a.linkAnuncio, linkStl: a.linkStl, obs: a.obs, situacao: a.situacao, precoCentavos: a.precoCentavos, vendidos: a.vendidos, foto: a.foto,
  gramas: a.gramas, horas: a.horas, produtoId: a.produtoId, precoTxt: a.precoCentavos === null ? '' : reaisTxt(a.precoCentavos), gramasTxt: txt(a.gramas, 0), horasTxt: txt(a.horas, 1) })
const num = (s: string) => { const t = s.trim().replace(/\./g, '').replace(',', '.'); return t === '' ? null : Number(t) }
const precoDoTexto = (s: string) => { if (!s.trim()) return null; const c = centavosDoTexto(s.trim()); if (c !== null) return c; const v = num(s); return v === null || !Number.isFinite(v) ? NaN : Math.round(v * 100) }
const paraDraft = ({ precoTxt, gramasTxt, horasTxt, ...d }: Form): AchadoDraft => ({ ...d, precoCentavos: precoDoTexto(precoTxt), gramas: num(gramasTxt), horas: num(horasTxt) })
const comLeitura = (f: Form, l: AnuncioLido): Form => { const d = aplicarLeitura(paraDraft(f), l); return { ...f, ...d, precoTxt: d.precoCentavos === null ? f.precoTxt : reaisTxt(d.precoCentavos) } }

/** Cartão "vale produzir?": preço do anúncio, taxas do canal, custo, quanto sobra e o semáforo contra a meta. */
function CartaoAnalise({ an, canal, meta, exemplo, oQueFalta }: { an: AnaliseAchado | null; canal: Canal | undefined; meta: number; exemplo: boolean; oQueFalta: string }) {
  if (!an) return <p className="note">{oQueFalta}</p>
  const cor = an.sinal === 'bom' ? 'Vale produzir' : an.sinal === 'atencao' ? 'Lucra, mas abaixo da meta' : 'Dá prejuízo'
  return (
    <div className={`analise-achado sinal ${an.sinal}`} role="status">
      <strong className="veredito">{cor}: sobra {money(an.lucro)} por peça ({numero(Math.round(an.margem * 100) || 0, 0)}%)</strong>
      <ul>
        <li>Preço no anúncio <span>{money(an.preco)}</span></li>
        <li>Taxas do {canal?.nome ?? 'canal'} <span>− {money(an.taxa)}</span></li>
        {an.imposto > 0 && <li>Imposto <span>− {money(an.imposto)}</span></li>}
        <li>Custo de uma peça{an.origemCusto === 'estimado' ? ' (estimado)' : ''} <span>− {money(an.custo)}</span></li>
        <li><b>Sobra</b> <span><b>{money(an.lucro)}</b></span></li>
      </ul>
      {an.sinal !== 'bom' && an.precoMeta !== null && <p className="note">Para {numero(meta, 0)}% de margem no {canal?.nome}, o preço teria que ser {money(an.precoMeta)}.</p>}
      {an.origemCusto === 'estimado' && <p className="note">Custo pelas gramas e horas, com filamento, energia, impressora, mão de obra e falhas {exemplo ? 'de exemplo (salve um cálculo para usar os seus)' : 'do seu último cálculo salvo'}.</p>}
    </div>
  )
}
const dataCurta = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) }
/** Preço e vendidos lidos do anúncio, numa linha. */
const resumoAnuncio = (a: Pick<Achado, 'precoCentavos' | 'vendidos'>) => [a.precoCentavos !== null ? money(a.precoCentavos) : '', a.vendidos && `${a.vendidos} vendidos`].filter(Boolean).join(' · ')
const sitesDe = (a: Pick<Achado, 'linkAnuncio' | 'linkStl'>) => [a.linkAnuncio && siteDoLink(a.linkAnuncio), a.linkStl && `STL: ${siteDoLink(a.linkStl)}`].filter(Boolean).join(' · ')

function LinkAberto({ href }: { href: string }) {
  if (!href) return <>—</>
  return <a href={href} target="_blank" rel="noopener noreferrer">{siteDoLink(href)}{codigoML(href) ? ` ${codigoML(href)}` : ''}</a>
}

/** Atalho do navegador (11/12/2026): favorito que lê o anúncio aberto no navegador do dono e abre o app com o achado preenchido. */
function AtalhoNavegador({ onFechar }: { onFechar: () => void }) {
  const ref = useRef<HTMLAnchorElement>(null)
  const codigo = codigoAtalho(location.origin)
  const [copiado, setCopiado] = useState('')
  // O React bloqueia href "javascript:" no JSX; o endereço do favorito entra direto no elemento.
  useEffect(() => { ref.current?.setAttribute('href', codigo) }, [codigo])
  const copiar = async () => { try { await navigator.clipboard.writeText(codigo); setCopiado('Código copiado.') } catch { setCopiado('Não deu para copiar. Segure o botão "+ MakerCusto" e copie o link.') } }
  return (
    <section className="card2 atalho-ml" aria-label="Atalho do navegador">
      <h2>Atalho do navegador</h2>
      <p className="note">Com um anúncio do Mercado Livre aberto, um toque no atalho guarda nome, preço, foto e vendidos aqui nos Achados. Quem lê é o seu navegador, na página que você já está vendo.</p>
      <p className="rowacts"><a ref={ref} className="atalho-botao" onClick={(e) => e.preventDefault()} draggable>+ MakerCusto</a><button type="button" onClick={() => void copiar()}>Copiar código</button><button type="button" onClick={onFechar}>Fechar</button></p>
      <Aviso info={copiado} />
      <ol className="atalho-passos">
        <li><b>No computador (Chrome):</b> mostre a barra de favoritos (Cmd+Shift+B no Mac, Ctrl+Shift+B no Windows) e arraste o botão verde "+ MakerCusto" para ela.</li>
        <li><b>No iPad ou celular:</b> salve qualquer página nos favoritos, edite esse favorito, troque o nome por "MakerCusto" e cole o código no endereço. Para usar, com o anúncio aberto, digite "MakerCusto" na barra de endereço e toque no favorito. Em alguns navegadores de celular isso não funciona; aí use pelo computador.</li>
        <li>Abra um anúncio e toque no atalho: o app abre numa aba do MakerCusto com o achado pronto para guardar. Nos próximos anúncios, o atalho usa essa mesma aba.</li>
        <li>Instalou antes de 12/12? Apague o atalho antigo dos favoritos e arraste o novo.</li>
      </ol>
    </section>
  )
}

export function Achados({ list, onAdd, onUpdate, onRemove, msg, ler, canais, imposto, produtos, oficina, meta }: { list: Achado[]; onAdd: (d: AchadoDraft) => Promise<void>; onUpdate: (a: Achado) => Promise<void>; onRemove: (id: string) => void; msg: string; ler: ((url: string) => Promise<AnuncioLido>) | null
  canais: Canal[]; imposto: Imposto; produtos: Linha[]; oficina: { base: CostInput; exemplo: boolean }; meta: number }) {
  const analisar = (d: AchadoDraft) => {
    const canal = canalDoAchado(d, canais)
    const prod = d.produtoId ? produtos.find((p) => p.id === d.produtoId) : undefined
    const an = analisarAchado(d, canal, prod?.unit, oficina.base, meta, imposto)
    const oQueFalta = !d.linkAnuncio ? 'Cole o link do anúncio para comparar.' : !canal ? `Cadastre o canal ${siteDoLink(d.linkAnuncio)} em Canais de venda para o app saber as taxas.`
      : d.precoCentavos === null ? 'Falta o preço do anúncio.' : 'Informe gramas e horas de uma peça, ou escolha um produto parecido, para ver quanto sobra.'
    return { an, canal, oQueFalta }
  }
  const [busca, setBusca] = useState('')
  const [lendo, setLendo] = useState(false)
  const [aviso, setAviso] = useState('')
  const [tela, setTela] = useState<'quadro' | 'ficha'>('quadro')
  const [coluna, setColuna] = useState<SituacaoAchado>('nova')
  const [arrastando, setArrastando] = useState<string | null>(null)
  const [sobre, setSobre] = useState<SituacaoAchado | null>(null)
  const [atalho, setAtalho] = useState(false)
  const fl = useFormLista<Form, Achado>({ itens: list, vazio, paraForm, faltas: (f) => faltasAchado(paraDraft(f)), prefixo: 'achado',
    gravar: (f, id) => {
      const d = paraDraft(f)
      const igual = repetido(list, d, id ?? undefined)
      if (igual) throw new Error(`Esse anúncio já está na lista: ${tituloAchado(igual)}.`)
      if (!id) return onAdd(d)
      const a = list.find((x) => x.id === id)!
      return onUpdate({ ...a, ...d, linkAnuncio: normalizarLink(d.linkAnuncio), linkStl: normalizarLink(d.linkStl) })
    } })
  const { f, setF, c } = fl
  // Colou um link do Mercado Livre: busca título, preço, vendidos e foto sozinho (uma vez por link).
  const lidoDe = useRef('')
  const buscar = async (alvo: Form, aplicar: (d: Form) => void | Promise<void>) => { // eslint-disable-line
    if (!ler) return
    const url = normalizarLink(alvo.linkAnuncio)
    lidoDe.current = url; setLendo(true); setAviso('')
    const uso = await consumirUso('anuncio') // limite por dia (13/12)
    if (!uso.ok) { setLendo(false); setAviso(uso.texto); return }
    try { const l = await ler(url); await aplicar(comLeitura(alvo, l)); if (l.parcial) setAviso('Peguei só o nome pelo link: o Mercado Livre não libera os dados deste anúncio. Preencha o preço à mão.') } catch (e) { setAviso((e as Error).message) } finally { setLendo(false) }
  }
  useEffect(() => {
    const url = normalizarLink(f.linkAnuncio)
    if (!ler || fl.aberto || !podeLerAnuncio(url) || lidoDe.current === url || f.foto || f.precoCentavos !== null) return
    const t = setTimeout(() => { void buscar(f, (d) => setF(d)) }, 600)
    return () => clearTimeout(t)
  }, [f.linkAnuncio, fl.aberto]) // eslint-disable-line react-hooks/exhaustive-deps
  // Veio do atalho do navegador (#/achados?novo=...): abre o formulário de novo achado já preenchido e limpa o endereço.
  useEffect(() => {
    const receber = async () => {
      const v = lerAtalho(location.hash)
      if (!v) return
      history.replaceState(null, '', location.pathname + location.search + '#/achados')
      const base = { ...vazio(), linkAnuncio: v.link }
      lidoDe.current = normalizarLink(v.link)
      // Limite por dia (13/12): passou do limite, fica só o link.
      const uso = await consumirUso('anuncio')
      if (!uso.ok) { setF(base); setTela('ficha'); setAviso(uso.texto); return }
      setF(comLeitura(base, v)); setTela('ficha')
      setAviso(v.preco ? '' : 'O atalho não achou o preço nesta página. Preencha à mão.')
    }
    void receber()
    const ouvir = () => { void receber() }
    addEventListener('hashchange', ouvir)
    return () => removeEventListener('hashchange', ouvir)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const visiveis = filtrarAchados(list, busca, 'todas')
  const mudarSituacao = (a: Achado, s: SituacaoAchado) => onUpdate({ ...a, situacao: s })
  const ficha = (a: Achado) => (
    <Ficha id={fl.fichaId} titulo={tituloAchado(a)} sub={`Guardado em ${dataCurta(a.criadoEm)}`} selo="Achado"
      resumo={[
        { rotulo: 'Preço no anúncio', valor: a.precoCentavos !== null ? money(a.precoCentavos) : 'não informado' },
        { rotulo: 'Vendidos', valor: a.vendidos || 'não informado' },
        { rotulo: 'STL', valor: a.linkStl ? 'tem' : 'falta', sinal: (a.linkStl ? 'bom' : 'atencao') as SinalFicha, sub: a.linkStl ? tituloDoStl(a.linkStl) || undefined : 'sem o modelo para imprimir' },
      ]}
      linhas={[
      { rotulo: 'Foto', valor: a.foto ? <img className="achado-foto" src={a.foto} alt={`Foto do anúncio ${tituloAchado(a)}`} loading="lazy" referrerPolicy="no-referrer" /> : '' },
      { rotulo: 'Anúncio', valor: <LinkAberto href={a.linkAnuncio} /> },
      { rotulo: 'STL', valor: a.linkStl ? <><LinkAberto href={a.linkStl} />{tituloDoStl(a.linkStl) && <><br />{tituloDoStl(a.linkStl)}</>}</> : '—' },
      { rotulo: 'Observação', valor: a.obs || '—' },
    ]} acoes={<AcoesFicha nome={tituloAchado(a)} onEditar={() => fl.editar(a)} onExcluir={() => { onRemove(a.id); fl.fechar(); setTela('quadro') }} onNovo={fl.novo} novoLabel="Novo achado" />}>
      <h3 className="analise-tit">Vale produzir?</h3>
      {(() => { const x = analisar(a); return <CartaoAnalise an={x.an} canal={x.canal} meta={meta} exemplo={oficina.exemplo} oQueFalta={`${x.oQueFalta}${x.an ? '' : ' Toque em Editar.'}`} /> })()}
      <Fld label="Coluna do quadro" info={AJUDA.situacaoAchado}><select value={a.situacao} onChange={(e) => void mudarSituacao(a, e.target.value as SituacaoAchado)}>{SITUACOES_ACHADO.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select></Fld>
      {ler && podeLerAnuncio(a.linkAnuncio) && (
        <p className="rowacts"><button type="button" disabled={lendo} onClick={() => void buscar(paraForm(a), (d) => onUpdate({ ...a, ...paraDraft(d) }))}>{lendo ? 'Buscando...' : a.foto || a.precoCentavos !== null ? 'Atualizar dados do anúncio' : 'Buscar dados do anúncio'}</button></p>
      )}
      <Aviso erro={aviso} />
    </Ficha>
  )
  // Quadro (Kanban): uma coluna por situação. Tocar no cartão abre a ficha; voltar leva ao quadro.
  const formulario = (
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
          <Fld caixa id={c.id('nome')} missing={c.falta('nome')} label="Nome (opcional)" info={AJUDA.nomeAchado} mode="text" value={f.nome} onChange={(v) => setF({ ...f, nome: v })} placeholder="Ex.: Suporte Alexa astronauta" maxLength={80} />
          <Fld id={c.id('obs')} missing={c.falta('obs')} label="Observação (opcional)" info={AJUDA.obsAchado}>
            <textarea rows={2} maxLength={500} value={f.obs} onChange={(e) => setF({ ...f, obs: e.target.value })} placeholder="Preço que viu, quantos vendidos, ideia de cor..." />
          </Fld>
          <fieldset className="valefld">
            <legend>Vale produzir? (opcional)</legend>
            <div className="quad">
              <Fld id={c.id('linkAnuncio') + '-preco'} label="Preço no anúncio" info={AJUDA.precoAchado} unit="R$" value={f.precoTxt} onChange={(v) => setF({ ...f, precoTxt: v })} />
              <Fld id={c.id('gramas')} missing={c.falta('gramas')} label="Gramas de uma peça" info={AJUDA.gramasAchado} unit="g" value={f.gramasTxt} onChange={(v) => setF({ ...f, gramasTxt: v, produtoId: '' })} />
              <Fld id={c.id('horas')} missing={c.falta('horas')} label="Horas de uma peça" info={AJUDA.horasAchado} unit="h" value={f.horasTxt} onChange={(v) => setF({ ...f, horasTxt: v, produtoId: '' })} placeholder="Ex.: 2,5" />
              <Fld id={c.id('produtoId')} label="Ou um produto parecido" info={AJUDA.produtoAchado}>
                <select value={f.produtoId} onChange={(e) => setF({ ...f, produtoId: e.target.value, ...(e.target.value ? { gramasTxt: '', horasTxt: '' } : {}) })}>
                  <option value="">Nenhum</option>
                  {produtos.map((p) => <option key={p.id} value={p.id}>{p.name} ({money(p.unit)})</option>)}
                </select>
              </Fld>
            </div>
            {(() => { const x = analisar(paraDraft(f)); return <CartaoAnalise an={x.an} canal={x.canal} meta={meta} exemplo={oficina.exemplo} oQueFalta={x.oQueFalta} /> })()}
          </fieldset>
          {fl.editando && <Fld label="Coluna do quadro" info={AJUDA.situacaoAchado}><select value={f.situacao} onChange={(e) => setF({ ...f, situacao: e.target.value as SituacaoAchado })}>{SITUACOES_ACHADO.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select></Fld>}
          <ListaFaltas faltas={c.mostrar} prefixo="achado" />
          <p className="rowacts">
            <button type="submit" className="primary">{fl.editando ? 'Salvar alterações' : 'Guardar achado'}</button>
            {fl.editando && <button type="button" onClick={fl.cancelar}>Cancelar edição</button>}
          </p>
          <Aviso info={fl.nota} />
        </form>
      </section>
  )
  const abrir = (id: string) => { fl.abrir(id); setTela('ficha') }
  const mover = (a: Achado, s: SituacaoAchado) => { if (s !== a.situacao) void onUpdate({ ...a, situacao: s }) }
  const cols = colunasAchados(visiveis)
  if (tela === 'ficha') return (
    <>
      {fl.troca.janela}
      <p className="rowacts voltaquadro"><button type="button" onClick={() => setTela('quadro')}>← Voltar ao quadro</button></p>
      {fl.aberto ? ficha(fl.aberto) : formulario}
    </>
  )
  return (
    <section className="kanban-tela">
      {fl.troca.janela}
      <div className="kanban-topo">
        <input type="search" className="pendsearch" placeholder="Buscar: nome, site, MLB..." value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar achado" />
        <button type="button" onClick={() => setAtalho((x) => !x)} aria-expanded={atalho}>Atalho do navegador</button>
        <button type="button" className="primary" onClick={() => { fl.novo(); setTela('ficha') }}>+ Novo achado</button>
      </div>
      {atalho && <AtalhoNavegador onFechar={() => setAtalho(false)} />}
      <Aviso erro={msg} info={fl.nota} />
      {!list.length ? <p className="note">Nenhum achado ainda. Toque em Novo achado e cole o link do anúncio, o do STL ou os dois.</p> : <>
        <div className="kanban-colbtns" role="group" aria-label="Coluna do quadro">
          {cols.map((k) => <button type="button" key={k.situacao} aria-pressed={coluna === k.situacao} onClick={() => setColuna(k.situacao)}>{k.label}<span className="cnt">{k.itens.length}</span></button>)}
        </div>
        <div className="kanban">
          {cols.map((k) => (
            <section key={k.situacao} className={`kanban-col${coluna === k.situacao ? ' ativa' : ''}${arrastando && sobre === k.situacao ? ' sobre' : ''}`} aria-label={k.label}
              onDragOver={(e) => { if (arrastando) { e.preventDefault(); setSobre(k.situacao) } }} onDragLeave={() => setSobre(null)}
              onDrop={(e) => { e.preventDefault(); const a = list.find((x) => x.id === arrastando); if (a) mover(a, k.situacao); setArrastando(null); setSobre(null) }}>
              <h3>{k.label} <span className="cnt">{k.itens.length}</span></h3>
              {!k.itens.length ? <p className="note">{busca ? 'Nada nesta busca.' : 'Vazio.'}</p> : k.itens.map((a) => {
                const an = analisar(a).an
                const i = SITUACOES_ACHADO.findIndex((x) => x.value === a.situacao)
                return (
                  <article key={a.id} className={`kanban-card${fl.dest.destaque === a.id ? ' pisca' : ''}`} draggable onDragStart={(e) => { e.dataTransfer.setData('text/plain', a.id); setArrastando(a.id) }} onDragEnd={() => { setArrastando(null); setSobre(null) }}>
                    <button type="button" className="kanban-abre" onClick={() => abrir(a.id)} aria-label={`Abrir achado ${tituloAchado(a)}`}>
                      {a.foto ? <img src={a.foto} alt="" width={48} height={48} loading="lazy" referrerPolicy="no-referrer" /> : <span className="kanban-semfoto" aria-hidden="true">{a.linkStl ? 'STL' : '?'}</span>}
                      <span className="kanban-txt"><strong>{tituloAchado(a)}</strong>
                        <small>{[resumoAnuncio(a), a.linkStl ? 'tem STL' : ''].filter(Boolean).join(' · ') || sitesDe(a)}</small>
                        {an && <span className={`sinal ${an.sinal}`} title="Quanto sobra por peça">sobra {money(an.lucro)}</span>}</span>
                    </button>
                    <span className="kanban-mover">
                      <button type="button" disabled={i <= 0} onClick={() => mover(a, moverSituacao(a.situacao, -1))} aria-label={`Voltar ${tituloAchado(a)} para ${SITUACOES_ACHADO[Math.max(0, i - 1)].label}`}>‹</button>
                      <button type="button" disabled={i >= SITUACOES_ACHADO.length - 1} onClick={() => mover(a, moverSituacao(a.situacao, 1))} aria-label={`Avançar ${tituloAchado(a)} para ${SITUACOES_ACHADO[Math.min(SITUACOES_ACHADO.length - 1, i + 1)].label}`}>›</button>
                    </span>
                  </article>
                )
              })}
            </section>
          ))}
        </div>
        <p className="note">No computador, arraste o cartão para outra coluna. No celular, use ‹ e › no cartão.</p>
      </>}
    </section>
  )
}
