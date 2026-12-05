// Aba Análises do Painel: últimos 12 meses, lucro por produto (e por hora de máquina) e por canal no período escolhido.
import { useState } from 'react'
import { analiseClientes, DIAS_SUMIDO, consumoPorCor, destaques, horasPorImpressora, inicioPeriodo, lucroPorCanal, lucroPorProduto, PERIODOS, saidasDaFila, ultimosMeses, type Periodo } from './domain/analises'
import type { Filament } from './domain/filament'
import type { ItemFila } from './domain/fila'
import { useRegistros, type ApiRegistros } from './useRegistros'
import { hojeISO, type Pedido } from './domain/pedidos'
import type { Linha } from './domain/trabalhos'
import { diaBR, money, numero, pct } from './format'
import { Tabela } from './Tabela'
import { Numeros } from './Numeros'
import { ListaLateral } from './FormLista'
import { irPara } from './TambemE'

const NOME_MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const rotuloMes = (m: string) => `${NOME_MES[Number(m.slice(5)) - 1]}/${m.slice(2, 4)}`
const Barra = ({ v, max, ruim }: { v: number; max: number; ruim?: boolean }) =>
  <span className={ruim ? 'barra ruim' : 'barra'} aria-hidden="true"><i style={{ width: `${max > 0 ? Math.max(v > 0 ? 2 : 0, Math.round((Math.max(0, v) / max) * 100)) : 0}%` }} /></span>

export function Analises({ pedidos, linhas, fila = [], rolos = [], historico = null, hoje = hojeISO() }: { pedidos: Pedido[]; linhas: Linha[]; fila?: ItemFila[]; rolos?: Filament[]; historico?: ApiRegistros; hoje?: string }) {
  const { regs } = useRegistros(historico)
  const [periodo, setPeriodo] = useState<Periodo>('3m')
  const de = inicioPeriodo(periodo, hoje)
  const todos = ultimosMeses(pedidos, hoje)
  const meses = todos.slice(Math.max(0, todos.findIndex((m) => m.pedidos > 0))) // começa no primeiro mês com venda (menos rolagem no celular)
  const prod = lucroPorProduto(pedidos, de, linhas)
  const canais = lucroPorCanal(pedidos, de)
  const frases = destaques(prod, canais)
  const maxMes = Math.max(0, ...meses.map((m) => m.vendido))
  const maxProd = Math.max(0, ...prod.map((p) => p.lucro))
  const maquinas = horasPorImpressora(fila, de)
  const cli = analiseClientes(pedidos, de, hoje)
  const cores = consumoPorCor([...saidasDaFila(fila), ...regs], rolos, de)
  const maxH = Math.max(0, ...maquinas.map((m) => m.horas)), maxG = Math.max(0, ...cores.map((c) => c.g))
  const temProducao = fila.some((f) => f.status === 'feito') || regs.length > 0
  if (!meses.some((m) => m.pedidos) && !temProducao) return <section className="card"><h2>Análises</h2><p className="note">Ainda sem pedidos fechados nos últimos 12 meses. Com pedidos confirmados ou entregues, aqui aparecem vendas, lucro por produto e por canal.</p></section>
  return (
    <div className="dash">
      {meses.some((m) => m.pedidos) && <section className="card wide">
        <h2>{meses.length === 12 ? 'Últimos 12 meses' : `Desde ${rotuloMes(meses[0].mes)}`}</h2>
        <Tabela chave={(m) => m.mes} linhas={meses} colunas={[
          { titulo: 'Mês', cel: (m) => rotuloMes(m.mes) }, { titulo: 'Pedidos', cel: (m) => m.pedidos || '' },
          { titulo: 'Vendido', cel: (m) => <span className="mgcel"><Barra v={m.vendido} max={maxMes} /><strong className="valor">{m.vendido ? money(m.vendido) : ''}</strong></span>, cls: () => 'mg' },
          { titulo: 'Lucro', cel: (m) => m.pedidos ? money(m.lucro) : '', cls: (m) => (m.lucro < 0 ? 'loss' : undefined) }]} />
        <p className="note">Pedidos fechados (sem orçamentos e cancelados), pela data do pedido. Vendido sem o frete; lucro já sem taxas, imposto e frete grátis.</p>
      </section>}
      <section className="card wide">
        <div className="row analise-topo">
          <h2>No período</h2>
          <div className="modes qafiltro" role="group" aria-label="Período">
            {PERIODOS.map((p) => <button type="button" key={p.value} aria-pressed={periodo === p.value} onClick={() => setPeriodo(p.value)}>{p.label}</button>)}
          </div>
        </div>
        {!prod.length ? <p className="note">Nenhum pedido fechado nesse período.</p> : <>
          {frases.length > 0 && <ul className="frases">{frases.map((f) => <li key={f}>{f}</li>)}</ul>}
          <h3>Lucro por produto</h3>
          <Tabela chave={(p) => p.nome} linhas={prod} colunas={[
            { titulo: 'Produto', cel: (p) => p.nome }, { titulo: 'Peças', cel: (p) => p.pecas },
            { titulo: 'Lucro', cel: (p) => <span className="mgcel"><Barra v={p.lucro} max={maxProd} ruim={p.lucro < 0} /><strong className={p.lucro < 0 ? 'valor loss' : 'valor'}>{money(p.lucro)}</strong></span>, cls: () => 'mg' },
            { titulo: 'Margem', cel: (p) => pct(p.margem), cls: (p) => (p.margem < 0 ? 'loss' : undefined) },
            { titulo: 'Por hora de máquina', cel: (p) => p.lucroHora === null ? <span className="note">sem cálculo</span> : `${money(p.lucroHora)} (${numero(p.horas ?? 0)} h)` }]} />
          <p className="note">O lucro de cada pedido é dividido entre os itens pelo valor de cada um. Por hora de máquina usa o tempo do cálculo salvo com o mesmo nome.</p>
          <h3>Lucro por canal</h3>
          <Tabela chave={(c) => c.canal} linhas={canais} colunas={[
            { titulo: 'Canal', cel: (c) => c.canal }, { titulo: 'Pedidos', cel: (c) => c.pedidos }, { titulo: 'Vendido', cel: (c) => money(c.vendido) },
            { titulo: 'Taxas e imposto', cel: (c) => money(c.taxas) }, { titulo: 'Lucro', cel: (c) => <strong>{money(c.lucro)}</strong>, cls: (c) => (c.lucro < 0 ? 'loss' : undefined) },
            { titulo: 'Margem', cel: (c) => pct(c.margem) }]} />
          <h3>Clientes</h3>
          <Numeros itens={[{ valor: cli.compraram, rotulo: 'compraram' }, { valor: cli.novos, rotulo: 'novos' }, { valor: cli.voltaram, rotulo: 'compraram mais de uma vez' }, { valor: money(cli.ticket), rotulo: 'por pedido (média)' }]} />
          <Tabela chave={(c) => c.cliente} linhas={cli.top} colunas={[
            { titulo: 'Quem mais comprou', cel: (c) => c.cliente }, { titulo: 'Pedidos', cel: (c) => c.pedidos }, { titulo: 'Vendido', cel: (c) => money(c.vendido) }]} />
        </>}
        {cli.sumidos.length > 0 && <>
          <h3>Sem comprar há mais de {DIAS_SUMIDO} dias</h3>
          <ListaLateral onAbrir={(id) => irPara('cliente', cli.sumidos[Number(id)].cliente)} rotulo={(x) => `Abrir cliente ${x.titulo}`}
            itens={cli.sumidos.map((c, i) => ({ id: String(i), titulo: c.cliente, sub: `Último pedido em ${diaBR(c.ultimo)} (${c.dias} dias)`, valor: money(c.vendido), nota: 'comprou no total' }))} />
          <p className="note">Bons clientes que sumiram. Toque para abrir o cadastro e chamar no WhatsApp.</p>
        </>}
        <h3>Horas de máquina por impressora</h3>
        {!maquinas.length ? <p className="note">Nada marcado como feito na fila de Produção nesse período.</p> : <>
          <Tabela chave={(m) => m.impressora} linhas={maquinas} colunas={[
            { titulo: 'Impressora', cel: (m) => m.impressora },
            { titulo: 'Horas', cel: (m) => <span className="mgcel"><Barra v={m.horas} max={maxH} /><strong className="valor">{numero(m.horas, 1)} h</strong></span>, cls: () => 'mg' },
            { titulo: 'Placas', cel: (m) => m.placas }, { titulo: 'Peças', cel: (m) => m.pecas }]} />
          <p className="note">Itens marcados como feitos na fila de Produção, pelo dia da fila. Produção registrada no Painel não diz a impressora e fica de fora.</p>
        </>}
        <h3>Filamento gasto por cor</h3>
        {!cores.length ? <p className="note">Nenhum filamento descontado dos rolos nesse período.</p> : <>
          <Tabela chave={(c) => c.cor} linhas={cores} colunas={[
            { titulo: 'Cor', cel: (c) => c.cor },
            { titulo: 'Gasto', cel: (c) => <span className="mgcel"><Barra v={c.g} max={maxG} /><strong className="valor">{c.g >= 1000 ? `${numero(c.g / 1000, 2)} kg` : `${numero(c.g, 0)} g`}</strong></span>, cls: () => 'mg' },
            { titulo: 'Custo', cel: (c) => c.custo ? money(c.custo) : '' }, { titulo: 'Rolos', cel: (c) => c.rolos }]} />
          <p className="note">O que saiu dos rolos (com purga e torre) pela fila de Produção e pelas produções registradas no Painel, com o preço do rolo de onde saiu.</p>
        </>}
      </section>
    </div>
  )
}
