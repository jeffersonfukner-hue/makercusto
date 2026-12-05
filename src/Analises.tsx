// Aba Análises do Painel: últimos 12 meses, lucro por produto (e por hora de máquina) e por canal no período escolhido.
import { useState } from 'react'
import { destaques, inicioPeriodo, lucroPorCanal, lucroPorProduto, PERIODOS, ultimosMeses, type Periodo } from './domain/analises'
import { hojeISO, type Pedido } from './domain/pedidos'
import type { Linha } from './domain/trabalhos'
import { money, numero, pct } from './format'
import { Tabela } from './Tabela'

const NOME_MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const rotuloMes = (m: string) => `${NOME_MES[Number(m.slice(5)) - 1]}/${m.slice(2, 4)}`
const Barra = ({ v, max, ruim }: { v: number; max: number; ruim?: boolean }) =>
  <span className={ruim ? 'barra ruim' : 'barra'} aria-hidden="true"><i style={{ width: `${max > 0 ? Math.max(v > 0 ? 2 : 0, Math.round((Math.max(0, v) / max) * 100)) : 0}%` }} /></span>

export function Analises({ pedidos, linhas, hoje = hojeISO() }: { pedidos: Pedido[]; linhas: Linha[]; hoje?: string }) {
  const [periodo, setPeriodo] = useState<Periodo>('3m')
  const de = inicioPeriodo(periodo, hoje)
  const todos = ultimosMeses(pedidos, hoje)
  const meses = todos.slice(Math.max(0, todos.findIndex((m) => m.pedidos > 0))) // começa no primeiro mês com venda (menos rolagem no celular)
  const prod = lucroPorProduto(pedidos, de, linhas)
  const canais = lucroPorCanal(pedidos, de)
  const frases = destaques(prod, canais)
  const maxMes = Math.max(0, ...meses.map((m) => m.vendido))
  const maxProd = Math.max(0, ...prod.map((p) => p.lucro))
  if (!meses.some((m) => m.pedidos)) return <section className="card"><h2>Análises</h2><p className="note">Ainda sem pedidos fechados nos últimos 12 meses. Com pedidos confirmados ou entregues, aqui aparecem vendas, lucro por produto e por canal.</p></section>
  return (
    <div className="dash">
      <section className="card wide">
        <h2>{meses.length === 12 ? 'Últimos 12 meses' : `Desde ${rotuloMes(meses[0].mes)}`}</h2>
        <Tabela chave={(m) => m.mes} linhas={meses} colunas={[
          { titulo: 'Mês', cel: (m) => rotuloMes(m.mes) }, { titulo: 'Pedidos', cel: (m) => m.pedidos || '' },
          { titulo: 'Vendido', cel: (m) => <span className="mgcel"><Barra v={m.vendido} max={maxMes} /><strong className="valor">{m.vendido ? money(m.vendido) : ''}</strong></span>, cls: () => 'mg' },
          { titulo: 'Lucro', cel: (m) => m.pedidos ? money(m.lucro) : '', cls: (m) => (m.lucro < 0 ? 'loss' : undefined) }]} />
        <p className="note">Pedidos fechados (sem orçamentos e cancelados), pela data do pedido. Vendido sem o frete; lucro já sem taxas, imposto e frete grátis.</p>
      </section>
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
        </>}
      </section>
    </div>
  )
}
