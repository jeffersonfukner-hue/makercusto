import { Acao, AcaoLink } from './Icones'
import { useEffect, useMemo, useState } from 'react'
import { Abas } from './Abas'
import { Aviso } from './Aviso'
import { Combo, Fld, Info, Label, QuickForm } from './Campos'
import { enderecoVazio } from './domain/endereco'
import { BotaoConfirmar, BotaoExcluir, Modal } from './Janela'
import { Numeros } from './Numeros'
import { ListaFaltas, useConferir } from './Pendencias'
import { AJUDA } from './ajuda'
import { linkWhatsApp, type Cliente, type ClienteDraft } from './domain/clientes'
import {
  STATUS_PEDIDO, aberto, aplicarBaixa, resumoPorCanal, atrasado, devolverBaixa, diasParaEntrega, faltasPedido, hojeISO, previaBaixa,
  proximoNumero, proximoStatus, resumoPedidos, rotuloStatus, totais, type Pedido, type PedidoDraft, type StatusPedido,
} from './domain/pedidos'
import type { Pronto } from './domain/prontos'
import { ORIGENS, precoParaMargem, taxasPedido, type Canal, type Imposto } from './domain/canais'
import { Tabela } from './Tabela'
import { foldText, titleCase } from './domain/texto'
import type { Linha } from './domain/trabalhos'
import { groupVersions } from './domain/versions'
import { diaBR, money, pct } from './format'

type ItemF = { ref: string; nome: string; qtd: string; preco: string; custo: string }
type Form = { clienteId: string; clienteNome: string; data: string; entrega: string; status: StatusPedido; itens: ItemF[]; desconto: string; frete: string; recebido: string; obs: string; canalId: string; origem: string }
type Filtro = 'abertos' | 'atrasados' | 'entregues' | 'cancelados' | 'todos'

const t = (c: number) => (c / 100).toFixed(2).replace('.', ',')
const cents = (s: string, vazio = 0) => (s.trim() === '' ? vazio : Math.round(Number(s.replace(/\./g, '').replace(',', '.')) * 100))
const itemVazio = (): ItemF => ({ ref: '', nome: '', qtd: '1', preco: '', custo: '' })
const vazio = (canalId = ''): Form => ({ clienteId: '', clienteNome: '', data: hojeISO(), entrega: '', status: 'confirmado', itens: [itemVazio()], desconto: '', frete: '', recebido: '', obs: '', canalId, origem: '' })
const doPedido = (p: Pedido): Form => ({
  clienteId: p.clienteId, clienteNome: p.clienteNome, data: p.data, entrega: p.entrega, status: p.status, obs: p.obs, canalId: p.canalId, origem: p.origem,
  itens: p.itens.map((i) => ({ ref: '', nome: i.nome, qtd: String(i.qtd), preco: t(i.precoCents), custo: t(i.custoCents) })),
  desconto: p.descontoCents ? t(p.descontoCents) : '', frete: p.freteCents ? t(p.freteCents) : '', recebido: p.recebidoCents ? t(p.recebidoCents) : '',
})
// O canal define as taxas: elas são calculadas aqui e gravadas no pedido (valores da época).
const paraDraft = (f: Form, numero: number, baixas: Pedido['baixas'], canal: Canal | undefined, imp: Imposto): PedidoDraft => {
  const itens = f.itens.map((i) => ({ nome: i.nome, qtd: i.qtd.trim() === '' ? NaN : Number(i.qtd), precoCents: cents(i.preco, NaN), custoCents: cents(i.custo, 0) }))
  const descontoCents = cents(f.desconto)
  const vendas = itens.reduce((t, i) => t + (i.qtd || 0) * (i.precoCents || 0), 0) - (descontoCents || 0)
  const tx = taxasPedido(canal, itens, vendas, imp)
  return {
    numero, clienteId: f.clienteId, clienteNome: f.clienteNome, data: f.data, entrega: f.entrega, status: f.status, obs: f.obs, baixas, itens,
    descontoCents, freteCents: cents(f.frete), recebidoCents: cents(f.recebido),
    canalId: canal?.id ?? '', canalNome: canal?.nome ?? '', origem: canal?.tipo === 'direta' ? f.origem : '', taxaCents: tx.taxa, impostoCents: tx.imposto,
  }
}
/** Botão da próxima etapa, como verbo curto (quadro aprovado: "Entregar", "Marcar pronto"). */
const VERBO: Record<StatusPedido, string> = { orcamento: 'Orçamento', confirmado: 'Confirmar', producao: 'Começar a produzir', pronto: 'Marcar pronto', entregue: 'Entregar', cancelado: 'Cancelar' }
const textoEntrega = (p: Pedido, hoje: string) => {
  const d = diasParaEntrega(p, hoje)
  if (d === null) return 'Sem data de entrega'
  if (!aberto(p.status)) return `Entrega ${diaBR(p.entrega)}`
  if (d < 0) return `Atrasado ${-d} ${d === -1 ? 'dia' : 'dias'} (${diaBR(p.entrega)})`
  return d === 0 ? 'Entrega hoje' : d === 1 ? 'Entrega amanhã' : `Entrega em ${d} dias (${diaBR(p.entrega)})`
}

export function Pedidos({ list, clientes, produtos, prontos, canais, imposto, onAdd, onUpdate, onRemove, onAddCliente, onProntos, msg }: {
  list: Pedido[]; clientes: Cliente[]; produtos: Linha[]; prontos: Pronto[]; canais: Canal[]; imposto: Imposto
  onAdd: (d: PedidoDraft) => Promise<void>; onUpdate: (p: Pedido) => Promise<void>; onRemove: (id: string) => void
  onAddCliente?: (d: ClienteDraft) => Promise<void>; onProntos: (alterados: Pronto[]) => Promise<void>; msg: string
}) {
  const hoje = hojeISO()
  const [aba, setAba] = useState<'lista' | 'novo'>('lista')
  const [filtro, setFiltro] = useState<Filtro>('abertos')
  const canalPadrao = (canais.find((c) => c.tipo === 'direta') ?? canais[0])?.id ?? ''
  const [f, setF] = useState<Form>(() => vazio(canalPadrao))
  const [editando, setEditando] = useState<Pedido | null>(null)
  const [nota, setNota] = useState('')
  const [rapido, setRapido] = useState<string | null>(null) // janela de cliente novo aberta (com o nome digitado)
  const [pendente, setPendente] = useState<string | null>(null) // cliente recém-cadastrado, à espera do id
  const [baixa, setBaixa] = useState<Pedido | null>(null)
  const [aviso, setAviso] = useState('')
  const r = resumoPedidos(list, hoje)
  const porCanal = resumoPorCanal(list, hoje.slice(0, 7))
  const ultimos = useMemo(() => groupVersions(produtos).map((g) => g.latest), [produtos])
  const numero = editando?.numero ?? proximoNumero(list)
  const canal = canais.find((c) => c.id === f.canalId)
  const draft = paraDraft(f, numero, editando?.baixas ?? [], canal, imposto)
  const c = useConferir(faltasPedido(draft), 'ped')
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
  const salvar = async () => {
    if (!c.conferir()) { setNota(''); return }
    try {
      if (editando) await onUpdate({ ...draft, id: editando.id }); else await onAdd(draft)
      setNota(editando ? `Pedido #${numero} atualizado.` : `Pedido #${numero} salvo.`)
      setF(vazio(f.canalId)); setEditando(null); c.limpar(); setAba('lista'); setFiltro('abertos')
    } catch (e) { setNota((e as Error).message) }
  }
  const editar = (p: Pedido) => { setF(doPedido(p)); setEditando(p); setNota(''); c.limpar(); setAba('novo') }
  const novo = () => { setF(vazio(canalPadrao)); setEditando(null); setNota(''); c.limpar(); setAba('novo') }
  // Veio do botão "Novo pedido" do Painel: já abre o formulário.
  useEffect(() => { try { if (sessionStorage.getItem('makercusto:novo-pedido')) { sessionStorage.removeItem('makercusto:novo-pedido'); novo() } } catch { /* sem armazenamento */ } }, []) // eslint-disable-line react-hooks/exhaustive-deps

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

  const visiveis = list.filter((p) => filtro === 'todos' ? true : filtro === 'abertos' ? aberto(p.status) : filtro === 'atrasados' ? atrasado(p, hoje)
    : filtro === 'entregues' ? p.status === 'entregue' : p.status === 'cancelado')
  const cliente = (p: Pedido) => clientes.find((x) => x.id === p.clienteId) ?? clientes.find((x) => foldText(x.nome) === foldText(p.clienteNome))

  return (
    <>
      <Numeros itens={[
        { valor: r.abertos, rotulo: 'em aberto' }, { valor: money(r.aReceber), rotulo: 'a receber' },
        { valor: r.atrasados, rotulo: 'atrasados', ruim: r.atrasados > 0 }, { valor: r.semana, rotulo: 'para entregar em 7 dias' },
      ]} />
      {(porCanal.length > 0 || r.vendidoMes > 0) && (
        <details className="adj">
          <summary>Neste mês: {money(r.vendidoMes)} vendidos, {money(r.lucroMes)} de lucro<Info label="Neste mês" text="Pedidos entregues neste mês, sem o frete. Abra para ver por canal (pedidos não cancelados, pela data do pedido)." /></summary>
          <Tabela chave={(x) => x.canal} linhas={porCanal} colunas={[
            { titulo: 'Canal', cel: (x) => x.canal }, { titulo: 'Pedidos', cel: (x) => x.pedidos }, { titulo: 'Vendido', cel: (x) => money(x.vendido) },
            { titulo: 'Taxas e imposto', cel: (x) => money(x.taxas) }, { titulo: 'Lucro', cel: (x) => <strong className={x.lucro < 0 ? 'loss' : ''}>{money(x.lucro)}</strong> }]} />
        </details>
      )}
      <Abas rotulo="Pedidos" ativa={aba} onChange={(k) => (k === 'novo' && aba !== 'novo' ? novo() : setAba(k))}
        abas={[{ chave: 'lista', titulo: 'Pedidos', contagem: r.abertos }, { chave: 'novo', titulo: editando ? `Editar #${editando.numero}` : 'Novo pedido', pendente: aba === 'novo' && c.mostrar.length > 0 }]} />

      <div role="tabpanel" id="painel-lista" aria-labelledby="tab-lista" hidden={aba !== 'lista'}>
        <div className="modes qafiltro" role="group" aria-label="Mostrar pedidos">
          {([['abertos', 'Em aberto'], ['atrasados', 'Atrasados'], ['entregues', 'Entregues'], ['cancelados', 'Cancelados'], ['todos', 'Todos']] as const).map(([v, l]) => (
            <button type="button" key={v} aria-pressed={filtro === v} onClick={() => setFiltro(v)}>{l}</button>
          ))}
        </div>
        <Aviso erro={msg} />
        <Aviso info={aviso || (aba === 'lista' ? nota : '')} />
        {!visiveis.length ? (
          <section className="card2"><p className="note">{list.length ? 'Nenhum pedido neste filtro.' : 'Nenhum pedido ainda.'}</p>
            <p><button type="button" className="primary" onClick={novo}>Novo pedido</button></p></section>
        ) : (
          <ul className="pedidos">
            {visiveis.map((p) => {
              const tt = totais(p); const prox = proximoStatus(p.status); const cl = cliente(p)
              const wa = cl && linkWhatsApp(cl.telefone)
              const msgWa = p.status === 'pronto' ? `Olá ${p.clienteNome.split(' ')[0]}! Seu pedido #${p.numero} está pronto.` : `Olá ${p.clienteNome.split(' ')[0]}! Sobre o seu pedido #${p.numero}:`
              const podeBaixar = !p.baixas.length && p.status !== 'cancelado' && previaBaixa(p, prontos).sai.length > 0
              return (
                <li key={p.id} className={`pedido st-${p.status}${atrasado(p, hoje) ? ' atrasado' : ''}`}>
                  <div className="pedtopo">
                    <strong>#{p.numero} · {p.clienteNome}</strong>
                    <span className={`pill st-${atrasado(p, hoje) ? 'atrasado' : p.status}`}>{atrasado(p, hoje) ? 'Atrasado' : rotuloStatus(p.status)}</span>
                  </div>
                  <p className="pedmeta">{[p.itens.map((i) => `${i.qtd} × ${i.nome}`).join(', '), [p.canalNome, p.origem].filter(Boolean).join(' · '), textoEntrega(p, hoje).toLowerCase()].filter(Boolean).join(' · ')}</p>
                  <div className="pedvalor">
                    <strong>{money(tt.total)}</strong>
                    {p.status !== 'cancelado' && (tt.aReceber > 0 ? <span className="loss">falta {money(tt.aReceber)}</span> : <span>pago</span>)}
                    <span title={`Margem de ${pct(tt.margem)}, já sem taxas e imposto`}>lucro {money(tt.lucro)}</span>
                    {p.baixas.length > 0 && <span className="chip" title={`Saiu do estoque de prontos: ${p.baixas.map((b) => `${b.qtd} ${b.nome}`).join(', ')}`}>saiu do estoque</span>}
                  </div>
                  <div className="pedacoes">
                    {prox && <button type="button" className="avancar" onClick={() => void mudarStatus(p, prox)}>{VERBO[prox]}</button>}
                    <span className="espaco" />
                    {tt.aReceber > 0 && p.status !== 'cancelado' && <Acao icone="dinheiro" label={`Recebi tudo do pedido ${p.numero}`} onClick={() => void onUpdate({ ...p, recebidoCents: tt.total })} />}
                    {podeBaixar && <Acao icone="caixa" label="Tirar do estoque de prontos" onClick={() => setBaixa(p)} />}
                    {p.baixas.length > 0 && <BotaoConfirmar label="Devolver ao estoque de prontos" icone="desfazer" titulo="Devolver as peças ao estoque?" texto="As peças que saíram para este pedido voltam para o estoque de produtos prontos." acao="Devolver" perigoso={false} onConfirm={() => void devolver(p)} />}
                    {wa && <AcaoLink icone="mensagem" label="Mandar mensagem no WhatsApp" href={`${wa}?text=${encodeURIComponent(msgWa)}`} />}
                    <Acao icone="editar" label={`Editar pedido ${p.numero}`} onClick={() => editar(p)} />
                    <BotaoExcluir nome={`pedido #${p.numero}`} onConfirm={async () => { if (p.baixas.length) await onProntos(devolverBaixa(prontos, p.baixas)); onRemove(p.id) }} />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div role="tabpanel" id="painel-novo" aria-labelledby="tab-novo" hidden={aba !== 'novo'} data-tab="novo">
        <form className="form pedform" onSubmit={(e) => { e.preventDefault(); void salvar() }} noValidate>
          <div className="cards">
            <section className="card2"><h2>Cliente e datas</h2>
              <div className="field">
                <Label htmlFor={c.id('cliente')} info={AJUDA.clientePedido} plus={onAddCliente ? { label: 'Cadastrar novo cliente', onClick: () => setRapido('') } : undefined}>Cliente</Label>
                <Combo id={c.id('cliente')} missing={c.falta('cliente')} value={f.clienteNome} onChange={escolherCliente} options={clientes.map((x) => x.nome)} placeholder="Buscar ou digitar o nome"
                  onCreate={onAddCliente ? (nome) => setRapido(nome) : undefined} />
              </div>
              <div className="pair">
                <Fld id={c.id('data')} missing={c.falta('data')} label="Data do pedido" info={AJUDA.dataPedido}>
                  <input type="date" value={f.data} onChange={(e) => setF({ ...f, data: e.target.value })} />
                </Fld>
                <Fld id={c.id('entrega')} missing={c.falta('entrega')} label="Entrega (opcional)" info={AJUDA.entregaPedido}>
                  <input type="date" min={f.data || undefined} value={f.entrega} onChange={(e) => setF({ ...f, entrega: e.target.value })} />
                </Fld>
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
              <Fld id={c.id('recebido')} missing={c.falta('recebido')} label="Já recebido (sinal)" info={AJUDA.recebidoPedido} unit="R$" value={f.recebido} onChange={(v) => setF({ ...f, recebido: v })} />
              <dl className="pedtotais">
                <div><dt>Itens</dt><dd>{money(tot.subtotal)}</dd></div>
                {tot.subtotal !== tot.total && <div><dt>Total com desconto e frete</dt><dd>{money(tot.total)}</dd></div>}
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
                <div className="line peditem" key={n}>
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
                  {f.itens.length > 1 && <p><button type="button" onClick={() => setF({ ...f, itens: f.itens.filter((_, i) => i !== n) })}>Remover item</button></p>}
                </div>
              ))}
              <p><button type="button" onClick={() => setF({ ...f, itens: [...f.itens, itemVazio()] })}>Adicionar item</button></p>
            </section>
            <section className="card2 full"><h2>Observações</h2>
              <Fld id={c.id('obs')} missing={c.falta('obs')} label="Observações (opcional)" info={AJUDA.obsPedido}>
                <textarea rows={3} maxLength={500} value={f.obs} onChange={(e) => setF({ ...f, obs: e.target.value })} placeholder="Cores, nome gravado, forma de pagamento, endereço" />
              </Fld>
            </section>
          </div>
          <ListaFaltas faltas={c.mostrar} prefixo="ped" />
          <p className="rowacts">
            <button type="submit" className="primary">{editando ? `Salvar pedido #${numero}` : `Salvar pedido #${numero}`}</button>
            {editando && <button type="button" onClick={() => { setF(vazio()); setEditando(null); c.limpar(); setAba('lista') }}>Cancelar edição</button>}
          </p>
          <Aviso info={aba === 'novo' ? nota : ''} />
        </form>
      </div>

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
