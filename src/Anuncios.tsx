// Anúncios (docs/PLANO_ESTUDIO.md). Sem produto aberto: escolher na lista. Com produto: montar à esquerda e ver a prévia à direita
// (27/12/2026, desenho aprovado pelo dono). As fotos são do produto (valem para todos os canais); ordem, margem, título e descrição são de cada canal.
import { useMemo, useState } from 'react'
import { Aviso } from './Aviso'
import { baixarArquivos } from './baixarArquivo'
import { Fld, Info } from './Campos'
import { PromptDica } from './Dicas'
import { FormComLista, ListaLateral, TituloLista, irParaTopo, useTrocaSegura } from './FormLista'
import { GuiaFotos } from './GuiaFotos'
import { AvisoSugestao, HistoricoGeral, ListaHistorico, type HistoricoApi } from './HistoricoAnuncios'
import { BotaoConfirmar } from './Janela'
import { BotoesCanal, TODOS } from './PainelCanais'
import { Deslizar, PalcoTopo } from './Palco'
import { PreviaAberto, PreviaBusca } from './PreviaAnuncio'
import { cascata } from './domain/precoCanal'
import { precoParaMargem, type Canal, type Imposto } from './domain/canais'
import {
  CANAIS_ANUNCIO, FICHA, MAX_IMAGENS, canaisProntos, comArtigo, conferirAnuncio, doProduto, imagensDoCanal, lerResposta, limiteTitulo, linkClaude, maxFotos, moverPara, produtosComAnuncio, promptAnuncio, validarTexto,
  type Anuncio, type AnuncioDraft, type CanalAnuncio, type FichaAnuncio, type ImagemAnuncio, type TextoAnuncio,
} from './domain/anuncios'
import { historicoDoProduto, jaEstaNoAr, type PublicadoDraft } from './domain/historicoAnuncios'
import { hojeISO } from './domain/pedidos'
import { limite, type Plano } from './domain/planos'
import type { Linha } from './domain/trabalhos'
import { foldText } from './domain/texto'
import { centavosTexto, money } from './format'
import { prepararFoto, useFotos, type FotosApi } from './fotosAnuncio'
import { salvando } from './salvamento'

const precoBase = (l: Linha) => (l.priceIsSuggested ? l.suggested : l.price)
/** Margem do preço salvo no produto, em % inteiro (sem preço: 30). */
export const margemSalva = (l: Linha) => { const b = precoBase(l); return b > 0 ? Math.max(0, Math.round(((b - l.unit) / b) * 100)) : 30 }
/** Preço e sobra do produto num canal: a margem (a do preço salvo, se não vier outra) vira o preço com as taxas do canal. */
export function precoNoCanal(l: Linha, canal: Canal | undefined, imp: Imposto, margem = margemSalva(l)) {
  const base = precoBase(l)
  if (!canal || !(l.unit > 0)) return { preco: base > 0 ? base : null, sobra: base > 0 ? base - l.unit : null }
  const preco = precoParaMargem(canal, l.unit, margem, imp)
  return { preco, sobra: preco !== null ? cascata(canal, preco, l.unit, imp).lucro : null }
}

interface Comum { list: Anuncio[]; canais: Canal[]; imposto: Imposto; plano: Plano | null; meta: number; fotos: FotosApi; onSalvar: (d: AnuncioDraft) => Promise<void>; msg: string; historico: HistoricoApi }

export function Anuncios({ produtos, ...o }: Comum & { produtos: Linha[] }) {
  const [ativo, setAtivo] = useState<string | null>(null)
  const [busca, setBusca] = useState('')
  const l = produtos.find((x) => x.id === ativo)
  if (l) return <MontarAnuncio key={l.id} l={l} {...o} onTrocar={() => { setAtivo(null); irParaTopo('anuncio-topo') }} />

  const termo = foldText(busca.trim())
  const itens = produtos.filter((p) => !termo || foldText(p.name).includes(termo)).map((p) => {
    const prontos = canaisProntos(o.list, p.name)
    return { id: p.id, titulo: p.name, sub: prontos.length ? `Pronto: ${prontos.join(', ')}` : 'Sem anúncio', valor: p.unit > 0 ? money(p.unit) : undefined, nota: p.unit > 0 ? 'custo' : undefined }
  })
  return (
    <FormComLista larga form={<div>
      <section className="card2" id="anuncio-topo" tabIndex={-1}>
        <h2>Anúncios</h2>
        <p className="note">Escolha um produto na lista. Você monta o anúncio e vê, na hora, como ele fica no Mercado Livre e na Shopee, com o preço já calculado pelas taxas de cada canal.</p>
        {!produtos.length && <p className="note">Você ainda não tem produtos salvos. Calcule e salve um produto primeiro.</p>}
        <AvisoSugestao />
        <Aviso erro={o.msg} />
      </section>
      <HistoricoGeral h={o.historico} />
    </div>} lista={
      <section className="card2">
        <TituloLista titulo="Produtos" n={produtos.length} />
        <input type="search" className="pendsearch" placeholder="Buscar produto" aria-label="Buscar produto" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <ListaLateral itens={itens} ativo={null} onAbrir={(id) => { setAtivo(id); irParaTopo('anuncio-topo') }} rotulo={(x) => `Abrir anúncios de ${x.titulo}`} />
        {!itens.length && <p className="note">{busca.trim() ? 'Nenhum produto com esse nome.' : 'Nenhum produto salvo ainda.'}</p>}
      </section>
    } />
  )
}

type Rascunhos = Partial<Record<CanalAnuncio, TextoAnuncio>> & { ficha?: FichaAnuncio }

export function MontarAnuncio({ l, list, canais, imposto, plano, meta, fotos: api, onSalvar, msg, historico, onTrocar }: Comum & { l: Linha; onTrocar: () => void }) {
  const [sel, setSel] = useState<string>(CANAIS_ANUNCIO[0].nome)
  const [vista, setVista] = useState<'editar' | 'previa'>('editar')
  // Só o que foi mexido e ainda não foi salvo: trocar de canal ou enviar uma foto não apaga o que a pessoa escreveu.
  const [rasc, setRasc] = useState<Rascunhos>({})
  const [colado, setColado] = useState('')
  const [nota, setNota] = useState('')
  const [erro, setErro] = useState('')
  const [fotoSel, setFotoSel] = useState<string | null>(null)
  const [guia, setGuia] = useState(false)
  const [feitas, setFeitas] = useState<string[]>([])
  const [enviando, setEnviando] = useState(false)
  const salvo = useMemo(() => doProduto(list, l.name), [l.name, list])

  const canalSel = sel === TODOS ? null : (sel as CanalAnuncio)
  const canal = canalSel ?? CANAIS_ANUNCIO[0].nome // na Ficha, a prévia mostra o primeiro canal
  const ficha: FichaAnuncio = { ...(rasc.ficha ?? salvo.ficha), imagens: salvo.ficha.imagens }
  const texto = rasc[canal] ?? salvo.textos[canal]
  const mudarTexto = (m: Partial<TextoAnuncio>) => setRasc((r) => ({ ...r, [canal]: { ...(r[canal] ?? salvo.textos[canal]), ...m } }))
  const mudarFicha = (m: Partial<FichaAnuncio>) => setRasc((r) => ({ ...r, ficha: { ...(r.ficha ?? salvo.ficha), ...m } }))

  const meus = historicoDoProduto(historico.itens, l.name)
  const usados = produtosComAnuncio(list)
  const travado = !!plano && usados.length >= limite(plano, 'anuncios') && !usados.includes(foldText(l.name.trim()))
  const cadastro = canais.find((c) => foldText(c.nome) === foldText(canal))
  const margem = texto.margem ?? margemSalva(l)
  const { preco, sobra } = precoNoCanal(l, cadastro, imposto, margem)
  const prompt = canalSel ? promptAnuncio({ produto: l.name, canal: canalSel, ficha, gramas: l.gramsPeca ?? l.grams, custoCents: l.unit > 0 ? l.unit : null, precoCents: preco, sobraCents: sobra }) : ''

  const imagens = imagensDoCanal(ficha, texto)
  const ids = imagens.map((i) => i.id)
  const { foto, falhou } = useFotos(ids, api)
  const pos = Math.max(0, ids.indexOf(fotoSel ?? ''))
  const vistaFoto = imagens[pos]
  const vaoParaCanal = imagens.slice(0, maxFotos(canal))

  const limpar = (k: keyof Rascunhos) => setRasc((r) => { const n = { ...r }; delete n[k]; return n })
  const salvar = async (k: typeof FICHA | CanalAnuncio): Promise<boolean> => {
    const dados = k === FICHA ? ficha : (rasc[k] ?? salvo.textos[k])
    if (k !== FICHA) { const e = validarTexto(k, dados as TextoAnuncio); if (e.length) { setSel(k); setErro(e[0]); return false } }
    setErro(''); setNota('')
    try { await onSalvar({ produto: l.name, canal: k, dados }); limpar(k); setNota(k === FICHA ? 'Ficha salva.' : `Anúncio ${comArtigo(k, 'de')} salvo.`); return true } catch (e) { setErro((e as Error).message); return false }
  }
  const salvarTudo = async () => { for (const k of Object.keys(rasc) as (typeof FICHA | CanalAnuncio)[]) if (!(await salvar(k))) return false; return true }
  // Guarda uma cópia do anúncio como está agora. O que estiver sem salvar é salvo antes.
  const publiquei = async () => {
    if (rasc[canal] && !(await salvar(canal))) return
    const novo: PublicadoDraft = { produto: l.name, canal, publicadoEm: hojeISO(), titulo: texto.titulo.trim(), descricao: texto.descricao.trim(), precoCents: preco, sobraCents: sobra, capa: ids[0] ?? '', link: '', avaliacao: '', vendasInformadas: null, nota: '' }
    if (jaEstaNoAr(historico.itens, novo)) { setErro(''); setNota('Este anúncio já está no histórico, igual a este.'); return }
    try { await historico.onAdd(novo); setErro(''); setNota('Guardado no histórico. Volte daqui a uns dias e diga como foi.') } catch (e) { setErro((e as Error).message) }
  }
  const troca = useTrocaSegura(Object.keys(rasc).length > 0, salvarTudo)

  // As fotos são salvas na hora, sem levar junto o que está escrito e ainda não foi salvo.
  const salvarImagens = (lista: ImagemAnuncio[]) => onSalvar({ produto: l.name, canal: FICHA, dados: { ...salvo.ficha, imagens: lista } })
  const enviar = async (arquivos: File[]) => {
    const atuais = salvo.ficha.imagens ?? []
    const cabem = arquivos.slice(0, Math.max(0, MAX_IMAGENS - atuais.length))
    if (!cabem.length) return
    setErro(''); setNota(''); setEnviando(true)
    const novas: ImagemAnuncio[] = []
    try {
      await salvando(cabem.length > 1 ? 'Enviando fotos' : 'Enviando foto', async (passo) => {
        for (const [i, a] of cabem.entries()) {
          passo(`Preparando a foto ${i + 1} de ${cabem.length}`); const p = await prepararFoto(a)
          passo(`Enviando a foto ${i + 1} de ${cabem.length}`); novas.push({ id: await api.enviar(p.foto), ...p.dados })
        }
        await salvarImagens([...atuais, ...novas])
      })
      setFotoSel(novas[0].id)
      setNota(cabem.length < arquivos.length ? `Entraram ${cabem.length} fotos: o limite é ${MAX_IMAGENS} por produto.` : cabem.length > 1 ? `${cabem.length} fotos enviadas.` : 'Foto enviada.')
    } catch (e) {
      novas.forEach((n) => void api.remover(n.id).catch(() => {})) // não deixa foto solta na nuvem
      setErro((e as Error).message)
    } finally { setEnviando(false) }
  }
  const excluirFoto = async (id: string) => {
    setErro(''); setNota(''); setEnviando(true)
    try { await salvarImagens((salvo.ficha.imagens ?? []).filter((i) => i.id !== id)); setFotoSel(null); setNota('Foto excluída.'); void api.remover(id).catch(() => {}) } catch (e) { setErro((e as Error).message) } finally { setEnviando(false) }
  }
  const mover = (para: number) => { if (vistaFoto) { mudarTexto({ ordem: moverPara(ids, pos, para) }); setFotoSel(vistaFoto.id) } }

  const separar = () => {
    const r = lerResposta(colado)
    if (!r) { setErro('Não achei "TÍTULO:" e "DESCRIÇÃO:" no texto colado. Cole a resposta inteira da IA.'); return }
    mudarTexto(r); setErro(''); setNota('Título e descrição preenchidos. A lista de fotos está em "Como tirar as fotos". Confira e salve.')
  }
  const copiar = (t: string, o: string) => { void navigator.clipboard?.writeText(t).then(() => { setErro(''); setNota(`${o}.`) }, () => setErro('Não deu para copiar neste navegador.')) }
  const baixar = () => {
    const nome = foldText(l.name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'produto'
    void baixarArquivos(vaoParaCanal.map((i, n) => new File([foto(i.id)!.blob], `${nome}-${n + 1}.jpg`, { type: 'image/jpeg' })))
  }

  const blocoFotos = (
    <div className="anun-bloco">
      <div className="anun-linha"><h3>Fotos</h3><small>{canalSel ? `${Math.min(ids.length, maxFotos(canalSel))} de ${maxFotos(canalSel)}` : `${ids.length} de ${MAX_IMAGENS}`}</small></div>
      <div className="anun-fotos">
        {imagens.map((i, n) => (
          <button type="button" key={i.id} aria-pressed={n === pos} aria-label={`Ver foto ${n + 1}${n === 0 ? ', capa' : ''}`} className={canalSel && n >= maxFotos(canalSel) ? 'fora' : undefined} onClick={() => setFotoSel(i.id)}>
            {foto(i.id) ? <img src={foto(i.id)!.url} alt="" /> : 'Carregando'}{n === 0 && <span className="selo-capa">Capa</span>}
          </button>
        ))}
        {ids.length < MAX_IMAGENS && <label className="anun-mais" data-parado={travado || enviando || undefined}>{enviando ? 'Enviando' : '+ Foto'}
          <input type="file" accept="image/*" multiple aria-label="Adicionar fotos" disabled={travado || enviando} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; void enviar(f) }} /></label>}
      </div>
      {vistaFoto && <div className="anun-foto-acoes" role="group" aria-label={`Foto ${pos + 1}`}>
        {canalSel && ids.length > 1 && <>
          <button type="button" disabled={pos === 0} onClick={() => mover(0)}>Usar como capa</button>
          <button type="button" disabled={pos === 0} aria-label="Mover para antes" onClick={() => mover(pos - 1)}>‹</button>
          <button type="button" disabled={pos === ids.length - 1} aria-label="Mover para depois" onClick={() => mover(pos + 1)}>›</button>
        </>}
        <BotaoConfirmar label="Excluir foto" titulo="Excluir esta foto?" texto="Ela sai do anúncio em todos os canais. Não dá para desfazer." acao="Excluir" onConfirm={() => void excluirFoto(vistaFoto.id)} />
      </div>}
      {falhou && <Aviso erro="Alguma foto não carregou. Confira a internet e abra o produto de novo." />}
      <p className="note">{canalSel ? 'As fotos valem para todos os canais; a ordem é de cada um. A primeira é a capa.' : 'As fotos valem para todos os canais. Use fotos da peça impressa, com luz de janela.'}</p>
      <button type="button" className="anun-guia" onClick={() => setGuia(true)}>Como tirar as fotos</button>
    </div>
  )

  const previa = { canal, ficha, texto, preco: preco !== null ? money(preco) : 'Sem preço', foto: foto(vaoParaCanal[pos]?.id ?? vaoParaCanal[0]?.id)?.url, capa: foto(ids[0])?.url, pos: Math.min(pos, Math.max(0, vaoParaCanal.length - 1)) + 1, total: vaoParaCanal.length, produto: l.name }
  return (
    <div className="anun" data-vista={vista} id="anuncio-topo" tabIndex={-1}>
      <section className="anun-topo" aria-label="Produto e canal">
        <div className="anun-nome"><h2>{l.name}</h2><button type="button" onClick={() => troca.pedir(onTrocar)}>Trocar produto</button></div>
        <BotoesCanal nomes={CANAIS_ANUNCIO.map((c) => c.nome)} sel={sel} onSel={(n) => { setSel(n); setNota(''); setErro('') }} primeiro={{ rotulo: 'Ficha', selo: '≡' }} />
      </section>
      <div className="anun-preco">
        <PalcoTopo rotulo={`Preço ${comArtigo(canal, 'em')}`} numero={preco !== null ? money(preco) : '—'} dados={[
          { rotulo: 'Custo', valor: l.unit > 0 ? money(l.unit) : '—' },
          ...(cadastro && preco !== null && sobra !== null ? [{ rotulo: 'Taxas, envio e imposto', valor: money(preco - sobra - l.unit) }] : []),
          { rotulo: 'Sobra por venda', valor: sobra !== null ? money(sobra) : '—', sinal: sobra !== null && sobra < 0 ? 'ruim' as const : 'bom' as const }]} />
        <AvisoSugestao />
      </div>
      <div className="modes anun-vista" role="group" aria-label="O que ver">
        <button type="button" aria-pressed={vista === 'editar'} onClick={() => setVista('editar')}>Editar</button>
        <button type="button" aria-pressed={vista === 'previa'} onClick={() => setVista('previa')}>Prévia</button>
      </div>

      <section className="card2 anun-painel" aria-label={canalSel ? `Montar o anúncio ${comArtigo(canalSel, 'de')}` : 'Ficha do produto'}>
        {travado && <div className="chamadaconta"><strong>Plano Grátis: anúncios para 1 produto, para testar</strong><p>Você já usou o seu em outro produto. Para fazer de todos, assine o Comunidade.</p><a className="btnlink" href="#/planos">Ver planos</a></div>}
        <Aviso erro={erro || msg || historico.msg} info={nota} />
        {blocoFotos}
        {!canalSel ? (
          <form className="anun-bloco" onSubmit={(e) => { e.preventDefault(); void salvar(FICHA) }} noValidate>
            <p className="note">Preencha uma vez: vale para todos os canais e entra no pedido para a IA.</p>
            <Fld caixa label="Medidas" info="Largura x profundidade x altura, em milímetros. Medida certa evita devolução." mode="text" value={ficha.medidas} onChange={(v) => mudarFicha({ medidas: v })} placeholder="Ex.: 120 x 40 x 30 mm" maxLength={120} />
            <Fld caixa label="Material e cores" info="O material (PLA, PETG...) e as cores que você vende." mode="text" value={ficha.material} onChange={(v) => mudarFicha({ material: v })} placeholder="Ex.: PLA, preto ou branco" maxLength={120} />
            <Fld label="Cuidados de uso" info="O que o comprador precisa saber: calor, sol, lavar, peso que aguenta.">
              <textarea rows={2} maxLength={400} value={ficha.cuidados} onChange={(e) => mudarFicha({ cuidados: e.target.value })} placeholder="Ex.: não deixar no sol nem perto de calor; lavar à mão" />
            </Fld>
            <Fld label="Link do STL (opcional)" info="Onde está o arquivo da peça (MakerWorld, Printables ou o seu)." mode="text" value={ficha.linkStl} onChange={(v) => mudarFicha({ linkStl: v })} placeholder="https://" maxLength={500} />
            <button type="submit" className="primary salvarfim" disabled={travado}>Salvar ficha</button>
          </form>
        ) : (
          <>
            <div className="anun-bloco">
              <div className="anun-linha"><h3>Margem neste canal <Info label="Margem neste canal" text="Quanto do preço fica com você depois do custo, das taxas, do envio e do imposto. Começa na margem do preço salvo no produto. A marca mostra a sua meta, a mesma de Canais de venda." /></h3><strong>{margem}%</strong></div>
              <Deslizar rotulo="Margem neste canal" valor={margem} max={60} onChange={(v) => mudarTexto({ margem: v })} disabled={!cadastro || !(l.unit > 0)} marca={{ valor: meta, rotulo: `Meta ${meta}%` }} />
              {!cadastro && <p className="note">Cadastre {canalSel} em <a href="#/canais">Canais de venda</a> para calcular o preço com as taxas.</p>}
              {cadastro && margem !== margemSalva(l) && <p className="note"><button type="button" className="linkish" onClick={() => mudarTexto({ margem: null })}>Voltar para a margem do produto ({margemSalva(l)}%)</button></p>}
            </div>
            <form className="anun-bloco" onSubmit={(e) => { e.preventDefault(); void salvar(canalSel) }} noValidate>
              <Fld label={`Título (${texto.titulo.trim().length} de ${limiteTitulo(canalSel)})`} info={`Limite ${comArtigo(canalSel, 'de')}: ${limiteTitulo(canalSel)} caracteres. Comece pelo que o comprador digita na busca.`} missing={texto.titulo.trim().length > limiteTitulo(canalSel)}>
                <textarea rows={2} value={texto.titulo} onChange={(e) => mudarTexto({ titulo: e.target.value.replace(/\n/g, ' ') })} />
              </Fld>
              <Fld label="Descrição"><textarea rows={8} maxLength={5000} value={texto.descricao} onChange={(e) => mudarTexto({ descricao: e.target.value })} /></Fld>
              <details className="anun-ia">
                <summary>Escrever com a IA</summary>
                <PromptDica texto={prompt} acao={<a className="btnlink dica-copiar" href={linkClaude(prompt)} target="_blank" rel="noopener noreferrer">Abrir no Claude</a>} />
                <p className="note">Ou cole no ChatGPT ou em outra IA. Ligue a busca na web para ela conferir as regras atuais do canal.</p>
                <Fld caixa={false} label="Resposta da IA" info="Cole a resposta inteira. O app separa o título, a descrição e a lista de fotos.">
                  <textarea rows={4} value={colado} onChange={(e) => setColado(e.target.value)} placeholder="TÍTULO: ...&#10;DESCRIÇÃO: ...&#10;FOTOS: ..." />
                </Fld>
                <p className="rowacts"><button type="button" onClick={separar} disabled={!colado.trim()}>Separar título e descrição</button></p>
              </details>
              <button type="submit" className="primary salvarfim" disabled={travado}>Salvar anúncio {comArtigo(canalSel, 'de')}</button>
            </form>
          </>
        )}
      </section>

      <div className="anun-previa anun-duas">
        <section className="anun-aberto" aria-label={`Prévia do anúncio ${comArtigo(canal, 'em')}`}><h3>O anúncio aberto no celular</h3><PreviaAberto {...previa} /></section>
        <div className="anun-lado">
          <section aria-label="Prévia na busca"><h3>Na lista de busca</h3><PreviaBusca {...previa} /></section>
          <section className="card2" aria-label="Antes de publicar"><h3>Antes de publicar</h3>
            <ul className="anun-checks">{conferirAnuncio(canal, ficha, texto).map((c) => <li key={c.texto} className={c.ok ? 'ok' : undefined}><b>{c.ok ? 'Pronto' : 'Falta'}</b><span>{c.texto}</span></li>)}</ul>
          </section>
          <section className="card2" aria-label={`Levar para o canal ${canal}`}><h3>Levar para o canal</h3>
            <div className="anun-levar">
              <button type="button" disabled={!texto.titulo.trim()} onClick={() => copiar(texto.titulo.trim(), 'Título copiado')}>Copiar título</button>
              <button type="button" disabled={preco === null} onClick={() => copiar(centavosTexto(preco!), 'Preço copiado')}>Copiar preço</button>
              <button type="button" disabled={!texto.descricao.trim()} onClick={() => copiar(texto.descricao.trim(), 'Descrição copiada')}>Copiar descrição</button>
              <button type="button" disabled={!vaoParaCanal.length || vaoParaCanal.some((i) => !foto(i.id))} onClick={baixar}>Baixar fotos</button>
            </div>
            <button type="button" className="anun-guia" disabled={travado || !texto.titulo.trim()} onClick={() => void publiquei()}>Publiquei este anúncio</button>
            <p className="note">Toque depois de publicar no canal: guarda uma cópia no histórico para você avaliar.</p>
            {/copiad|histórico/.test(nota) && <Aviso info={nota} />}
          </section>
          <section className="card2" aria-label="Histórico deste produto"><h3>Histórico deste produto</h3>
            {meus.length ? <ListaHistorico h={historico} itens={meus} onUsar={(p) => { setSel(p.canal); setVista('editar'); setRasc((r) => ({ ...r, [p.canal]: { ...(r[p.canal] ?? salvo.textos[p.canal]), titulo: p.titulo, descricao: p.descricao } })); setErro(''); setNota('Título e descrição voltaram para o anúncio. Confira e salve.') }} />
              : <p className="note">Nada publicado ainda.</p>}
          </section>
          <p className="note">Prévia aproximada, feita pelo MakerCusto. O que está em tracejado é preenchido pelo próprio canal.</p>
        </div>
      </div>
      {guia && <GuiaFotos produto={l.name} canal={canal} fotos={texto.fotos} onFotos={(v) => mudarTexto({ fotos: v })} feitas={feitas} onFeitas={setFeitas} onFechar={() => setGuia(false)} />}
      {troca.janela}
    </div>
  )
}
