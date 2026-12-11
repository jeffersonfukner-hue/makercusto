// Nova compra (Financeiro > Movimentos > Comprei material): um lugar só para lançar o que foi comprado. Regras em domain/compras.ts.
import { ItensCompra, novoItem, paraItem, type FormItem } from './ItensCompra'
import { useLista } from './CampoLista'
import { lerNota, lerNotaXml, marketplaceDaNota, sugerirItem, type Nota } from './domain/notaFiscal'
import { titleCase } from './domain/texto'
import { ICONES } from './Icones'
import { useRef, useState } from 'react'
import { Aviso } from './Aviso'
import { Combo, DateParts, Fld, Info, Label } from './Campos'
import { Acao } from './Icones'
import { BotaoConfirmar } from './Janela'
import { Ficha, FormComLista, irParaTopo, ListaLateral, TituloLista, useDestaque } from './FormLista'
import { ListaFaltas, useConferir } from './Pendencias'
import { Tabela } from './Tabela'
import { AJUDA } from './ajuda'
import {
  aPrazo, dividirParcelas, ondeComprou, TIPOS_LOCAL, type TipoLocal, totalPago, insumosDaCompra, rolosDaCompra, FORMAS, faltasCompra, somarMeses, totalCompra, totalItem,
  normalizarCompra, type Compra, type CompraDraft, type FormaPagamento,
} from './domain/compras'
import type { PlanoEdicao } from './domain/editarCompra'
import { mesDe, nomeMes, type Lancamento } from './domain/financeiro'
import { AnexoComprovante } from './Comprovantes'
import { avisoValorComprovante, contaDoComprovante, ligadoACompra, type Comprovante, type ComprovanteDraft, type DadosComprovante } from './domain/comprovante'
import { MARKETPLACES, mergeOptions } from './domain/catalogo'
import type { Socio } from './domain/socios'
import { nomeContaFin, vencimentoFatura, type ContaFin } from './domain/contasFin'
import { donoTexto, opcoesContaFin } from './ContasFin'
import { centavosTexto, diaBR, money, paraCentavos } from './format'

type Form = { chaveNf: string; data: string; tipoLocal: TipoLocal; local: string; loja: string; link: string; contaFinId: string; forma: FormaPagamento; parcelas: string; primeiroVenc: string; socioId: string; devolver: boolean; frete: string; totalComJuros: string; itens: FormItem[] }
const vazio = (data: string): Form => ({ chaveNf: '', data, tipoLocal: 'marketplace', local: '', loja: '', link: '', contaFinId: '', forma: 'pix', parcelas: '1', primeiroVenc: '', socioId: '', devolver: true, frete: '', totalComJuros: '', itens: [] })
const num = (s: string) => (s.trim() === '' ? NaN : Number(s))
const paraDraft = (f: Form, ref: string): CompraDraft => ({
  ref, chaveNf: f.chaveNf, data: f.data, tipoLocal: f.tipoLocal, local: f.local, loja: f.tipoLocal === 'marketplace' ? f.loja : '', link: f.link, contaFinId: f.contaFinId, forma: f.forma, parcelas: aPrazo(f.forma) ? num(f.parcelas) : 1, primeiroVenc: aPrazo(f.forma) ? f.primeiroVenc : '',
  socioId: f.socioId, devolver: f.devolver, freteCents: paraCentavos(f.frete, 0), itens: f.itens.map(paraItem), obs: '',
  jurosCents: juros(f),
})
/** Nota fiscal lida vira o formulário da compra: data, marketplace, loja, frete e os itens (filamento, insumo ou equipamento). */
function notaParaForm(n: Nota, arquivo: string, base: Form, listas: { cores: string[]; materiais: string[]; marcas: string[] }): Form {
  const mk = marketplaceDaNota(n, arquivo)
  const t = (c: number) => centavosTexto(c)
  const itens: FormItem[] = n.itens.map((i) => {
    const s = sugerirItem(i, listas)
    return { ...novoItem(s.tipo), qtd: String(s.qtd), preco: t(s.unitCents), material: s.material || 'PLA', cor: s.cor, marca: s.marca, peso: s.pesoG ? String(s.pesoG) : '1000', nome: s.nome, categoria: s.categoria }
  })
  return { ...base, chaveNf: n.chave, data: n.data || base.data, tipoLocal: mk ? 'marketplace' : 'online', local: mk || titleCase(n.emitente.toLowerCase()), loja: mk ? titleCase(n.emitente.toLowerCase()) : '',
    frete: n.freteCents ? t(n.freteCents) : '', itens, totalComJuros: '' }
}
/** Juros = total pago com juros (se informado) menos o valor da compra. Negativo vira erro na validação. */
function juros(f: Form): number {
  if (!aPrazo(f.forma) || !f.totalComJuros.trim()) return 0
  const base = totalCompra({ itens: f.itens.map(paraItem), freteCents: paraCentavos(f.frete, 0) })
  const pago = paraCentavos(f.totalComJuros)
  return Number.isFinite(pago) && Number.isFinite(base) ? pago - base : NaN
}
/** Compra salva de volta no formulário, para editar. */
const compraParaForm = (x: Compra): Form => ({
  chaveNf: x.chaveNf ?? '', data: x.data, tipoLocal: x.tipoLocal, local: x.local, loja: x.loja, link: x.link, contaFinId: x.contaFinId, forma: x.forma, parcelas: String(x.parcelas), primeiroVenc: x.primeiroVenc,
  socioId: x.socioId, devolver: x.socioId ? x.devolver : true, frete: x.freteCents ? centavosTexto(x.freteCents) : '', totalComJuros: x.jurosCents > 0 ? centavosTexto(totalPago(x)) : '',
  itens: x.itens.map((i) => ({ tipo: i.tipo, qtd: String(i.qtd), preco: centavosTexto(i.precoCents), material: i.material, marca: i.marca, cor: i.cor, peso: String(i.pesoG || 1000), nome: i.nome, categoria: i.categoria, link: i.link, porEmbalagem: String(i.porEmbalagem || 1) })),
})
const novaRef = () => `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
const resumoItens = (c: Compra) => c.itens.map((i) => i.tipo === 'filamento' ? `${i.qtd}× ${[i.material, i.cor, i.marca].filter(Boolean).join(' ')}` : `${i.tipo === 'insumo' ? `${i.qtd}× ` : ''}${i.nome}`).join(', ')
export const formaTexto = (c: Pick<Compra, 'forma' | 'parcelas'>) => `${FORMAS.find((x) => x.value === c.forma)?.label ?? c.forma}${aPrazo(c.forma) && c.parcelas > 1 ? ` ${c.parcelas}x` : ''}`

export function Compras({ mes, hoje, compras, socios, contasFin = [], listas, onSalvar, onEditar, onPrever, onExcluir, comprovantes = [], onAnexarComp, abrirCompra, editarAoAbrir = false }: {
  mes: string; hoje: string; compras: Compra[]; socios: Socio[]; contasFin?: ContaFin[]; abrirCompra?: string // ref ou id: abre direto em leitura (vindo de Movimentos)
  editarAoAbrir?: boolean // com abrirCompra: abre já no formulário, editando
  listas: { marcas: string[]; cores: string[]; fornecedores: string[] }
  onSalvar: (d: CompraDraft) => Promise<void>; onExcluir: (c: Compra) => Promise<void>
  onEditar?: (antiga: Compra, d: CompraDraft) => Promise<void>; onPrever?: (antiga: Compra, d: CompraDraft) => PlanoEdicao
  comprovantes?: Comprovante[]; onAnexarComp?: (d: ComprovanteDraft) => Promise<void>
}) {
  // Comprovante anexado (só à vista): lido no aparelho, ligado à compra ao salvar.
  const [comp, setComp] = useState<DadosComprovante | null>(null)
  const inicial = abrirCompra ? compras.find((x) => x.ref === abrirCompra || x.id === abrirCompra) : undefined
  const editarInicial = !!(inicial && editarAoAbrir && onEditar)
  // Editar compra (11/12/2026): a compra aberta vai para o formulário; a compra nova em andamento fica guardada e volta depois.
  const [editando, setEditando] = useState<Compra | null>(editarInicial ? inicial! : null)
  const [guardada, setGuardada] = useState<{ f: Form; ref: string } | null>(null)
  const [f, setF] = useState<Form>(() => (editarInicial ? compraParaForm(inicial!) : vazio(mesDe(hoje) === mes ? hoje : `${mes}-01`)))
  const [ref, setRef] = useState(() => (editarInicial ? inicial!.ref : novaRef()))
  const [nota, setNota] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [conferindo, setConferindo] = useState(false)
  // Padrão formulário + lista: a compra aberta aparece em leitura no lugar do formulário; a compra em andamento fica guardada.
  const [aberta, setAberta] = useState<string | null>(() => (inicial && !editarInicial ? inicial.id : null))
  const dest = useDestaque(compras.map((x) => x.id))
  const [erro, setErro] = useState('')
  // Importar nota fiscal (PDF do DANFE ou XML): cada nota vira uma compra para conferir. Várias de uma vez entram numa fila.
  const [fila, setFila] = useState<{ form: Form; nome: string }[]>([])
  const [lendo, setLendo] = useState(false)
  const [avisoNota, setAvisoNota] = useState('')
  const arquivoRef = useRef<HTMLInputElement>(null)
  const listasNota = { cores: useLista('cor').opcoes, materiais: useLista('material').opcoes, marcas: useLista('marca').opcoes }
  const importar = async (arquivos: FileList | null) => {
    if (!arquivos?.length) return
    setLendo(true); setAvisoNota(''); setNota(''); setErro('')
    const novas: { form: Form; nome: string }[] = []
    const problemas: string[] = []
    const vistas = new Set(compras.map((x) => x.chaveNf).filter(Boolean))
    for (const a of [...arquivos].slice(0, 30)) {
      try {
        const xml = /\.xml$/i.test(a.name) || a.type.includes('xml')
        const n = xml ? lerNotaXml(await a.text()) : lerNota(await (await import('./lerArquivo')).linhasDoPdf(a))
        if (!n || !n.itens.length) { problemas.push(`${a.name}: não parece uma nota fiscal (DANFE/NF-e).`); continue }
        if (vistas.has(n.chave)) { problemas.push(`${a.name}: essa nota já foi lançada.`); continue }
        vistas.add(n.chave)
        novas.push({ form: notaParaForm(n, a.name, vazio(f.data), listasNota), nome: `${n.emitente} (${diaBR(n.data)})` })
      } catch { problemas.push(`${a.name}: não foi possível ler o arquivo.`) }
    }
    setLendo(false)
    if (arquivoRef.current) arquivoRef.current.value = ''
    if (novas.length) {
      const [p, ...resto] = novas
      setF({ ...p.form, forma: f.forma, contaFinId: f.contaFinId, socioId: f.socioId, devolver: f.devolver }); setRef(novaRef()); c.limpar(); setConferindo(false)
      setFila([...fila, ...resto])
    }
    setAvisoNota([novas.length ? `${novas.length === 1 ? 'Nota lida' : `${novas.length} notas lidas`}: confira os itens (a cor nem sempre vem na nota) e diga como foi pago.${novas.length > 1 ? ' Ao salvar, a próxima entra sozinha.' : ''}` : '', ...problemas].filter(Boolean).join(' '))
  }
  const draft = paraDraft(f, ref)
  const c = useConferir(faltasCompra(draft), 'compra')
  const total = totalCompra(draft)
  const pago = totalPago(draft)
  // "Pago com": cartão vira crédito, marca o dono (empresa ou sócio) e calcula o vencimento da fatura pelo fechamento; conta vira à vista.
  const fin = (id: string) => contasFin.find((x) => x.id === id)
  const set = (p: Partial<Form>) => {
    const n = { ...f, ...p }
    const x = fin(n.contaFinId)
    if ('contaFinId' in p && x) Object.assign(n, x.tipo === 'cartao' ? { forma: 'credito', socioId: x.dono } : { forma: aPrazo(n.forma) ? 'pix' : n.forma, socioId: x.dono })
    if (('contaFinId' in p || 'data' in p) && x?.tipo === 'cartao' && x.fechamento && /^\d{4}-\d{2}-\d{2}$/.test(n.data)) n.primeiroVenc = vencimentoFatura(n.data, x.fechamento, x.vencimento)
    setF(n)
  }
  const cartaoEscolhido = fin(f.contaFinId)?.tipo === 'cartao' ? fin(f.contaFinId) : undefined
  // Listas prontas (do app) + as da pessoa; o que ela digitar de novo entra na lista dela ao salvar a compra.
  const tl = TIPOS_LOCAL.find((t) => t.value === f.tipoLocal) ?? TIPOS_LOCAL[0]
  const naMarketplace = f.tipoLocal === 'marketplace'
  const locais = naMarketplace ? MARKETPLACES : mergeOptions([], [...listas.fornecedores, ...compras.filter((x) => x.tipoLocal === f.tipoLocal).map((x) => x.local)])
  const lojas = [...new Set(compras.filter((x) => x.local.toLowerCase() === f.local.trim().toLowerCase()).map((x) => x.loja).filter(Boolean))]
  const parcelas = aPrazo(f.forma) && Number.isFinite(pago) && pago > 0 ? dividirParcelas(pago, Math.max(1, num(f.parcelas) || 1)) : []
  // Salvar em dois passos: confere (mostra o que vai acontecer) e confirma. Resultado sempre visível: salvo ou o erro.
  const previa = editando && onPrever && c.mostrar.length === 0 && conferindo ? onPrever(editando, draft) : null
  const conferir = () => {
    setNota(''); setErro('')
    if (!c.conferir()) return
    // Na edição, o que não pode (rolo em uso, estoque que já saiu) aparece antes de confirmar.
    const p = editando && onPrever ? onPrever(editando, draft) : null
    if (p?.erros.length) { setErro(`Não dá para salvar assim: ${p.erros.join(' ')}`); return }
    setConferindo(true)
  }
  const editar = (x: Compra) => {
    if (!editando) setGuardada({ f, ref })
    setEditando(x); setF(compraParaForm(x)); setRef(x.ref); setComp(null); setFila([]); setAvisoNota(''); setNota(''); setErro(''); setConferindo(false); c.limpar()
    setAberta(null); irParaTopo('compra-form')
  }
  const sairDaEdicao = () => {
    setEditando(null); setF(guardada?.f ?? vazio(mesDe(hoje) === mes ? hoje : `${mes}-01`)); setRef(guardada?.ref ?? novaRef()); setGuardada(null); setConferindo(false); c.limpar()
  }
  const salvarEdicao = async (antiga: Compra) => {
    setSalvando(true); setErro('')
    try {
      await onEditar!(antiga, draft)
      sairDaEdicao(); setAberta(antiga.id); dest.destacar(antiga.id); irParaTopo('compra-ficha')
      setNota(`Alterações salvas: ${money(pago)} em ${ondeComprou(normalizarCompra(draft))}. Rolos, estoque e lançamentos foram ajustados.`)
    } catch (e) { setErro(`Não foi salva: ${(e as Error).message}`); window.setTimeout(() => document.getElementById('compra-aviso')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50) } finally { setSalvando(false) }
  }
  const salvar = async () => {
    setSalvando(true); setErro('')
    try {
      dest.antesDeCriar()
      await onSalvar(draft)
      let semComp = ''
      if (comp && onAnexarComp && !aPrazo(draft.forma)) {
        try { await onAnexarComp({ ...comp, contaFinId: draft.contaFinId || contaDoComprovante(comp, contasFin)?.id || '', lancamentoId: ligadoACompra(draft.ref) }) }
        catch (e) { semComp = ` O comprovante não foi guardado: ${(e as Error).message} Importe de novo em Movimentos.` }
      }
      setComp(null)
      const [prox, ...resto] = fila
      setF(prox ? { ...prox.form, forma: f.forma, contaFinId: f.contaFinId, socioId: f.socioId, devolver: f.devolver } : vazio(f.data)); setRef(novaRef()); c.limpar(); setConferindo(false)
      setFila(resto)
      if (prox) setAvisoNota(`Próxima nota: ${prox.nome}. Confira e salve.${resto.length ? ` Faltam ${resto.length} depois desta.` : ''}`)
      else setAvisoNota('')
      setNota(`Compra salva: ${money(pago)} em ${ondeComprou(draft)}. Rolos, estoque e lançamentos já foram atualizados.${comp && !semComp && !aPrazo(draft.forma) ? ' Comprovante ligado.' : ''}${mesDe(draft.data) !== mes ? ` Ela aparece na lista de ${nomeMes(mesDe(draft.data))}.` : ''}${semComp}`)
      window.setTimeout(() => document.getElementById('compra-aviso')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
    } catch (e) { dest.cancelar(); window.setTimeout(() => document.getElementById('compra-aviso')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50); setErro(`Não foi salva: ${(e as Error).message} Se o erro continuar, recarregue a página (pode ser versão antiga do app).`) } finally { setSalvando(false) }
  }
  const resumoConfirmar = () => {
    if (editando && previa) return [`${money(pago)} em ${ondeComprou(normalizarCompra(draft))}`, ...previa.resumo]
    const rolos = rolosDaCompra(draft).length
    const est = insumosDaCompra(draft)
    const partes = [
      `${money(pago)} em ${ondeComprou(draft)}${draft.jurosCents > 0 ? ` (${money(total)} + ${money(draft.jurosCents)} de juros)` : ''}`,
      aPrazo(draft.forma) ? `${parcelas.length}× no ${cartaoEscolhido ? nomeContaFin(cartaoEscolhido) : FORMAS.find((x) => x.value === draft.forma)?.label.toLowerCase()}, a partir de ${diaBR(draft.primeiroVenc)}${draft.socioId ? '' : cartaoEscolhido ? ' (entra na fatura, em Contas)' : ' (vai para Contas a pagar)'}` : `pago em ${diaBR(draft.data)}${fin(draft.contaFinId) ? ` com ${nomeContaFin(fin(draft.contaFinId)!)}` : ''}`,
      rolos ? `${rolos} ${rolos === 1 ? 'rolo entra' : 'rolos entram'} em Filamentos` : '',
      ...est.map((i) => `${i.qtd} × ${i.nome} ${i.qtd === 1 ? 'entra' : 'entram'} no estoque (${money(i.custoCents)} cada)`),
      comp && !aPrazo(draft.forma) ? `comprovante de ${money(comp.valorCents)} (${diaBR(comp.data)}) fica ligado a esta compra${avisoValorComprovante(comp, pago) ? '. Atenção: o valor não bate com o total' : ''}` : '',
      draft.socioId ? `pago por ${socios.find((s) => s.id === draft.socioId)?.nome ?? 'sócio'}${draft.devolver ? ', a devolver' : ', como investimento'}` : '',
    ].filter(Boolean)
    return partes
  }
  const doMes = compras.filter((x) => mesDe(x.data) === mes).sort((a, b) => b.data.localeCompare(a.data))
  const pagamentoTexto = (x: Compra) => `${formaTexto(x)}${fin(x.contaFinId) ? ` · ${nomeContaFin(fin(x.contaFinId)!)}` : ''}${x.socioId ? ` · ${donoTexto(x.socioId, socios)}` : ''}`
  const compraAberta = aberta ? compras.find((x) => x.id === aberta) : undefined
  const abrir = (id: string) => { setAberta(id); irParaTopo('compra-ficha') }
  const voltar = () => { setAberta(null); irParaTopo('compra-form') }
  const ficha = (x: Compra) => (
    <Ficha id="compra-ficha" titulo={`Compra em ${ondeComprou(x)}`} linhas={[
      { rotulo: 'Data', valor: diaBR(x.data) }, { rotulo: 'Total', valor: <strong>{money(totalCompra(x))}</strong> },
      { rotulo: 'Pagamento', valor: pagamentoTexto(x) },
      { rotulo: 'Link', valor: x.link && <a href={x.link} target="_blank" rel="noopener noreferrer">abrir o pedido</a> },
      { rotulo: 'Nota fiscal', valor: x.chaveNf ? `nº ${x.chaveNf.slice(25, 34).replace(/^0+/, '')}` : '' },
    ]} acoes={<>
      {onEditar && <button type="button" className="primary" onClick={() => editar(x)}>Editar</button>}
      <BotaoConfirmar label="Excluir" classe="danger" titulo={`Excluir a compra de ${money(totalCompra(x))}?`} acao="Excluir"
        texto="Tira os lançamentos dela, os rolos que ainda não foram usados e devolve o estoque. Não dá para desfazer." onConfirm={() => { void onExcluir(x); setAberta(null) }} />
      <button type="button" onClick={voltar}>{ICONES.mais}<span>{editando ? 'Voltar à edição' : f.itens.length || f.local ? 'Voltar à compra em andamento' : 'Nova compra'}</span></button>
    </>}>
      <h3>Itens</h3>
      <ul className="caixa-lista">{x.itens.map((i, n) => (
        <li key={n}><span className="caixa-nome">{i.tipo === 'filamento' ? `${i.material} ${i.cor}${i.marca ? ` ${i.marca}` : ''}` : i.nome}<small>{i.tipo === 'filamento' ? 'Filamento' : i.tipo === 'insumo' ? 'Insumo' : i.categoria || 'Despesa'}</small></span>
          <span className="caixa-qtd">{i.qtd} × {money(i.precoCents)}</span><strong className="caixa-tot">{money(totalItem(i))}</strong><span /></li>))}</ul>
      <p className="note">Editar ajusta rolos, estoque e lançamentos juntos. Rolo já usado e o que já saiu do estoque ficam protegidos.</p>
      {aberta === x.id && <Aviso info={nota} />}
    </Ficha>
  )
  return (
    <>
      <FormComLista larga form={compraAberta ? ficha(compraAberta) : (
      <section className="card2" id="compra-form" tabIndex={-1}>
        <h2>{editando ? `Editar compra em ${ondeComprou(editando)}` : 'Nova compra'}</h2>
        {editando && <p className="note">Rolos, estoque e lançamentos desta compra se ajustam ao salvar. Rolo já usado e o que já saiu do estoque não podem ficar menores. <button type="button" className="linkish" onClick={sairDaEdicao}>Cancelar edição</button></p>}
        {/* Nota fiscal: lida no aparelho e descartada; da nota fica só a chave (44 números), para não lançar duas vezes. */}
        {!editando && <div className="importnota">
          <span className="lab importlab">Nota fiscal (opcional)<Info label="Importar nota fiscal" text={AJUDA.importarNota} /></span>
          <button type="button" className="importgrande" onClick={() => arquivoRef.current?.click()} disabled={lendo}>{ICONES.abrir}<span>{lendo ? 'Lendo...' : 'Importar nota fiscal (PDF ou XML)'}</span></button>
          <input ref={arquivoRef} type="file" accept="application/pdf,.pdf,.xml,text/xml,application/xml" multiple hidden onChange={(e) => void importar(e.target.files)} />
          {f.chaveNf && <p className="note">Da nota nº {f.chaveNf.slice(25, 34).replace(/^0+/, '')}.{fila.length ? ` ${fila.length} na fila.` : ''} <button type="button" className="linkish" onClick={() => { setF(vazio(f.data)); setFila([]); setAvisoNota('') }}>Descartar</button></p>}
          <Aviso info={avisoNota} />
        </div>}
        <form onSubmit={(e) => { e.preventDefault(); conferir() }} onChange={() => setConferindo(false)} noValidate>
          <div className="pair">
            <Fld id={c.id('tipoLocal')} missing={c.falta('tipoLocal')} label="Onde comprou" info={AJUDA.ondeComprou}>
              <select value={f.tipoLocal} onChange={(e) => set({ tipoLocal: e.target.value as TipoLocal, local: '', loja: '' })}>{TIPOS_LOCAL.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select>
            </Fld>
            <DateParts id={c.id('data')} missing={c.falta('data')} legend="Data da compra" value={f.data} onChange={(v) => set({ data: v })} />
          </div>
          <div className="pair">
            <div className="field">
              <Label htmlFor={c.id('local')}>{tl.campo}</Label>
              <Combo id={c.id('local')} missing={c.falta('local')} value={f.local} onChange={(v) => set({ local: v })} options={locais} placeholder={tl.exemplo} />
            </div>
          {naMarketplace && (
            <div className="field">
              <Label htmlFor={c.id('loja')} info={AJUDA.lojaCompra}>Loja no {f.local.trim()} (opcional)</Label>
              <Combo id={c.id('loja')} missing={c.falta('loja')} value={f.loja} onChange={(v) => set({ loja: v })} options={lojas} placeholder="Nome da loja que vendeu" />
            </div>
          )}
          </div>
          <Fld id={c.id('linkCompra')} missing={c.falta('linkCompra')} label="Link da compra (opcional)" info={AJUDA.linkDaCompra} mode="text" value={f.link} onChange={(v) => set({ link: v })} placeholder="Cole o link do pedido no site" maxLength={300} />
          {contasFin.length > 0 && (
            <Fld label="Pago com" info={AJUDA.pagoComConta}>
              <select value={f.contaFinId} onChange={(e) => set({ contaFinId: e.target.value })}>
                <option value="">Não informar</option>
                {opcoesContaFin(contasFin, socios, f.contaFinId).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </Fld>
          )}
          {onAnexarComp && !editando && !aPrazo(f.forma) && (
            <AnexoComprovante valor={comp} pagoCents={pago} contasFin={contasFin} jaImportados={new Set(comprovantes.map((x) => x.idTransacao).filter(Boolean))}
              onTirar={() => setComp(null)}
              onLido={(d) => {
                setComp(d)
                // À vista: a data do pagamento é a da compra; a conta de onde saiu vem do banco do comprovante, se ainda não foi escolhida.
                const conta = contaDoComprovante(d, contasFin)
                set({ data: d.data, ...(!f.contaFinId && conta ? { contaFinId: conta.id } : {}) })
              }} />
          )}
          <div className="pair">
            <Fld label="Forma de pagamento" info={AJUDA.formaPagamento}>
              <select value={f.forma} onChange={(e) => set({ forma: e.target.value as FormaPagamento })}>{FORMAS.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select>
            </Fld>
            {socios.length > 0 && (
              <Fld label="Pago por" info={AJUDA.pagoPor}>
                <select value={f.socioId} onChange={(e) => set({ socioId: e.target.value })}>
                  <option value="">Caixa da empresa</option>
                  {socios.filter((s) => s.ativo || s.id === f.socioId).map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
                </select>
              </Fld>
            )}
          </div>
          {aPrazo(f.forma) && (
            <div className="pair">
              <Fld id={c.id('parcelas')} missing={c.falta('parcelas')} label="Parcelas" info={AJUDA.parcelas}>
                <select value={f.parcelas} onChange={(e) => set({ parcelas: e.target.value })}>{Array.from({ length: 24 }, (_, i) => <option key={i} value={i + 1}>{i === 0 ? 'À vista (1x)' : `${i + 1}x`}</option>)}</select>
              </Fld>
              <DateParts id={c.id('primeiroVenc')} missing={c.falta('primeiroVenc')} legend={f.forma === 'boleto' ? 'Vencimento do boleto' : 'Vencimento da fatura (1ª parcela)'} info={AJUDA.vencFatura} opcional value={f.primeiroVenc} onChange={(v) => set({ primeiroVenc: v })} />
            </div>
          )}
          {f.socioId && (
            <fieldset className="startpref"><legend>Esse dinheiro volta para o sócio?<span className="sr">. {AJUDA.volta}</span></legend>
              <label><input type="radio" name="compradevolver" checked={f.devolver} onChange={() => set({ devolver: true })} /> Sim, devolver{aPrazo(f.forma) ? ' (em cada vencimento)' : ''}</label>
              <label><input type="radio" name="compradevolver" checked={!f.devolver} onChange={() => set({ devolver: false })} /> Não, fica como investimento</label>
            </fieldset>
          )}

          <ItensCompra itens={f.itens} onChange={(itens) => set({ itens })} base={draft} id={c.id} falta={c.falta}
            compras={compras} />
          <div className="pair">
            <Fld id={c.id('frete')} missing={c.falta('frete')} label="Frete (opcional)" unit="R$" value={f.frete} onChange={(v) => set({ frete: v })} />
            <div className="field"><span className="label">Total da compra</span><strong className="totalcompra">{Number.isFinite(total) ? money(total) : '-'}</strong></div>
          </div>
          {aPrazo(f.forma) && num(f.parcelas) > 1 && (
            <div className="pair">
              <Fld id={c.id('juros')} missing={c.falta('juros')} label="Total pago com juros (opcional)" info={AJUDA.totalComJuros} unit="R$" value={f.totalComJuros} onChange={(v) => set({ totalComJuros: v })} placeholder="Se o parcelado ficou mais caro" />
              {draft.jurosCents > 0 && <div className="field"><span className="label">Juros do parcelamento</span><strong className="totalcompra">{money(draft.jurosCents)}</strong></div>}
            </div>
          )}
          {parcelas.length > 1 && f.primeiroVenc && (
            <p className="note">{parcelas.length} parcelas: {money(parcelas[0])}{parcelas[0] !== parcelas[1] ? ` e ${parcelas.length - 1}× ${money(parcelas[1])}` : ' cada'}, de {diaBR(f.primeiroVenc)} a {diaBR(somarMeses(f.primeiroVenc, parcelas.length - 1))}. Elas aparecem em Contas, para o "Paguei".</p>
          )}
          <ListaFaltas faltas={c.mostrar} prefixo="compra" />
          {conferindo ? (
            <div className="confirmar" role="alert">
              <strong>Confira antes de salvar</strong>
              <ul>{resumoConfirmar().map((x) => <li key={x}>{x}</li>)}</ul>
              <p className="rowacts">
                <button type="button" onClick={() => setConferindo(false)} disabled={salvando}>Voltar e corrigir</button>
                <button type="button" className="primary" onClick={() => void (editando ? salvarEdicao(editando) : salvar())} disabled={salvando}>{salvando ? 'Salvando...' : 'Confirmar e salvar'}</button>
              </p>
            </div>
          ) : <p className="rowacts">{editando && <button type="button" onClick={sairDaEdicao}>Cancelar</button>}<button type="submit" className="primary">{editando ? 'Salvar alterações' : 'Salvar compra'}</button></p>}
          <div id="compra-aviso"><Aviso info={nota} erro={erro} /></div>
        </form>
      </section>
      )} lista={
        <section className="card2">
          <TituloLista titulo={`Compras de ${nomeMes(mes)}`} n={doMes.length} />
          {doMes.length ? (
            <ListaLateral ativo={aberta} destaque={dest.destaque} onAbrir={abrir} rotulo={(k) => `Abrir compra ${doMes.find((x) => x.id === k.id) ? ondeComprou(doMes.find((x) => x.id === k.id)!) : ''}`}
              itens={doMes.map((x) => ({ id: x.id, titulo: ondeComprou(x), sub: `${diaBR(x.data)} · ${resumoItens(x)}`, valor: money(totalCompra(x)), nota: formaTexto(x) }))} />
          ) : <p className="note">Nenhuma compra lançada neste mês.</p>}
        </section>
      } />
    </>
  )
}

/** Parcelas de compras a pagar (cartão e boleto), com o "Paguei". */
export function ParcelasAPagar({ parcelas, hoje, onPagar }: { parcelas: { chave: string; descricao: string; vence: string; valor: number; atrasada: boolean; lancs: Lancamento[] }[]; hoje: string; onPagar: (p: { lancs: Lancamento[]; descricao: string; valor: number }) => void }) {
  if (!parcelas.length) return null
  return (
    <section className="card2">
      <h2>Compras a pagar</h2>
      <Tabela chave={(x) => x.chave} linhas={parcelas} colunas={[
        { titulo: 'Vence', cel: (x) => diaBR(x.vence) }, { titulo: 'Compra', cel: (x) => x.descricao },
        { titulo: 'Valor', cel: (x) => money(x.valor), cls: () => 'num' },
        { titulo: 'Situação', cel: (x) => (x.atrasada ? 'Atrasada' : x.vence === hoje ? 'Vence hoje' : 'A pagar'), cls: (x) => (x.atrasada ? 'loss' : undefined) },
      ]} acoes={(x) => <Acao icone="dinheiro" label={`Paguei ${x.descricao}`} onClick={() => onPagar(x)} />} />
      <p className="note">Faturas dos cartões da empresa (todas as parcelas que vencem juntas) e boletos das compras. Entram no resultado no mês em que você marca "Paguei".</p>
    </section>
  )
}
