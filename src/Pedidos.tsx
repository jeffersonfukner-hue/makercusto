import { Acao, ICONES } from './Icones'
import type { Sinal } from './FichaBase'
import { AcoesFicha, Ficha, FormComLista, ListaLateral, TituloLista, useFormLista } from './FormLista'
import { Adicionar, Bloco } from './Repetir'
import { nomeContaFin, type ContaFin } from './domain/contasFin'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Aviso } from './Aviso'
import { Combo, DateParts, Fld, Info, Label, QuickForm } from './Campos'
import { enderecoVazio } from './domain/endereco'
import { BotaoConfirmar, Modal } from './Janela'
import { Numeros } from './Numeros'
import { ListaFaltas } from './Pendencias'
import { AJUDA } from './ajuda'
import { linkWhatsApp, type Cliente, type ClienteDraft } from './domain/clientes'
import {
  STATUS_PEDIDO, relatorioPedidos, aberto, aplicarBaixa, resumoPorCanal, atrasado, devolverBaixa, diasParaEntrega, faltasPedido, hojeISO, previaBaixa,
  proximoNumero, proximoStatus, resumoPedidos, rotuloStatus, totais, type Pedido, type PedidoDraft, type StatusPedido,
  MOEDAS, type Moeda,
  proximaEtapa, ROTULO_ETAPA, temPersonalizacaoPendente, VERBO_ETAPA, type EtapaPerson,
} from './domain/pedidos'
import type { Pronto } from './domain/prontos'
import { ORIGENS, precoParaMargem, taxasPedido, type Canal, type Imposto } from './domain/canais'
import { Tabela } from './Tabela'
import { ReciboPedido } from './ReciboPedido'
import { ImportarML } from './ImportarML'
import { foldText, titleCase } from './domain/texto'
import type { Linha } from './domain/trabalhos'
import { groupVersions } from './domain/versions'
import { diaBR, money, pct } from './format'
import { ABRIR_PEDIDO } from './domain/avisos'
import { usePalco } from './Layout'
import { PalcoTopo, QuadroEtapas } from './Palco'

type ItemF = { ref: string; nome: string; qtd: string; preco: string; custo: string; personalizacao: string; etapa?: EtapaPerson }
type Form = { clienteId: string; clienteNome: string; data: string; entrega: string; status: StatusPedido; itens: ItemF[]; desconto: string; frete: string; freteGratis: boolean; moeda: Moeda; valorMoeda: string; cotacao: string; valorFinal: string; recebido: string; contaFinId: string; obs: string; canalId: string; origem: string }
type Filtro = 'abertos' | 'atrasados' | 'personalizar' | 'entregues' | 'cancelados' | 'todos'

const t = (c: number) => (c / 100).toFixed(2).replace('.', ',')
const cents = (s: string, vazio = 0) => (s.trim() === '' ? vazio : Math.round(Number(s.replace(/\./g, '').replace(',', '.')) * 100))
const itemVazio = (): ItemF => ({ ref: '', nome: '', qtd: '1', preco: '', custo: '', personalizacao: '' })
const vazio = (canalId = ''): Form => ({ clienteId: '', clienteNome: '', data: hojeISO(), entrega: '', status: 'confirmado', itens: [itemVazio()], desconto: '', frete: '', freteGratis: false, moeda: '', valorMoeda: '', cotacao: '', valorFinal: '', recebido: '', contaFinId: '', obs: '', canalId, origem: '' })
const doPedido = (p: Pedido): Form => ({
  clienteId: p.clienteId, clienteNome: p.clienteNome, data: p.data, entrega: p.entrega, status: p.status, obs: p.obs, canalId: p.canalId, origem: p.origem,
  itens: p.itens.map((i) => ({ ref: '', nome: i.nome, qtd: String(i.qtd), preco: t(i.precoCents), custo: t(i.custoCents), personalizacao: i.personalizacao ?? '', etapa: i.etapa })),
  desconto: p.descontoCents ? t(p.descontoCents) : '', frete: p.freteCents ? t(p.freteCents) : '', freteGratis: p.freteGratis, moeda: p.moeda, valorMoeda: p.valorMoedaCents ? t(p.valorMoedaCents) : '', cotacao: p.cotacao ? String(p.cotacao).replace('.', ',') : '', valorFinal: p.valorFinalCents ? t(p.valorFinalCents) : '', recebido: p.recebidoCents ? t(p.recebidoCents) : '', contaFinId: p.contaFinId,
})
// O canal define as taxas: elas são calculadas aqui e gravadas no pedido (valores da época).
const paraDraft = (f: Form, numero: number, baixas: Pedido['baixas'], canal: Canal | undefined, imp: Imposto): PedidoDraft => {
  const itens = f.itens.map((i) => ({ nome: i.nome, qtd: i.qtd.trim() === '' ? NaN : Number(i.qtd), precoCents: cents(i.preco, NaN), custoCents: cents(i.custo, 0), ...(i.personalizacao.trim() ? { personalizacao: i.personalizacao, etapa: i.etapa } : {}) }))
  const descontoCents = cents(f.desconto)
  const vendas = itens.reduce((t, i) => t + (i.qtd || 0) * (i.precoCents || 0), 0) - (descontoCents || 0)
  const tx = taxasPedido(canal, itens, vendas, imp)
  return {
    numero, clienteId: f.clienteId, clienteNome: f.clienteNome, data: f.data, entrega: f.entrega, status: f.status, obs: f.obs, baixas, itens,
    descontoCents, freteCents: cents(f.frete), freteGratis: f.freteGratis, recebidoCents: cents(f.recebido), contaFinId: f.contaFinId,
    moeda: f.moeda, valorMoedaCents: f.moeda ? cents(f.valorMoeda) : 0, cotacao: f.moeda ? (f.cotacao.trim() ? Number(f.cotacao.replace(',', '.')) : NaN) : 0, valorFinalCents: f.moeda ? cents(f.valorFinal) : 0,
    canalId: canal?.id ?? '', canalNome: canal?.nome ?? '', origem: canal?.tipo === 'direta' ? f.origem : '', taxaCents: tx.taxa, impostoCents: tx.imposto,
  }
}
/** Botão da próxima etapa, como verbo curto (quadro aprovado: "Entregar", "Marcar pronto"). */
const VERBO: Record<StatusPedido, string> = { orcamento: 'Orçamento', confirmado: 'Confirmar', producao: 'Começar a produzir', pronto: 'Marcar pronto', entregue: 'Entregar', cancelado: 'Cancelar' }
/** Só o quanto falta ("em 2 dias", "hoje", "atrasado 3 dias"): para o cartão, que já mostra a data. */
const entregaCurta = (p: Pedido, hoje: string) => {
  const d = diasParaEntrega(p, hoje)
  if (d === null || !aberto(p.status)) return undefined
  return d < 0 ? `atrasado ${-d} ${d === -1 ? 'dia' : 'dias'}` : d === 0 ? 'hoje' : d === 1 ? 'amanhã' : `em ${d} dias`
}
const textoEntrega = (p: Pedido, hoje: string) => {
  const d = diasParaEntrega(p, hoje)
  if (d === null) return 'Sem data de entrega'
  if (!aberto(p.status)) return `Entrega ${diaBR(p.entrega)}`
  if (d < 0) return `Atrasado ${-d} ${d === -1 ? 'dia' : 'dias'} (${diaBR(p.entrega)})`
  return d === 0 ? 'Entrega hoje' : d === 1 ? 'Entrega amanhã' : `Entrega em ${d} dias (${diaBR(p.entrega)})`
}

export function Pedidos({ list, clientes, produtos, prontos, canais, imposto, contasFin = [], onAdd, onUpdate, onRemove, onAddCliente, onProntos, msg }: {
  list: Pedido[]; clientes: Cliente[]; produtos: Linha[]; prontos: Pronto[]; canais: Canal[]; imposto: Imposto; contasFin?: ContaFin[]
  onAdd: (d: PedidoDraft) => Promise<void>; onUpdate: (p: Pedido) => Promise<void>; onRemove: (id: string) => void
  onAddCliente?: (d: ClienteDraft) => Promise<void>; onProntos: (alterados: Pronto[]) => Promise<void>; msg: string
}) {
  const hoje = hojeISO()
  const fl0 = useRef<Pedido | null>(null) // pedido em edição, para a conferência usar o número e as baixas dele
  const [filtro, setFiltro] = useState<Filtro>('abertos')
  const canalPadrao = (canais.find((c) => c.tipo === 'direta') ?? canais[0])?.id ?? ''
  // Padrão formulário + lista (FormLista.tsx): o pedido aberto aparece em leitura no lugar do formulário.
  const draftDe = (x: Form, p: Pedido | null) => paraDraft(x, p?.numero ?? proximoNumero(list), p?.baixas ?? [], canais.find((k) => k.id === x.canalId), imposto)
  const fl = useFormLista<Form, Pedido>({ itens: list, vazio: () => vazio(canalPadrao), paraForm: doPedido, prefixo: 'ped',
    faltas: (x) => faltasPedido(draftDe(x, fl0.current)),
    gravar: async (x, id) => { const p = id ? list.find((k) => k.id === id) ?? null : null; if (p) await onUpdate({ ...draftDe(x, p), id: p.id }); else await onAdd(draftDe(x, null)) },
    depoisDeNovo: (x) => vazio(x.canalId) })
  const { f, setF, c, nota, setNota } = fl
  const editando = fl.editando ? list.find((k) => k.id === fl.editando) ?? null : null
  fl0.current = editando
  const contasRec = contasFin.filter((x) => x.tipo === 'conta' && !x.dono && (x.ativa || x.id === f.contaFinId)).map((x) => ({ value: x.id, label: nomeContaFin(x) }))
  const [rapido, setRapido] = useState<string | null>(null) // janela de cliente novo aberta (com o nome digitado)
  const [pendente, setPendente] = useState<string | null>(null) // cliente recém-cadastrado, à espera do id
  const [baixa, setBaixa] = useState<Pedido | null>(null)
  const [recibo, setRecibo] = useState<Pedido | null>(null)
  const [importarML, setImportarML] = useState(false)
  const [rel, setRel] = useState({ de: hoje.slice(0, 8) + '01', ate: hoje })
  const [aviso, setAviso] = useState('')
  const r = resumoPedidos(list, hoje)
  const porCanal = resumoPorCanal(list, hoje.slice(0, 7))
  const relatorio = relatorioPedidos(list, rel.de, rel.ate)
  const ultimos = useMemo(() => groupVersions(produtos).map((g) => g.latest), [produtos])
  const numero = editando?.numero ?? proximoNumero(list)
  const canal = canais.find((c) => c.id === f.canalId)
  const draft = paraDraft(f, numero, editando?.baixas ?? [], canal, imposto)
  const tot = totais({ ...draft, itens: draft.itens.map((i) => ({ ...i, qtd: i.qtd || 0, precoCents: i.precoCents || 0 })) })
  // Preço de um produto salvo no canal: na venda direta, o preço que você cobra; nos outros, o preço que mantém a margem do produto.
  const precoNoCanal = (l: Linha, c: Canal | undefined) => {
    const base = l.priceIsSuggested ? l.suggested : l.price
    if (!c || c.tipo === 'direta') return base
    const margem = base > 0 ? Math.max(0, Math.round(((base - l.unit) / base) * 100)) : 30
    return precoParaMargem(c, l.unit, margem, imposto) ?? base
  }
  const trocarCanal = (id: string) => {
    const c = canais.find((x) => x.id === id)
    setF({ ...f, canalId: id, itens: f.itens.map((i) => { const l = ultimos.find((x) => x.id === i.ref); return l ? { ...i, preco: t(precoNoCanal(l, c)) } : i }) })
  }

  // Cliente cadastrado pelo + entra escolhido assim que aparece na lista.
  useEffect(() => {
    if (!pendente) return
    const x = clientes.find((y) => foldText(y.nome) === foldText(pendente))
    if (x) { setF((g) => ({ ...g, clienteId: x.id, clienteNome: x.nome })); setPendente(null) }
  }, [clientes, pendente])

  const setItem = (n: number, p: Partial<ItemF>) => setF({ ...f, itens: f.itens.map((x, i) => (i === n ? { ...x, ...p } : x)) })
  const escolherProduto = (n: number, id: string) => {
    const l = ultimos.find((x) => x.id === id)
    if (!l) { setItem(n, { ref: '' }); return }
    setItem(n, { ref: id, nome: l.name, preco: t(precoNoCanal(l, canal)), custo: t(l.unit) })
  }
  const escolherCliente = (nome: string) => {
    const x = clientes.find((y) => foldText(y.nome) === foldText(nome))
    setF({ ...f, clienteNome: x?.nome ?? nome, clienteId: x?.id ?? '' })
  }
  // Pedido salvo fora do filtro atual: mostra todos, para ele aparecer piscando na lista.
  const salvar = async () => { if (!aberto(f.status) && filtro === 'abertos') setFiltro('todos'); await fl.salvar() }
  const novo = fl.novo
  const palco = usePalco()
  const chegou = useRef(false)
  // Veio do botão "Novo pedido" do Painel: já abre o formulário.
  // Vindo do Painel (entregas perto ou atrasadas): abre o pedido pedido.
  useEffect(() => { try { const id = sessionStorage.getItem(ABRIR_PEDIDO); if (id) { sessionStorage.removeItem(ABRIR_PEDIDO); if (list.some((x) => x.id === id)) { chegou.current = true; setFiltro(palco ? 'abertos' : 'todos'); fl.abrir(id) } } } catch { /* sem armazenamento */ } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { try { if (sessionStorage.getItem('makercusto:novo-pedido')) { sessionStorage.removeItem('makercusto:novo-pedido'); chegou.current = true; novo() } } catch { /* sem armazenamento */ } }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Palco: ao entrar, o painel já mostra o pedido aberto mais urgente (uma vez só, e nunca por cima do que a pessoa pediu).
  useEffect(() => {
    if (!palco || chegou.current || !list.length) return
    chegou.current = true
    const p = list.filter((x) => aberto(x.status)).sort((a, b) => (a.entrega || '9999').localeCompare(b.entrega || '9999'))[0]
    if (p && fl.modo.tipo === 'novo') fl.mostrar(p.id)
  }, [palco, list]) // eslint-disable-line react-hooks/exhaustive-deps

  // Mudar de etapa. Cancelado devolve ao estoque o que tinha saído; Entregue oferece tirar do estoque de prontos.
  const mudarStatus = async (p: Pedido, s: StatusPedido) => {
    setAviso('')
    try {
      if (s === 'cancelado' && p.baixas.length) {
        await onProntos(devolverBaixa(prontos, p.baixas))
        await onUpdate({ ...p, status: s, baixas: [] })
        setAviso(`Pedido #${p.numero} cancelado. As peças voltaram para o estoque de prontos.`)
        return
      }
      await onUpdate({ ...p, status: s })
      if (s === 'entregue' && !p.baixas.length && previaBaixa(p, prontos).sai.length) setBaixa({ ...p, status: s })
    } catch (e) { setAviso((e as Error).message) }
  }
  const confirmarBaixa = async (p: Pedido) => {
    const { sai } = previaBaixa(p, prontos)
    try { await onProntos(aplicarBaixa(prontos, sai)); await onUpdate({ ...p, baixas: sai }); setAviso(`Saíram do estoque de prontos: ${sai.map((b) => `${b.qtd} ${b.nome}`).join(', ')}.`) } catch (e) { setAviso((e as Error).message) }
    setBaixa(null)
  }
  const devolver = async (p: Pedido) => {
    try { await onProntos(devolverBaixa(prontos, p.baixas)); await onUpdate({ ...p, baixas: [] }); setAviso('As peças voltaram para o estoque de prontos.') } catch (e) { setAviso((e as Error).message) }
  }

  const visiveis = list.filter((p) => filtro === 'todos' ? true : filtro === 'abertos' ? aberto(p.status) : filtro === 'atrasados' ? atrasado(p, hoje) : filtro === 'personalizar' ? temPersonalizacaoPendente(p)
    : filtro === 'entregues' ? p.status === 'entregue' : p.status === 'cancelado')
  const cliente = (p: Pedido) => clientes.find((x) => x.id === p.clienteId) ?? clientes.find((x) => foldText(x.nome) === foldText(p.clienteNome))

  const mudarEtapa = async (p: Pedido, n: number, etapa: EtapaPerson) => {
    try { await onUpdate({ ...p, itens: p.itens.map((x, i) => (i === n ? { ...x, etapa } : x)) }) } catch (e) { setAviso((e as Error).message) }
  }
  const pendPz = list.filter(temPersonalizacaoPendente).length
  const ficha = (p: Pedido) => {
    const tt = totais(p); const prox = proximoStatus(p.status); const cl = cliente(p)
    const wa = cl && linkWhatsApp(cl.telefone)
    const msgWa = p.status === 'pronto' ? `Olá ${p.clienteNome.split(' ')[0]}! Seu pedido #${p.numero} está pronto.` : `Olá ${p.clienteNome.split(' ')[0]}! Sobre o seu pedido #${p.numero}:`
    const podeBaixar = !p.baixas.length && p.status !== 'cancelado' && previaBaixa(p, prontos).sai.length > 0
    return (
      <Ficha id={fl.fichaId} titulo={`Pedido #${p.numero} · ${p.clienteNome}`}
        sub={[p.canalNome, p.origem, `pedido em ${diaBR(p.data)}`].filter(Boolean).join(' · ')}
        selo={<span className={`pill st-${atrasado(p, hoje) ? 'atrasado' : p.status}`}>{atrasado(p, hoje) ? 'Atrasado' : rotuloStatus(p.status)}</span>}
        resumo={[
          { rotulo: 'Total', valor: money(tt.total), sub: `${tt.pecas} ${tt.pecas === 1 ? 'peça' : 'peças'}` },
          ...(p.status === 'cancelado' ? [] : [{ rotulo: 'Recebido', valor: money(p.recebidoCents), sub: tt.aReceber > 0 ? `falta ${money(tt.aReceber)}` : 'pago', sinal: (tt.aReceber > 0 ? 'atencao' : 'bom') as Sinal }]),
          { rotulo: 'Lucro', valor: money(tt.lucro), sub: `margem de ${pct(tt.margem)}, sem taxas e imposto`, info: 'Total menos custo das peças, taxas do canal, imposto e frete que a oficina paga.', sinal: (tt.lucro < 0 ? 'ruim' : '') as Sinal },
          { rotulo: 'Entrega', valor: p.entrega ? diaBR(p.entrega) : 'sem data', sub: p.entrega ? entregaCurta(p, hoje) : undefined, sinal: (atrasado(p, hoje) ? 'ruim' : '') as Sinal },
        ]}
        antes={palco && aberto(p.status) ? (
          <div className="etapas" role="group" aria-label="Etapa">{STATUS_PEDIDO.filter((x) => aberto(x.value)).map((x) => (
            <button type="button" key={x.value} aria-pressed={p.status === x.value} onClick={() => { if (p.status !== x.value) void mudarStatus(p, x.value) }}>{x.label}</button>))}</div>
        ) : undefined}
        linhas={[
        { rotulo: 'Itens', valor: <ul className="fichaitens">{p.itens.map((i, n) => {
          const prox = i.personalizacao ? proximaEtapa(i.etapa) : null
          return (
            <li key={n}>{i.qtd} × {i.nome} <span className="note">{money(i.precoCents)} cada</span>
              {i.personalizacao && <div className="personaliz">
                <span>Personalizar: <strong>{i.personalizacao}</strong></span>
                <span className={`pill st-${i.etapa === 'impresso' ? 'entregue' : i.etapa === 'montado' ? 'producao' : 'atrasado'}`}>{ROTULO_ETAPA[i.etapa ?? 'montar']}</span>
                {prox && p.status !== 'cancelado' && <button type="button" className={prox === 'montado' ? 'primary' : ''} onClick={() => void mudarEtapa(p, n, prox)}>{ICONES.check}<span>{VERBO_ETAPA[prox]}</span></button>}
                {i.etapa && i.etapa !== 'montar' && <Acao icone="desfazer" label="Voltar uma etapa" onClick={() => void mudarEtapa(p, n, i.etapa === 'impresso' ? 'montado' : 'montar')} />}
              </div>}
            </li>
          )
        })}</ul> },
        { rotulo: 'Estoque de prontos', valor: p.baixas.length ? `saiu: ${p.baixas.map((b) => `${b.qtd} ${b.nome}`).join(', ')}` : '' },
        { rotulo: 'Observações', valor: p.obs },
      ]} acoes={<>
        {prox && <button type="button" className="primary" onClick={() => void mudarStatus(p, prox)}>{VERBO[prox]}</button>}
        {tt.aReceber > 0 && p.status !== 'cancelado' && <button type="button" onClick={() => void onUpdate({ ...p, recebidoCents: tt.total })}>{ICONES.dinheiro}<span>Recebi tudo</span></button>}
        {podeBaixar && <button type="button" onClick={() => setBaixa(p)}>{ICONES.caixa}<span>Tirar do estoque de prontos</span></button>}
        {p.baixas.length > 0 && <BotaoConfirmar label="Devolver ao estoque" titulo="Devolver as peças ao estoque?" texto="As peças que saíram para este pedido voltam para o estoque de produtos prontos." acao="Devolver" perigoso={false} onConfirm={() => void devolver(p)} />}
        <button type="button" onClick={() => setRecibo(p)}>{ICONES.pedidos}<span>{p.status === 'orcamento' ? 'Orçamento' : 'Recibo'}</span></button>
        {wa && <a className="botao" href={`${wa}?text=${encodeURIComponent(msgWa)}`} target="_blank" rel="noopener noreferrer">{ICONES.mensagem}<span>WhatsApp</span></a>}
        <AcoesFicha nome={`pedido #${p.numero}`} onEditar={() => fl.editar(p)} onExcluir={async () => { if (p.baixas.length) await onProntos(devolverBaixa(prontos, p.baixas)); onRemove(p.id); fl.fechar() }} onNovo={novo} novoLabel="Novo pedido" />
      </>} />
    )
  }
  const botaoML = <p className="rowacts"><button type="button" onClick={() => setImportarML(true)}>{ICONES.arquivo}<span>Importar vendas do Mercado Livre</span></button></p>
  const numeros = (
      <Numeros itens={[
        { valor: r.abertos, rotulo: 'em aberto' }, { valor: money(r.aReceber), rotulo: 'a receber' },
        { valor: r.atrasados, rotulo: 'atrasados', ruim: r.atrasados > 0 }, { valor: r.semana, rotulo: 'para entregar em 7 dias' },
      ]} />
  )
  const relatorios = <>
      {(porCanal.length > 0 || r.vendidoMes > 0) && (
        <details className="adj">
          <summary>Neste mês: {money(r.vendidoMes)} vendidos, {money(r.lucroMes)} de lucro<Info label="Neste mês" text="Pedidos entregues neste mês, sem o frete. Abra para ver por canal (pedidos não cancelados, pela data do pedido)." /></summary>
          <Tabela chave={(x) => x.canal} linhas={porCanal} colunas={[
            { titulo: 'Canal', cel: (x) => x.canal }, { titulo: 'Pedidos', cel: (x) => x.pedidos }, { titulo: 'Vendido', cel: (x) => money(x.vendido) },
            { titulo: 'Taxas e imposto', cel: (x) => money(x.taxas) }, { titulo: 'Lucro', cel: (x) => <strong className={x.lucro < 0 ? 'loss' : ''}>{money(x.lucro)}</strong> }]} />
        </details>
      )}
      {list.length > 0 && (
        <details className="adj">
          <summary>Relatório por período e cliente<Info label="Relatório" text="Pedidos fechados (sem orçamentos e cancelados) pela data do pedido, somados por cliente. Vendido sem o frete; lucro já sem taxas e imposto." /></summary>
          <div className="row relperiodo">
            <DateParts id="rel-de" legend="De" opcional value={rel.de} onChange={(v) => setRel({ ...rel, de: v })} />
            <DateParts id="rel-ate" legend="Até" opcional value={rel.ate} min={rel.de || undefined} onChange={(v) => setRel({ ...rel, ate: v })} />
          </div>
          {!relatorio.linhas.length ? <p className="note">Nenhum pedido nesse período.</p> : (
            <Tabela chave={(x) => x === relatorio.total ? '\u0000total' : `${x.cliente}\u0000${relatorio.linhas.indexOf(x)}`} linhas={[...relatorio.linhas, relatorio.total]} colunas={[
              { titulo: 'Cliente', cel: (x) => x === relatorio.total ? <strong>Total</strong> : x.cliente }, { titulo: 'Pedidos', cel: (x) => x.pedidos }, { titulo: 'Peças', cel: (x) => x.pecas },
              { titulo: 'Vendido', cel: (x) => money(x.vendido) }, { titulo: 'Lucro', cel: (x) => <strong className={x.lucro < 0 ? 'loss' : ''}>{money(x.lucro)}</strong> },
              { titulo: 'A receber', cel: (x) => x.aReceber > 0 ? <span className="loss">{money(x.aReceber)}</span> : '' }]} />
          )}
        </details>
      )}
  </>
  const cartoes = (st: StatusPedido) => visiveis.filter((p) => p.status === st).sort((a, b) => (a.entrega || '9999').localeCompare(b.entrega || '9999')).map((p) => ({
    id: p.id, topo: `#${p.numero}`, titulo: p.clienteNome || 'Sem cliente', sub: p.itens.map((i) => `${i.qtd} × ${i.nome}`).join(', '), valor: money(totais(p).total), nota: textoEntrega(p, hoje), ruim: atrasado(p, hoje),
    rotulo: `Abrir pedido #${p.numero} de ${p.clienteNome}` }))
  return (
    <>
      {!palco && <>{botaoML}{numeros}{relatorios}</>}
      <FormComLista larga janela={fl.troca.janela} form={fl.aberto ? ficha(fl.aberto) : (
        <section className="card2" id={fl.formId} tabIndex={-1}>
          <h2>{editando ? `Editar pedido #${editando.numero}` : `Novo pedido #${numero}`}</h2>
        <form className="form pedform" onSubmit={(e) => { e.preventDefault(); void salvar() }} noValidate>
          <div className="cards">
            <section className="card2"><h2>Cliente e datas</h2>
              <div className="field">
                <Label htmlFor={c.id('cliente')} info={AJUDA.clientePedido} plus={onAddCliente ? { label: 'Cadastrar novo cliente', onClick: () => setRapido('') } : undefined}>Cliente</Label>
                <Combo id={c.id('cliente')} missing={c.falta('cliente')} value={f.clienteNome} onChange={escolherCliente} options={clientes.map((x) => x.nome)} placeholder="Buscar ou digitar o nome"
                  onCreate={onAddCliente ? (nome) => setRapido(nome) : undefined} />
              </div>
              <div className="pair">
                <DateParts id={c.id('data')} missing={c.falta('data')} legend="Data do pedido" info={AJUDA.dataPedido} value={f.data} onChange={(v) => setF({ ...f, data: v })} />
                <DateParts id={c.id('entrega')} missing={c.falta('entrega')} legend="Entrega (opcional)" info={AJUDA.entregaPedido} opcional min={f.data || undefined} value={f.entrega} onChange={(v) => setF({ ...f, entrega: v })} />
              </div>
              <div className="pair">
                <Fld id={c.id('canal')} label="Canal de venda" info={AJUDA.canalPedido}>
                  <select value={f.canalId} onChange={(e) => trocarCanal(e.target.value)}>
                    <option value="">Sem canal</option>
                    {canais.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
                  </select>
                </Fld>
                {canal?.tipo === 'direta' ? (
                  <Fld id={c.id('origem')} label="Origem (opcional)" info={AJUDA.origemPedido}>
                    <select value={f.origem} onChange={(e) => setF({ ...f, origem: e.target.value })}>
                      <option value="">Não informar</option>
                      {ORIGENS.map((o) => <option key={o}>{o}</option>)}
                    </select>
                  </Fld>
                ) : <div />}
              </div>
              <Fld id={c.id('status')} label="Etapa" info={AJUDA.statusPedido}>
                <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as StatusPedido })}>
                  {STATUS_PEDIDO.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </Fld>
            </section>
            <section className="card2"><h2>Valores</h2>
              <div className="pair">
                <Fld id={c.id('desconto')} missing={c.falta('desconto')} label="Desconto (opcional)" info={AJUDA.descontoPedido} unit="R$" value={f.desconto} onChange={(v) => setF({ ...f, desconto: v })} />
                <Fld id={c.id('frete')} missing={c.falta('frete')} label="Frete (opcional)" info={AJUDA.fretePedido} unit="R$" value={f.frete} onChange={(v) => setF({ ...f, frete: v })} />
              </div>
              {cents(f.frete) > 0 && (
                <fieldset className="startpref"><legend>Quem paga o frete?</legend>
                  <label><input type="radio" name="fretequem" checked={!f.freteGratis} onChange={() => setF({ ...f, freteGratis: false })} /> O cliente (entra no total)</label>
                  <label><input type="radio" name="fretequem" checked={f.freteGratis} onChange={() => setF({ ...f, freteGratis: true })} /> Grátis para o cliente (a oficina paga, sai do lucro)</label>
                </fieldset>
              )}
              <div className="pair">
                <Fld label="Moeda da venda" info={AJUDA.moedaPedido}>
                  <select value={f.moeda} onChange={(e) => setF({ ...f, moeda: e.target.value as Moeda })}>{MOEDAS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</select>
                </Fld>
                {f.moeda && <Fld id={c.id('valorMoeda')} missing={c.falta('valorMoeda')} label="Valor combinado" unit={MOEDAS.find((m) => m.value === f.moeda)?.simbolo} value={f.valorMoeda} onChange={(v) => setF({ ...f, valorMoeda: v })} />}
              </div>
              {f.moeda && (() => {
                const sim = MOEDAS.find((m) => m.value === f.moeda)?.simbolo ?? ''
                const cot = Number(f.cotacao.replace(',', '.')); const vm = cents(f.valorMoeda)
                const est = cot > 0 && vm > 0 ? Math.round(vm * cot) : 0
                return (
                  <>
                    <div className="pair">
                      <Fld id={c.id('cotacao')} missing={c.falta('cotacao')} label={`Cotação estimada (R$ por 1 ${sim})`} info={AJUDA.cotacaoPedido} value={f.cotacao} onChange={(v) => setF({ ...f, cotacao: v })} placeholder="Ex.: 5,40" />
                      <Fld id={c.id('valorFinal')} missing={c.falta('valorFinal')} label="Valor final em reais" info={AJUDA.valorFinalPedido} unit="R$" value={f.valorFinal} onChange={(v) => setF({ ...f, valorFinal: v })} placeholder="Preencha quando converter" />
                    </div>
                    {est > 0 && <p className="note">Estimativa: {sim} {t(vm)} × {f.cotacao} = <strong>{money(est)}</strong>. Use esse valor (dividido pelas peças) no preço dos itens; o total certo vem quando você informar o valor final em reais.</p>}
                  </>
                )
              })()}
              <Fld id={c.id('recebido')} missing={c.falta('recebido')} label="Já recebido (sinal)" info={AJUDA.recebidoPedido} unit="R$" value={f.recebido} onChange={(v) => setF({ ...f, recebido: v })} />
              {contasRec.length > 0 && (
                <Fld label="Recebido na conta" info={AJUDA.recebidoNaConta}>
                  <select value={f.contaFinId} onChange={(e) => setF({ ...f, contaFinId: e.target.value })}>
                    <option value="">Não informar</option>
                    {contasRec.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </Fld>
              )}
              <dl className="pedtotais">
                <div><dt>Itens</dt><dd>{money(tot.subtotal)}</dd></div>
                {tot.subtotal !== tot.total && <div><dt>Total com desconto e frete</dt><dd>{money(tot.total)}</dd></div>}
                {tot.cambio !== 0 && <div><dt>Diferença do câmbio</dt><dd>{tot.cambio > 0 ? '+ ' : '- '}{money(Math.abs(tot.cambio))}</dd></div>}
                {tot.freteOficina > 0 && <div><dt>Frete grátis (pago pela oficina)</dt><dd>- {money(tot.freteOficina)} no lucro</dd></div>}
                <div><dt>Custo das peças</dt><dd>{money(tot.custo)}</dd></div>
                {draft.taxaCents > 0 && <div><dt>Taxas do canal ({draft.canalNome})</dt><dd>{money(draft.taxaCents)}</dd></div>}
                {draft.impostoCents > 0 && <div><dt>Imposto</dt><dd>{money(draft.impostoCents)}</dd></div>}
                <div><dt>Lucro</dt><dd className={tot.lucro < 0 ? 'loss' : ''}>{money(tot.lucro)} ({pct(tot.margem)})</dd></div>
                <div className="forte"><dt>A receber</dt><dd>{money(tot.aReceber)}</dd></div>
              </dl>
            </section>
            <section className="card2 full"><h2>Itens</h2>
              {c.falta('itens') && <p className="loss" id={c.id('itens')} tabIndex={-1}>Inclua pelo menos um item.</p>}
              {f.itens.map((it, n) => (
                <Bloco key={n} className="peditem" titulo={it.nome.trim() || `Item ${n + 1}`} rotuloRemover={`Remover ${it.nome.trim() || `item ${n + 1}`}`}
                  onRemover={f.itens.length > 1 ? () => setF({ ...f, itens: f.itens.filter((_, i) => i !== n) }) : undefined}>
                  <Fld label="Produto salvo" info={AJUDA.produtoPedido}>
                    <select value={it.ref} onChange={(e) => escolherProduto(n, e.target.value)}>
                      <option value="">Digitar abaixo</option>
                      {ultimos.map((l) => <option key={l.id} value={l.id}>{l.name} ({money(l.priceIsSuggested ? l.suggested : l.price)})</option>)}
                    </select>
                  </Fld>
                  <div className="quad">
                    <Fld id={c.id(`item-${n}-nome`)} missing={c.falta(`item-${n}-nome`)} label="Produto" info={AJUDA.produtoPedido} mode="text" value={it.nome} onChange={(v) => setItem(n, { nome: v, ref: '' })} placeholder="Ex.: Chaveiro" />
                    <Fld id={c.id(`item-${n}-qtd`)} missing={c.falta(`item-${n}-qtd`)} label="Quantidade" info={AJUDA.qtdPedido} mode="numeric" unit="un" value={it.qtd} onChange={(v) => setItem(n, { qtd: v })} />
                    <Fld id={c.id(`item-${n}-preco`)} missing={c.falta(`item-${n}-preco`)} label="Preço de cada" info={AJUDA.precoPedido} unit="R$" value={it.preco} onChange={(v) => setItem(n, { preco: v })} />
                    <Fld id={c.id(`item-${n}-custo`)} missing={c.falta(`item-${n}-custo`)} label="Custo de cada" info={AJUDA.custoPedido} unit="R$" value={it.custo} onChange={(v) => setItem(n, { custo: v })} />
                  </div>
                  <Fld caixa label="Personalização (opcional)" info={AJUDA.personalizacaoPedido} mode="text" value={it.personalizacao} onChange={(v) => setItem(n, { personalizacao: v.slice(0, 200) })} placeholder="Ex.: Ana Clara (nome que vai na caneca)" />
                  {!it.ref && it.nome.trim() && !it.custo.trim() && <p className="note">Produto digitado, sem custo: o lucro deste pedido vai parecer maior que o real. Calcule o custo em Produto (ou na Calculadora), salve e volte para escolher em "Produto salvo", ou digite o custo aqui.</p>}
                </Bloco>
              ))}
              <Adicionar onClick={() => setF({ ...f, itens: [...f.itens, itemVazio()] })}>Adicionar item</Adicionar>
            </section>
            <section className="card2 full"><h2>Observações</h2>
              <Fld id={c.id('obs')} missing={c.falta('obs')} label="Observações (opcional)" info={AJUDA.obsPedido}>
                <textarea rows={3} maxLength={500} value={f.obs} onChange={(e) => setF({ ...f, obs: e.target.value })} placeholder="Cores, nome gravado, forma de pagamento, endereço" />
              </Fld>
            </section>
          </div>
          <ListaFaltas faltas={c.mostrar} prefixo="ped" />
          <p className="rowacts">
            <button type="submit" className="primary">{`Salvar pedido #${numero}`}</button>
            {editando && <button type="button" onClick={fl.cancelar}>Cancelar edição</button>}
          </p>
          <Aviso info={nota} />
        </form>
        </section>
      )} lista={<>
        {palco && <PalcoTopo rotulo="A receber" numero={money(r.aReceber)} acao={<button type="button" className="primary" onClick={novo}>{ICONES.mais}<span>Novo pedido</span></button>}
          dados={[{ rotulo: 'Em aberto', valor: r.abertos }, { rotulo: 'Atrasados', valor: r.atrasados, sinal: r.atrasados ? 'ruim' : undefined }, { rotulo: 'Entrega em 7 dias', valor: r.semana }, { rotulo: 'Lucro no mês', valor: money(r.lucroMes), sinal: r.lucroMes < 0 ? 'ruim' : 'bom' }]} />}
        <section className={palco ? 'palco-lista' : 'card2'}>
          {!palco && <TituloLista titulo="Pedidos" n={visiveis.length} />}
          <div className="modes qafiltro" role="group" aria-label="Mostrar pedidos">
            {([['abertos', 'Em aberto'], ['atrasados', 'Atrasados'], ['personalizar', `Personalizar (${pendPz})`], ['entregues', 'Entregues'], ['cancelados', 'Cancelados'], ['todos', 'Todos']] as const).map(([v, l]) => (
              <button type="button" key={v} aria-pressed={filtro === v} onClick={() => setFiltro(v)}>{l}</button>
            ))}
          </div>
          <Aviso erro={msg} />
          <Aviso info={aviso || (fl.aberto ? nota : '')} />
          {!visiveis.length ? <p className="note">{list.length ? 'Nenhum pedido neste filtro.' : 'Nenhum pedido ainda. Preencha o formulário ao lado.'}</p> : palco && (filtro === 'abertos' || filtro === 'atrasados' || filtro === 'personalizar') ? (
            <QuadroEtapas ativo={fl.modo.tipo === 'novo' ? null : fl.modo.id} destaque={fl.dest.destaque} onAbrir={fl.abrir}
              colunas={STATUS_PEDIDO.filter((x) => aberto(x.value)).map((x) => ({ nome: x.label, cartoes: cartoes(x.value) }))} />
          ) : (
            <ListaLateral ativo={fl.modo.tipo === 'novo' ? null : fl.modo.id} destaque={fl.dest.destaque} onAbrir={fl.abrir} rotulo={(k) => { const p = list.find((x) => x.id === k.id); return `Abrir pedido ${p?.numero} de ${p?.clienteNome}` }}
              itens={visiveis.map((p) => {
                const tt = totais(p); const st = atrasado(p, hoje) ? 'atrasado' : p.status
                return { id: p.id, titulo: `#${p.numero} · ${p.clienteNome}`, sub: `${p.itens.map((i) => `${i.qtd} × ${i.nome}${i.personalizacao ? ` (${i.personalizacao})` : ''}`).join(', ')}${temPersonalizacaoPendente(p) ? ' · personalizar' : ''} · ${textoEntrega(p, hoje).toLowerCase()}`,
                  valor: money(tt.total), nota: <><span className={`pill st-${st}`}>{atrasado(p, hoje) ? 'Atrasado' : rotuloStatus(p.status)}</span>{p.status !== 'cancelado' && tt.aReceber > 0 && <span className="loss"> falta {money(tt.aReceber)}</span>}</> }
              })} />
          )}
        </section>
        {palco && <div className="palco-extras">{relatorios}{botaoML}</div>}
      </>} />

      {importarML && <ImportarML pedidos={list} produtos={produtos} canais={canais} hoje={hoje} onAdd={onAdd} onClose={() => setImportarML(false)} />}
      {recibo && <ReciboPedido pedido={recibo} whatsapp={(() => { const cl = cliente(recibo); return (cl && linkWhatsApp(cl.telefone)) || null })()} onClose={() => setRecibo(null)} />}
      {baixa && (() => {
        const { sai, falta } = previaBaixa(baixa, prontos)
        return (
          <Modal titulo={`Tirar do estoque de prontos: pedido #${baixa.numero}`} onClose={() => setBaixa(null)} foco="button.primary">
            {sai.length ? <ul className="sum">{sai.map((b) => <li key={b.prontoId}><span>{b.nome}</span><strong>-{b.qtd}</strong></li>)}</ul> : <p>Nada deste pedido está no estoque de prontos.</p>}
            {falta.length > 0 && <Aviso info={`Sem estoque pronto para: ${falta.map((x) => `${x.qtd} ${x.nome}`).join(', ')}. Isso não sai de lugar nenhum.`} />}
            <p className="note">Vale para peças que você já tinha prontas. O que foi impresso para o pedido entra e sai pelo Painel (Registrei esta produção).</p>
            <p className="rowacts"><button type="button" className="primary" disabled={!sai.length} onClick={() => void confirmarBaixa(baixa)}>Tirar do estoque</button>
              <button type="button" onClick={() => setBaixa(null)}>Agora não</button></p>
          </Modal>
        )
      })()}
      {rapido !== null && onAddCliente && (
        <QuickForm title="Novo cliente" onClose={() => setRapido(null)} note="Só o essencial. E-mail, cidade e observações você completa em Clientes."
          validar={(v) => (v.nome.trim() ? [] : [{ campo: 'nome', msg: 'Dê o nome do cliente.' }])}
          fields={[{ key: 'nome', label: 'Nome', info: AJUDA.nomeCliente, initial: rapido }, { key: 'telefone', label: 'WhatsApp ou telefone (opcional)', info: AJUDA.telefoneCliente }]}
          onSave={async (v) => { const nome = titleCase(v.nome.trim()); await onAddCliente({ nome, telefone: v.telefone, email: '', documento: '', endereco: enderecoVazio(), obs: '' }); setF((g) => ({ ...g, clienteNome: nome })); setPendente(nome) }} />
      )}
    </>
  )
}
