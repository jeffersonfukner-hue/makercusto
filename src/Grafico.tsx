// Peças de gráfico do app todo (Análises, painel de canais): barra de proporção e colunas por mês. Mudou aqui, muda em todos.
const NOME_MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
/** "2026-12" → "dez/26". */
export const rotuloMes = (m: string) => `${NOME_MES[Number(m.slice(5)) - 1]}/${m.slice(2, 4)}`

/** Barra horizontal: v em relação ao max (vermelha quando ruim). Só visual; o número vai escrito ao lado. */
export const Barra = ({ v, max, ruim }: { v: number; max: number; ruim?: boolean }) =>
  <span className={ruim ? 'barra ruim' : 'barra'} aria-hidden="true"><i style={{ width: `${max > 0 ? Math.max(v > 0 ? 2 : 0, Math.round((Math.max(0, v) / max) * 100)) : 0}%` }} /></span>

/** Colunas por mês: vendido (clara) com o lucro dentro (cheia). Leitores de tela recebem a lista em texto. */
export function GraficoMeses({ meses, formato, titulo }: { meses: { mes: string; vendido: number; lucro: number }[]; formato: (c: number) => string; titulo: string }) {
  const max = Math.max(0, ...meses.map((m) => m.vendido))
  const alt = (v: number) => `${max > 0 ? Math.max(v > 0 ? 3 : 0, Math.round((Math.max(0, v) / max) * 100)) : 0}%`
  return (
    <figure className="grafmeses">
      <figcaption>{titulo} <span className="note"><i className="leg vend" /> vendido <i className="leg luc" /> lucro</span></figcaption>
      <ul className="sr">{meses.map((m) => <li key={m.mes}>{rotuloMes(m.mes)}: vendido {formato(m.vendido)}, lucro {formato(m.lucro)}</li>)}</ul>
      <div className="grafmeses-colunas" aria-hidden="true">
        {meses.map((m) => (
          <div key={m.mes} className="grafmeses-col" title={`${rotuloMes(m.mes)}: vendido ${formato(m.vendido)}, lucro ${formato(m.lucro)}`}>
            <div className="grafmeses-area"><span className="vend" style={{ height: alt(m.vendido) }}><span className={m.lucro < 0 ? 'luc ruim' : 'luc'} style={{ height: m.vendido > 0 ? `${Math.round((Math.max(0, m.lucro) / m.vendido) * 100)}%` : 0 }} /></span></div>
            <small>{rotuloMes(m.mes)}</small>
          </div>
        ))}
      </div>
    </figure>
  )
}
