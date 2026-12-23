// Anúncios (fase 1 do Estúdio, 10/12/2026; docs/PLANO_ESTUDIO.md). Padrão "tela organizada":
// produto na lista ao lado; em cima, os botões Ficha / Mercado Livre / Shopee; embaixo, só o que vale para a escolha.
// Em cada canal: 1) prompt pronto com os números do app, 2) cola a resposta da IA, 3) título, descrição e fotos para copiar.
import { useEffect, useMemo, useState } from 'react'
import { Aviso } from './Aviso'
import { Fld } from './Campos'
import { PromptDica } from './Dicas'
import { FormComLista, ListaLateral, TituloLista, irParaTopo } from './FormLista'
import { BotoesCanal, TODOS } from './PainelCanais'
import { cascata } from './domain/precoCanal'
import { precoParaMargem, type Canal, type Imposto } from './domain/canais'
import {
  CANAIS_ANUNCIO, FICHA, canaisProntos, doProduto, lerResposta, limiteTitulo, linkClaude, produtosComAnuncio, promptAnuncio, validarTexto,
  type Anuncio, type AnuncioDraft, type CanalAnuncio, type FichaAnuncio, type TextoAnuncio,
} from './domain/anuncios'
import { limite, type Plano } from './domain/planos'
import type { Linha } from './domain/trabalhos'
import { foldText } from './domain/texto'
import { money } from './format'

/** Preço e sobra do produto num canal: o preço salvo vira a margem desejada, e o canal recalcula o preço com as taxas dele. */
export function precoNoCanal(l: Linha, canal: Canal | undefined, imp: Imposto) {
  const base = l.priceIsSuggested ? l.suggested : l.price
  if (!canal || !(l.unit > 0)) return { preco: base > 0 ? base : null, sobra: base > 0 ? base - l.unit : null }
  const margem = base > 0 ? Math.max(0, Math.round(((base - l.unit) / base) * 100)) : 30
  const preco = precoParaMargem(canal, l.unit, margem, imp)
  return { preco, sobra: preco !== null ? cascata(canal, preco, l.unit, imp).lucro : null }
}

export function Anuncios({ produtos, list, canais, imposto, plano, onSalvar, msg }: {
  produtos: Linha[]; list: Anuncio[]; canais: Canal[]; imposto: Imposto; plano: Plano | null
  onSalvar: (d: AnuncioDraft) => Promise<void>; msg: string
}) {
  const [ativo, setAtivo] = useState<string | null>(null)
  const [sel, setSel] = useState(TODOS)
  const [busca, setBusca] = useState('')
  const l = produtos.find((x) => x.id === ativo)
  const salvo = useMemo(() => (l ? doProduto(list, l.name) : null), [l, list])
  const [ficha, setFicha] = useState<FichaAnuncio>(() => salvo?.ficha ?? { medidas: '', material: '', cuidados: '', linkStl: '' })
  const [texto, setTexto] = useState<TextoAnuncio>({ titulo: '', descricao: '', fotos: '' })
  const [colado, setColado] = useState('')
  const [nota, setNota] = useState('')
  const [erro, setErro] = useState('')
  const canalSel = sel === TODOS ? null : (sel as CanalAnuncio)
  // Trocar de produto ou de canal carrega o que estava salvo (o que não foi salvo some, como nas outras telas de escolha).
  useEffect(() => {
    if (!salvo) return
    setFicha(salvo.ficha); setTexto(canalSel ? salvo.textos[canalSel] : { titulo: '', descricao: '', fotos: '' }); setColado(''); setErro('')
  }, [ativo, sel, list]) // eslint-disable-line react-hooks/exhaustive-deps

  const usados = produtosComAnuncio(list)
  const travado = !!l && !!plano && usados.length >= limite(plano, 'anuncios') && !usados.includes(foldText(l.name.trim()))
  const cadastro = canalSel ? canais.find((c) => foldText(c.nome) === foldText(canalSel)) : undefined
  const pc = l ? precoNoCanal(l, cadastro, imposto) : null
  const prompt = l && canalSel ? promptAnuncio({ produto: l.name, canal: canalSel, ficha, gramas: l.grams, custoCents: l.unit > 0 ? l.unit : null, precoCents: pc?.preco ?? null, sobraCents: pc?.sobra ?? null }) : ''

  const salvar = async (canal: AnuncioDraft['canal'], dados: FichaAnuncio | TextoAnuncio) => {
    if (!l) return
    if (canal !== FICHA) { const e = validarTexto(canal, dados as TextoAnuncio); if (e.length) { setErro(e[0]); return } }
    setErro(''); setNota('')
    try { await onSalvar({ produto: l.name, canal, dados }); setNota(canal === FICHA ? 'Ficha salva.' : `Anúncio do ${canal} salvo.`) } catch (e) { setErro((e as Error).message) }
  }
  const separar = () => {
    const r = lerResposta(colado)
    if (!r) { setErro('Não achei "TÍTULO:" e "DESCRIÇÃO:" no texto colado. Cole a resposta inteira da IA.'); return }
    setTexto(r); setErro(''); setNota('Título, descrição e fotos preenchidos. Confira e salve.')
  }
  const copiar = (t: string, o: string) => { void navigator.clipboard?.writeText(t).then(() => setNota(`${o} copiado.`), () => setNota('Não deu para copiar neste navegador.')) }
  const abrir = (id: string) => { setAtivo(id); setNota(''); irParaTopo('anuncio-topo') }

  const termo = foldText(busca.trim())
  const itens = produtos.filter((p) => !termo || foldText(p.name).includes(termo)).map((p) => {
    const prontos = canaisProntos(list, p.name)
    return { id: p.id, titulo: p.name, sub: prontos.length ? `Pronto: ${prontos.join(', ')}` : 'Sem anúncio', valor: p.unit > 0 ? money(p.unit) : undefined, nota: p.unit > 0 ? 'custo' : undefined }
  })

  const form = !l ? (
    <section className="card2" id="anuncio-topo" tabIndex={-1}>
      <h2>Anúncios</h2>
      <p className="note">Escolha um produto na lista. Para cada canal, o app monta o pedido para a IA já com o custo, o preço e as taxas do canal. Você cola a resposta e sai com título, descrição e fotos prontos para o Mercado Livre e a Shopee.</p>
      {!produtos.length && <p className="note">Você ainda não tem produtos salvos. Calcule e salve um produto primeiro.</p>}
    </section>
  ) : (
    <section className="card2 anuncio" id="anuncio-topo" tabIndex={-1}>
      <h2>{l.name}</h2>
      <BotoesCanal nomes={CANAIS_ANUNCIO.map((c) => c.nome)} sel={sel} onSel={(n) => { setSel(n); setNota('') }} primeiro={{ rotulo: 'Ficha', selo: '≡' }} />
      <div className="hero resumo3" aria-live="polite">
        <div><small>Custo</small><strong>{l.unit > 0 ? money(l.unit) : '—'}</strong></div>
        <div><small>{canalSel ? `Preço no ${canalSel}` : 'Preço'}</small><strong>{pc?.preco != null ? money(pc.preco) : '—'}</strong></div>
        <div><small>Sobra por venda</small><strong className={pc?.sobra != null && pc.sobra < 0 ? 'loss' : undefined}>{pc?.sobra != null ? money(pc.sobra) : '—'}</strong></div>
      </div>
      {travado && <div className="chamadaconta"><strong>Plano Grátis: anúncios para 1 produto, para testar</strong><p>Você já usou o seu em outro produto. Para fazer de todos, assine o Comunidade.</p><a className="btnlink" href="#/planos">Ver planos</a></div>}
      <Aviso erro={erro || msg} info={nota} />

      {!canalSel ? (
        <form onSubmit={(e) => { e.preventDefault(); void salvar(FICHA, ficha) }} noValidate>
          <p className="note">Preencha uma vez: vale para todos os canais e entra no pedido para a IA.</p>
          <div className="pair">
            <Fld caixa label="Medidas" info="Largura x profundidade x altura, em milímetros. Medida certa evita devolução." mode="text" value={ficha.medidas} onChange={(v) => setFicha({ ...ficha, medidas: v })} placeholder="Ex.: 120 x 40 x 30 mm" maxLength={120} />
            <Fld caixa label="Material e cores" info="O material (PLA, PETG...) e as cores que você vende." mode="text" value={ficha.material} onChange={(v) => setFicha({ ...ficha, material: v })} placeholder="Ex.: PLA, preto ou branco" maxLength={120} />
          </div>
          <Fld label="Cuidados de uso" info="O que o comprador precisa saber: calor, sol, lavar, peso que aguenta.">
            <textarea rows={2} maxLength={400} value={ficha.cuidados} onChange={(e) => setFicha({ ...ficha, cuidados: e.target.value })} placeholder="Ex.: não deixar no sol nem perto de calor; lavar à mão" />
          </Fld>
          <Fld label="Link do STL (opcional)" info="Onde está o arquivo da peça (MakerWorld, Printables ou o seu)." mode="text" value={ficha.linkStl} onChange={(v) => setFicha({ ...ficha, linkStl: v })} placeholder="https://" maxLength={500} />
          <button type="submit" className="primary salvarfim" disabled={travado}>Salvar ficha</button>
        </form>
      ) : (
        <>
          <h3>1. Peça para a IA</h3>
          <PromptDica texto={prompt} acao={<a className="btnlink dica-copiar" href={linkClaude(prompt)} target="_blank" rel="noopener noreferrer">Abrir no Claude</a>} />
          <p className="note">Ou cole no ChatGPT ou em outra IA. Ligue a busca na web para ela conferir as regras atuais do canal.</p>
          <h3>2. Cole a resposta</h3>
          <Fld caixa={false} label="Resposta da IA" info="Cole a resposta inteira. O app separa o título, a descrição e as fotos.">
            <textarea rows={4} value={colado} onChange={(e) => setColado(e.target.value)} placeholder="TÍTULO: ...&#10;DESCRIÇÃO: ...&#10;FOTOS: ..." />
          </Fld>
          <p className="rowacts"><button type="button" onClick={separar} disabled={!colado.trim()}>Separar título e descrição</button></p>
          <h3>3. Anúncio do {canalSel}</h3>
          <form onSubmit={(e) => { e.preventDefault(); void salvar(canalSel, texto) }} noValidate>
            <Fld caixa label={`Título (${texto.titulo.trim().length} de ${limiteTitulo(canalSel)})`} info={`Limite do ${canalSel}: ${limiteTitulo(canalSel)} caracteres. Comece pelo que o comprador digita na busca.`}
              mode="text" value={texto.titulo} onChange={(v) => setTexto({ ...texto, titulo: v })} missing={texto.titulo.trim().length > limiteTitulo(canalSel)} />
            <Fld label="Descrição"><textarea rows={6} maxLength={5000} value={texto.descricao} onChange={(e) => setTexto({ ...texto, descricao: e.target.value })} /></Fld>
            <Fld label="Fotos para tirar" info="A lista de fotos que a IA sugeriu. Tire da peça impressa de verdade, com luz de janela."><textarea rows={4} maxLength={2000} value={texto.fotos} onChange={(e) => setTexto({ ...texto, fotos: e.target.value })} /></Fld>
            <p className="rowacts">
              <button type="button" onClick={() => copiar(texto.titulo, 'Título')} disabled={!texto.titulo.trim()}>Copiar título</button>
              <button type="button" onClick={() => copiar(texto.descricao, 'Descrição')} disabled={!texto.descricao.trim()}>Copiar descrição</button>
            </p>
            <button type="submit" className="primary salvarfim" disabled={travado}>Salvar anúncio do {canalSel}</button>
          </form>
        </>
      )}
    </section>
  )

  return (
    <FormComLista larga form={form} lista={
      <section className="card2">
        <TituloLista titulo="Produtos" n={produtos.length} />
        <input type="search" className="pendsearch" placeholder="Buscar produto" aria-label="Buscar produto" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <ListaLateral itens={itens} ativo={ativo} onAbrir={abrir} rotulo={(x) => `Abrir anúncios de ${x.titulo}`} />
        {!itens.length && <p className="note">{busca.trim() ? 'Nenhum produto com esse nome.' : 'Nenhum produto salvo ainda.'}</p>}
      </section>
    } />
  )
}
