import { useState } from 'react'
import { Fld } from './Campos'
import { Aviso } from './Aviso'
import { Tabela } from './Tabela'
import type { Linha } from './domain/trabalhos'
import { planoProducao, validarPlano, horasPorPeca } from './domain/producao'
import { diasBR, money, numero, pct } from './format'

const num = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')))
const CENARIOS = [20, 30, 40, 100, 1000]

/** Planejamento de produção: escolha um trabalho e uma quantidade e veja prazo, custo, receita e lucro. */
export function Producao({ jobs }: { jobs: Linha[] }) {
  const [id, setId] = useState(jobs[0]?.id ?? '')
  const [qty, setQty] = useState('1000')
  const [horas, setHoras] = useState('20')
  const [imp, setImp] = useState('1')
  const job = jobs.find((j) => j.id === id) ?? jobs[0]
  if (!job) return null
  const q = num(qty), h = num(horas), n = num(imp)
  const erros = validarPlano(q, h, n)
  const plano = erros.length ? null : planoProducao(job, q, h, n)
  const cenarios = [...new Set([...CENARIOS, ...(erros.length ? [] : [q])])].sort((a, b) => a - b)
  // Cenários usam as horas e impressoras digitadas; se estiverem inválidas, os padrões (20 h, 1 impressora).
  const hOk = h > 0 && h <= 24 ? h : 20, nOk = Number.isInteger(n) && n >= 1 ? n : 1
  const pl = (c: number) => planoProducao(job, c, hOk, nOk)
  const loss = (v: number) => (v < 0 ? 'loss' : undefined)
  return (
    <section className="card wide" data-tab="producao">
      <h2>Planejamento de produção</h2>
      <p className="note">Escolha um trabalho e quantas peças quer fazer. Veja quanto tempo leva e quanto sobra de lucro.</p>
      <div className="trio4">
        <Fld label="Trabalho">
          <select value={job.id} onChange={(e) => setId(e.target.value)}>
            {jobs.map((j) => <option key={j.id} value={j.id}>{j.name} ({money(j.unit)})</option>)}
          </select>
        </Fld>
        <Fld label="Quantidade de peças" unit="un" mode="numeric" value={qty} onChange={setQty} />
        <Fld label="Horas de impressão por dia" unit="h" value={horas} onChange={setHoras} />
        <Fld label="Impressoras" unit="un" mode="numeric" value={imp} onChange={setImp} />
      </div>
      {erros.length > 0 && <Aviso erro={erros[0]} />}
      {plano && (
        <>
          <div className="trio plano">
            <div className="k"><small>Tempo para produzir</small><strong>{diasBR(plano.dias)}</strong><small>{numero(plano.horasMaquina, 1)} h de máquina</small></div>
            <div className="k"><small>Por dia</small><strong>{numero(plano.pecasPorDia, 0)} peças</strong><small>{numero(horasPorPeca(job), 2)} h por peça</small></div>
            <div className="k"><small>Lucro total</small><strong className={loss(plano.lucro)}>{money(plano.lucro)}</strong><small>{money(plano.lucroPorDia)} por dia · margem {pct(plano.margem)}</small></div>
          </div>
          <p className="note">Custo {money(plano.custo)} · receita {money(plano.receita)} {job.priceIsSuggested ? '(com o preço sugerido, porque não há preço praticado)' : '(com o preço praticado)'}.</p>
        </>
      )}
      <h3>Comparar quantidades</h3>
      <Tabela chave={(c) => String(c)} linhas={cenarios} colunas={[
        { titulo: 'Peças', cel: (c) => numero(c, 0) },
        { titulo: 'Tempo', cel: (c) => diasBR(pl(c).dias) },
        { titulo: 'Custo', cel: (c) => money(pl(c).custo) },
        { titulo: 'Receita', cel: (c) => money(pl(c).receita) },
        { titulo: 'Lucro', cel: (c) => money(pl(c).lucro), cls: (c) => loss(pl(c).lucro) },
      ]} />
    </section>
  )
}
