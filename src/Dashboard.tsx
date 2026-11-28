import { Tabela } from './Tabela'
import { useState } from 'react'
import { Composition } from './Composition'
import type { Linha } from './domain/trabalhos'
import { money, pct } from './format'
import { groupVersions } from './domain/versions'
import { ListaTrabalhos } from './ListaTrabalhos'

const date = (iso: string) => new Date(iso).toLocaleDateString('pt-BR')

export function Dashboard({ jobs: all, onOpen, onDelete }: { jobs: Linha[]; onOpen: (j: Linha) => void; onDelete: (js: Linha[]) => void }) {
  const [sel, setSel] = useState<string | null>(null)
  const groups = groupVersions(all)
  const jobs = groups.map((g) => g.latest)
  if (!jobs.length) return (
    <section className="card">
      <p><strong>Nenhum cálculo salvo ainda.</strong></p>
      <p>Faça um cálculo e clique em Salvar cálculo. Ele aparece aqui. Os dados ficam só neste navegador.</p>
      <a href="#/calculadora">Ir para a calculadora</a>
    </section>
  )
  const cur = jobs.find((j) => j.id === sel) ?? jobs[0]
  const byHour = [...jobs].sort((a, b) => b.profitPerHour - a.profitPerHour)
  return (
    <div className="dash">
      <section className="card">
        <h2>Últimos cálculos</h2>
        <ListaTrabalhos linhas={all} onOpen={onOpen} onDelete={onDelete} selId={cur.id} onSelect={(l) => setSel(l.id)} />
      </section>
      <section className="card">
        <h2>Custo por peça: {cur.name}</h2>
        <p className="big">{money(cur.unit)}</p>
        <Composition r={{ parts: cur.comp, total: cur.total }} totalLabel={cur.pieces > 1 ? 'Total do lote' : 'Total'} />
      </section>
      <section className="card wide">
        <h2>Margem bruta por trabalho</h2>
        <Tabela chave={(j) => j.id} linhas={jobs} colunas={[
          { titulo: 'Trabalho', cel: (j) => j.name }, { titulo: 'Receita', cel: (j) => money(j.revenue) }, { titulo: 'Custo do lote', cel: (j) => money(j.total) },
          { titulo: 'Margem bruta', cel: (j) => money(j.gross), cls: (j) => (j.gross < 0 ? 'loss' : undefined) }, { titulo: '%', cel: (j) => pct(j.grossPct) }]} />
        <p className="note">Receita menos todos os custos do lote. Sem preço praticado, usa o preço sugerido.</p>
      </section>
      <section className="card wide">
        <h2>Preço praticado e preço sugerido</h2>
        <Tabela chave={(j) => j.id} linhas={jobs} colunas={[
          { titulo: 'Trabalho', cel: (j) => j.name }, { titulo: 'Sugerido', cel: (j) => money(j.suggested) },
          { titulo: 'Praticado', cel: (j) => (j.priceIsSuggested ? 'não informado' : money(j.price)) },
          { titulo: 'Diferença', cel: (j) => (j.priceIsSuggested ? '-' : money(j.price - j.suggested)) },
          { titulo: 'Lucro por peça', cel: (j) => money(j.profitPerUnit), cls: (j) => (j.profitPerUnit < 0 ? 'loss' : undefined) }]} />
      </section>
      <section className="card wide">
        <h2>Lucro por hora de máquina</h2>
        <Tabela chave={(j) => j.id} linhas={byHour} colunas={[
          { titulo: 'Trabalho', cel: (j) => j.name }, { titulo: 'Lucro por hora', cel: (j) => money(j.profitPerHour), cls: (j) => (j.profitPerHour < 0 ? 'loss' : undefined) },
          { titulo: 'Horas do lote', cel: (j) => `${j.hours.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} h` }]} />
        <p className="note">Lucro do lote ÷ horas de impressão. Mostra quais trabalhos rendem mais pelo tempo de máquina.</p>
      </section>
    </div>
  )
}
