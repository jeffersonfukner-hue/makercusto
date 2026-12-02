// Nova compra (Financeiro > Compras): um lugar só para lançar o que foi comprado. Regras em domain/compras.ts.
import { useState } from 'react'
import { Aviso } from './Aviso'
import { Combo, DateParts, Fld, Label } from './Campos'
import { Acao } from './Icones'
import { BotaoExcluir } from './Janela'
import { ListaFaltas, useConferir } from './Pendencias'
import { Tabela } from './Tabela'
import { AJUDA } from './ajuda'
import {
  aPrazo, dividirParcelas, ondeComprou, TIPOS_LOCAL, type TipoLocal, totalPago, insumosDaCompra, rolosDaCompra, FORMAS, faltasCompra, itemVazio, somarMeses, totalCompra, totalItem, ultimaCompra,
  type Compra, type CompraDraft, type FormaPagamento, type ItemCompra, type TipoItem,
} from './domain/compras'
import { categoriasUsadas, mesDe, nomeMes, type Lancamento } from './domain/financeiro'
import { MATERIALS } from './domain/filament'
import { BRANDS, COLORS, MARKETPLACES, mergeOptions } from './domain/catalogo'
import type { Socio } from './domain/socios'
import { nomeContaFin, vencimentoFatura, type ContaFin } from './domain/contasFin'
import { donoTexto, opcoesContaFin } from './ContasFin'
import type { Supply } from './domain/supply'
import { centavosTexto, diaBR, money, paraCentavos } from './format'

type FormItem = { tipo: TipoItem; qtd: string; preco: string; material: string; marca: string; cor: string; peso: string; nome: string; categoria: string; link: string; porEmbalagem: string }
type Form = { data: string; tipoLocal: TipoLocal; local: string; loja: string; link: string; contaFinId: string; forma: FormaPagamento; parcelas: string; primeiroVenc: string; socioId: string; devolver: boolean; frete: string; totalComJuros: string; itens: FormItem[] }
const novoItem = (tipo: TipoItem = 'filamento'): FormItem => {
  const i = itemVazio(tipo)
  return { tipo, qtd: '1', preco: '', material: i.material, marca: '', cor: '', peso: '1000', nome: '', categoria: '', link: '', porEmbalagem: '1' }
}
const vazio = (data: string): Form => ({ data, tipoLocal: 'marketplace', local: '', loja: '', link: '', contaFinId: '', forma: 'pix', parcelas: '1', primeiroVenc: '', socioId: '', devolver: true, frete: '', totalComJuros: '', itens: [novoItem()] })
const num = (s: string) => (s.trim() === '' ? NaN : Number(s))
const paraItem = (f: FormItem): ItemCompra => ({
  tipo: f.tipo, qtd: f.tipo === 'outro' ? 1 : num(f.qtd), precoCents: paraCentavos(f.preco), material: f.material, marca: f.marca, cor: f.cor, pesoG: num(f.peso),
  nome: f.nome, categoria: f.categoria, link: f.link, porEmbalagem: f.tipo === 'insumo' ? num(f.porEmbalagem) : 1,
})
const paraDraft = (f: Form, ref: string): CompraDraft => ({
  ref, data: f.data, tipoLocal: f.tipoLocal, local: f.local, loja: f.tipoLocal === 'marketplace' ? f.loja : '', link: f.link, contaFinId: f.contaFinId, forma: f.forma, parcelas: aPrazo(f.forma) ? num(f.parcelas) : 1, primeiroVenc: aPrazo(f.forma) ? f.primeiroVenc : '',
  socioId: f.socioId, devolver: f.devolver, freteCents: paraCentavos(f.frete, 0), itens: f.itens.map(paraItem), obs: '',
  jurosCents: juros(f),
})
/** Juros = total pago com juros (se informado) menos o valor da compra. Negativo vira erro na validação. */
function juros(f: Form): number {
  if (!aPrazo(f.forma) || !f.totalComJuros.trim()) return 0
  const base = totalCompra({ itens: f.itens.map(paraItem), freteCents: paraCentavos(f.frete, 0) })
  const pago = paraCentavos(f.totalComJuros)
  return Number.isFinite(pago) && Number.isFinite(base) ? pago - base : NaN
}
const novaRef = () => `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
const TIPOS: { value: TipoItem; label: string }[] = [{ value: 'filamento', label: 'Filamento' }, { value: 'insumo', label: 'Insumo (vai para o estoque)' }, { value: 'outro', label: 'Outro (despesa)' }]
const resumoItens = (c: Compra) => c.itens.map((i) => i.tipo === 'filamento' ? `${i.qtd}× ${[i.material, i.cor, i.marca].filter(Boolean).join(' ')}` : `${i.tipo === 'insumo' ? `${i.qtd}× ` : ''}${i.nome}`).join(', ')
export const formaTexto = (c: Pick<Compra, 'forma' | 'parcelas'>) => `${FORMAS.find((x) => x.value === c.forma)?.label ?? c.forma}${aPrazo(c.forma) && c.parcelas > 1 ? ` ${c.parcelas}x` : ''}`

export function Compras({ mes, hoje, compras, socios, contasFin = [], insumos, lancs, listas, onSalvar, onExcluir }: {
  mes: string; hoje: string; compras: Compra[]; socios: Socio[]; contasFin?: ContaFin[]; insumos: Supply[]; lancs: Lancamento[]
  listas: { marcas: string[]; cores: string[]; fornecedores: string[] }
  onSalvar: (d: CompraDraft) => Promise<void>; onExcluir: (c: Compra) => Promise<void>
}) {
  const [f, setF] = useState<Form>(() => vazio(mesDe(hoje) === mes ? hoje : `${mes}-01`))
  const [ref, setRef] = useState(novaRef)
  const [nota, setNota] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [conferindo, setConferindo] = useState(false)
  const [erro, setErro] = useState('')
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
  const setItem = (n: number, p: Partial<FormItem>) => set({ itens: f.itens.map((x, i) => (i === n ? { ...x, ...p } : x)) })
  // Listas prontas (do app) + as da pessoa; o que ela digitar de novo entra na lista dela ao salvar a compra.
  const tl = TIPOS_LOCAL.find((t) => t.value === f.tipoLocal) ?? TIPOS_LOCAL[0]
  const naMarketplace = f.tipoLocal === 'marketplace'
  const locais = naMarketplace ? MARKETPLACES : mergeOptions([], [...listas.fornecedores, ...compras.filter((x) => x.tipoLocal === f.tipoLocal).map((x) => x.local)])
  const lojas = [...new Set(compras.filter((x) => x.local.toLowerCase() === f.local.trim().toLowerCase()).map((x) => x.loja).filter(Boolean))]
  const marcas = mergeOptions(BRANDS, listas.marcas)
  const cores = mergeOptions(COLORS, listas.cores)
  const nomesInsumo = insumos.map((s) => s.name)
  const categorias = categoriasUsadas(lancs, [])
  const parcelas = aPrazo(f.forma) && Number.isFinite(pago) && pago > 0 ? dividirParcelas(pago, Math.max(1, num(f.parcelas) || 1)) : []
  // Salvar em dois passos: confere (mostra o que vai acontecer) e confirma. Resultado sempre visível: salvo ou o erro.
  const conferir = () => { setNota(''); setErro(''); if (c.conferir()) setConferindo(true) }
  const salvar = async () => {
    setSalvando(true); setErro('')
    try {
      await onSalvar(draft)
      setF(vazio(f.data)); setRef(novaRef()); c.limpar(); setConferindo(false)
      setNota(`Compra salva: ${money(pago)} em ${ondeComprou(draft)}. Rolos, estoque e lançamentos já foram atualizados.${mesDe(draft.data) !== mes ? ` Ela aparece na lista de ${nomeMes(mesDe(draft.data))}.` : ''}`)
      window.setTimeout(() => document.getElementById('compra-aviso')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
    } catch (e) { window.setTimeout(() => document.getElementById('compra-aviso')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50); setErro(`Não foi salva: ${(e as Error).message} Se o erro continuar, recarregue a página (pode ser versão antiga do app).`) } finally { setSalvando(false) }
  }
  const resumoConfirmar = () => {
    const rolos = rolosDaCompra(draft).length
    const est = insumosDaCompra(draft)
    const partes = [
      `${money(pago)} em ${ondeComprou(draft)}${draft.jurosCents > 0 ? ` (${money(total)} + ${money(draft.jurosCents)} de juros)` : ''}`,
      aPrazo(draft.forma) ? `${parcelas.length}× no ${cartaoEscolhido ? nomeContaFin(cartaoEscolhido) : FORMAS.find((x) => x.value === draft.forma)?.label.toLowerCase()}, a partir de ${diaBR(draft.primeiroVenc)}${draft.socioId ? '' : cartaoEscolhido ? ' (entra na fatura, em Contas)' : ' (vai para Contas a pagar)'}` : `pago em ${diaBR(draft.data)}${fin(draft.contaFinId) ? ` com ${nomeContaFin(fin(draft.contaFinId)!)}` : ''}`,
      rolos ? `${rolos} ${rolos === 1 ? 'rolo entra' : 'rolos entram'} em Filamentos` : '',
      ...est.map((i) => `${i.qtd} × ${i.nome} ${i.qtd === 1 ? 'entra' : 'entram'} no estoque (${money(i.custoCents)} cada)`),
      draft.socioId ? `pago por ${socios.find((s) => s.id === draft.socioId)?.nome ?? 'sócio'}${draft.devolver ? ', a devolver' : ', como investimento'}` : '',
    ].filter(Boolean)
    return partes
  }
  const doMes = compras.filter((x) => mesDe(x.data) === mes)
  return (
    <>
      <section className="card2">
        <h2>Nova compra</h2>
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

          <h3>Itens</h3>
          {f.itens.map((it, n) => {
            const id = (k: string) => c.id(`item-${n}-${k}`)
            const falta = (k: string) => c.falta(`item-${n}-${k}`)
            const ult = it.tipo === 'filamento' ? ultimaCompra(compras, it) : null
            return (
              <fieldset key={n} className="itemcompra"><legend>Item {n + 1}</legend>
                <div className="pair">
                  <Fld label="Tipo"><select value={it.tipo} onChange={(e) => setItem(n, { ...novoItem(e.target.value as TipoItem), qtd: it.qtd, preco: it.preco })}>{TIPOS.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select></Fld>
                  {it.tipo === 'filamento' ? (
                    <Fld id={id('material')} missing={falta('material')} label="Material"><select value={it.material} onChange={(e) => setItem(n, { material: e.target.value })}>{MATERIALS.map((m) => <option key={m}>{m}</option>)}</select></Fld>
                  ) : it.tipo === 'insumo' ? (
                    <div className="field"><Label htmlFor={id('nome')} info={AJUDA.insumoCompra}>Insumo</Label>
                      <Combo id={id('nome')} missing={falta('nome')} value={it.nome} onChange={(v) => setItem(n, { nome: v })} options={nomesInsumo} placeholder="Ex.: Argola de chaveiro" /></div>
                  ) : (
                    <Fld id={id('nome')} missing={falta('nome')} label="O que foi" mode="text" value={it.nome} onChange={(v) => setItem(n, { nome: v })} placeholder="Ex.: espátula, bicos" maxLength={60} />
                  )}
                </div>
                {it.tipo === 'filamento' && (
                  <div className="pair">
                    <div className="field"><Label htmlFor={id('marca')} info={AJUDA.marcaCompra}>Marca (opcional)</Label>
                      <Combo id={id('marca')} value={it.marca} onChange={(v) => setItem(n, { marca: v })} options={marcas} placeholder="Ex.: Voolt3D" /></div>
                    <div className="field"><Label htmlFor={id('cor')}>Cor</Label>
                      <Combo id={id('cor')} missing={falta('cor')} value={it.cor} onChange={(v) => setItem(n, { cor: v })} options={cores} placeholder="Ex.: Verde" /></div>
                  </div>
                )}
                <div className="pair">
                  {it.tipo !== 'outro' && <Fld id={id('qtd')} missing={falta('qtd')} label={it.tipo === 'filamento' ? 'Quantos rolos' : 'Quantidade'} mode="numeric" value={it.qtd} onChange={(v) => setItem(n, { qtd: v.replace(/\D/g, '').slice(0, 4) })} />}
                  <Fld id={id('preco')} missing={falta('preco')} label={it.tipo === 'outro' ? 'Valor' : it.tipo === 'filamento' ? 'Preço de cada rolo' : 'Preço de cada'} unit="R$" value={it.preco} onChange={(v) => setItem(n, { preco: v })} />
                  {it.tipo === 'insumo' && <Fld id={id('porEmbalagem')} missing={falta('porEmbalagem')} label="Unidades em cada" info={AJUDA.porEmbalagem} mode="numeric" value={it.porEmbalagem} onChange={(v) => setItem(n, { porEmbalagem: v.replace(/\D/g, '').slice(0, 5) })} />}
                  {it.tipo === 'filamento' && <Fld id={id('peso')} missing={falta('peso')} label="Peso do rolo" unit="g" mode="numeric" value={it.peso} onChange={(v) => setItem(n, { peso: v.replace(/\D/g, '').slice(0, 5) })} />}
                  {it.tipo === 'outro' && (
                    <div className="field"><Label htmlFor={id('categoria')} info={AJUDA.categoriaDespesa}>Categoria</Label>
                      <Combo id={id('categoria')} value={it.categoria} onChange={(v) => setItem(n, { categoria: v })} options={categorias} placeholder="Ex.: Peças e ferramentas" /></div>
                  )}
                </div>
                <Fld id={id('link')} missing={falta('link')} label="Link do anúncio (opcional)" info={AJUDA.linkCompra} mode="text" value={it.link} onChange={(v) => setItem(n, { link: v })} placeholder="Cole o link para comprar de novo" maxLength={300} />
                {ult && <p className="note">Última compra deste filamento: {ult.loja}, {money(ult.precoCents)} o rolo, em {diaBR(ult.data)}{ult.link && <> · <a href={ult.link} target="_blank" rel="noopener noreferrer">abrir anúncio</a></>}.</p>}
                <p className="rowacts">
                  <span className="note">Item: {Number.isFinite(totalItem(paraItem(it))) ? money(totalItem(paraItem(it))) : '-'}</span>
                  {f.itens.length > 1 && <button type="button" onClick={() => set({ itens: f.itens.filter((_, i) => i !== n) })}>Tirar item</button>}
                </p>
              </fieldset>
            )
          })}
          <p className="rowacts"><button type="button" onClick={() => set({ itens: [...f.itens, novoItem(f.itens[f.itens.length - 1]?.tipo ?? 'filamento')] })} disabled={f.itens.length >= 30}>Adicionar item</button></p>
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
                <button type="button" className="primary" onClick={() => void salvar()} disabled={salvando}>{salvando ? 'Salvando...' : 'Confirmar e salvar'}</button>
              </p>
            </div>
          ) : <p className="rowacts"><button type="submit" className="primary">Salvar compra</button></p>}
          <div id="compra-aviso"><Aviso info={nota} erro={erro} /></div>
        </form>
      </section>
      <section className="card2">
        <h2>Compras de {nomeMes(mes)}</h2>
        {doMes.length ? (
          <Tabela chave={(x) => x.id} linhas={doMes} colunas={[
            { titulo: 'Data', cel: (x) => diaBR(x.data) }, { titulo: 'Onde', cel: (x) => x.link ? <a href={x.link} target="_blank" rel="noopener noreferrer">{ondeComprou(x)}</a> : ondeComprou(x) },
            { titulo: 'Itens', cel: (x) => resumoItens(x) }, { titulo: 'Pagamento', cel: (x) => `${formaTexto(x)}${fin(x.contaFinId) ? ` · ${nomeContaFin(fin(x.contaFinId)!)}` : ''}${x.socioId ? ` · ${donoTexto(x.socioId, socios)}` : ''}` },
            { titulo: 'Total', cel: (x) => money(totalCompra(x)), cls: () => 'num' },
          ]} acoes={(x) => <BotaoExcluir nome={`compra de ${money(totalCompra(x))} em ${ondeComprou(x)}`} onConfirm={() => void onExcluir(x)} />} />
        ) : <p className="note">Nenhuma compra lançada neste mês.</p>}
        <p className="note">Excluir a compra tira os lançamentos dela, os rolos que ainda não foram usados e devolve o estoque. Para corrigir uma compra, exclua e lance de novo.</p>
      </section>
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
