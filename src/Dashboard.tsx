import type { ItemFila } from './domain/fila'
import { Analises } from './Analises'
import { Tabela } from './Tabela'
import { Producao } from './Producao'
import { TelaBloqueada } from './SemConta'
import type { ApiRegistros } from './useRegistros'
import type { EstoquesProducao } from './Producao'
import { Abas } from './Abas'
import type { Filament } from './domain/filament'
import { useState } from 'react'
import { Composition } from './Composition'
import type { Linha } from './domain/trabalhos'
import { money, numero, pct } from './format'
import { groupVersions } from './domain/versions'
import { ListaTrabalhos } from './ListaTrabalhos'
import { VisaoGeral } from './VisaoGeral'
import type { Pedido } from './domain/pedidos'


export type AbaPainel = 'geral' | 'resumo' | 'producao' | 'margens' | 'analises'

export function Dashboard({ fila, jobs: all, onOpen, onDelete, aviso, aba, onAba, rolos, onProduzir, historico, estoques, soResumo, pedidos }: { fila?: ItemFila[]; pedidos?: Pedido[] | null; aviso?: string; soResumo?: boolean; estoques?: EstoquesProducao; historico?: ApiRegistros; rolos?: Filament[]; onProduzir?: (a: Filament[]) => Promise<void>; jobs: Linha[]; onOpen: (j: Linha) => void; onDelete: (js: Linha[]) => void; aba: AbaPainel; onAba: (a: AbaPainel) => void }) {
  const [sel, setSel] = useState<string | null>(null)
  const groups = groupVersions(all)
  const jobs = groups.map((g) => g.latest)
  const geral = <VisaoGeral pedidos={pedidos ?? null} linhas={jobs} rolos={rolos ?? []} />
  if (!jobs.length) return aba === 'geral' ? geral : (
    <section className="card">
      <p><strong>Nenhum cálculo salvo ainda.</strong></p>
      <p>Faça um cálculo e clique em Salvar cálculo. Ele aparece aqui. Os dados ficam só neste navegador.</p>
      <a href="#/calculadora">Ir para a calculadora</a>
    </section>
  )
  const cur = jobs.find((j) => j.id === sel) ?? jobs[0]
  const byHour = [...jobs].sort((a, b) => b.profitPerHour - a.profitPerHour)
  const byMargin = [...jobs].sort((a, b) => b.grossPct - a.grossPct)
  const piores = byMargin[byMargin.length - 1]
  const prejuizo = jobs.filter((j) => j.gross < 0).length
  // Plano Grátis: só o Resumo; Produção e Margens mostram o que liberam (plano Comunidade).
  const painel = (k: AbaPainel, children: React.ReactNode) => <div role="tabpanel" id={`painel-${k}`} aria-labelledby={`tab-${k}`} hidden={aba !== k}>
    {soResumo && k !== 'resumo' && k !== 'geral' ? <TelaBloqueada rota="painel" plano="Comunidade" /> : children}</div>
  return (
    <>
      <Abas rotulo="Seções do painel" ativa={aba} onChange={onAba} abas={[
        { chave: 'geral', titulo: 'Geral' }, { chave: 'resumo', titulo: 'Cálculos', contagem: all.length }, { chave: 'producao', titulo: 'Produção' }, { chave: 'margens', titulo: 'Margens' }, { chave: 'analises', titulo: 'Análises' }]} />
      {painel('geral', geral)}
      {painel('resumo', (
        <div className="dash">
          <section className="card">
            <h2>Últimos cálculos</h2>
            {aviso && <p className="errors" role="alert">{aviso}</p>}
            <ListaTrabalhos linhas={all} onOpen={onOpen} onDelete={onDelete} selId={cur.id} onSelect={(l) => setSel(l.id)} />
          </section>
          <section className="card">
            <h2>Custo por peça: {cur.name}</h2>
            <p className="big">{money(cur.unit)}</p>
            <Composition r={{ parts: cur.comp, total: cur.total }} totalLabel={cur.pieces > 1 ? 'Total do lote' : 'Total'} />
          </section>
        </div>
      ))}
      {painel('producao', <div className="dash"><Producao jobs={jobs} rolos={rolos} onProduzir={onProduzir} historico={historico} estoques={estoques} /></div>)}
      {painel('analises', aba !== 'analises' ? null : pedidos ? <Analises pedidos={pedidos} linhas={all} fila={fila ?? []} rolos={rolos ?? []} historico={historico ?? null} /> : <TelaBloqueada rota="pedidos" plano="Pro" />)}
      {painel('margens', (
        <div className="dash">
          <section className="card span2">
            <h2>Em destaque</h2>
            <div className="destaques">
              <div><small>Rende mais por hora de máquina</small><strong>{byHour[0].name}</strong><span>{money(byHour[0].profitPerHour)} por hora</span></div>
              <div><small>Maior margem</small><strong>{byMargin[0].name}</strong><span>{pct(byMargin[0].grossPct)}</span></div>
              <div><small>{prejuizo ? 'Dando prejuízo' : 'Menor margem'}</small><strong className={prejuizo ? 'loss' : undefined}>{prejuizo ? `${prejuizo} ${prejuizo === 1 ? 'trabalho' : 'trabalhos'}` : piores.name}</strong><span>{prejuizo ? 'Revise o preço praticado.' : pct(piores.grossPct)}</span></div>
            </div>
          </section>
          <section className="card">
            <h2>Lucro por hora de máquina</h2>
            <Tabela chave={(j) => j.id} linhas={byHour} colunas={[
              { titulo: 'Trabalho', cel: (j) => j.name }, { titulo: 'Lucro por hora', cel: (j) => money(j.profitPerHour), cls: (j) => (j.profitPerHour < 0 ? 'loss' : undefined) },
              { titulo: 'Horas do lote', cel: (j) => `${numero(j.hours)} h` }]} />
            <p className="note">Lucro do lote ÷ horas de impressão. Mostra quais trabalhos rendem mais pelo tempo de máquina.</p>
          </section>
          <section className="card">
            <h2>Margem bruta por trabalho</h2>
            <Tabela chave={(j) => j.id} linhas={jobs} colunas={[
              { titulo: 'Trabalho', cel: (j) => j.name }, { titulo: 'Receita', cel: (j) => money(j.revenue) }, { titulo: 'Custo do lote', cel: (j) => money(j.total) },
              { titulo: 'Margem bruta', cel: (j) => money(j.gross), cls: (j) => (j.gross < 0 ? 'loss' : undefined) }, { titulo: '%', cel: (j) => pct(j.grossPct) }]} />
            <p className="note">Receita menos todos os custos do lote. Sem preço praticado, usa o preço sugerido.</p>
          </section>
          <section className="card span2">
            <h2>Preço praticado e preço sugerido</h2>
            <Tabela chave={(j) => j.id} linhas={jobs} colunas={[
              { titulo: 'Trabalho', cel: (j) => j.name }, { titulo: 'Sugerido', cel: (j) => money(j.suggested) },
              { titulo: 'Praticado', cel: (j) => (j.priceIsSuggested ? 'não informado' : money(j.price)) },
              { titulo: 'Diferença', cel: (j) => (j.priceIsSuggested ? '-' : money(j.price - j.suggested)) },
              { titulo: 'Lucro por peça', cel: (j) => money(j.profitPerUnit), cls: (j) => (j.profitPerUnit < 0 ? 'loss' : undefined) }]} />
          </section>
        </div>
      ))}
    </>
  )
}
