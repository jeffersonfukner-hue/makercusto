// "Como imprimir": a ficha que veio do G-code (13/12/2026). Fechada por padrão, para não pesar o formulário.
// Usada na parte do produto (Produto.tsx) e na ficha de leitura do produto (FichaProduto.tsx).
import { GRUPOS_FICHA, type FichaImpressao } from './domain/fichaImpressao'

export function FichaImpressaoView({ ficha, titulo = 'Como imprimir (do G-code)' }: { ficha: FichaImpressao; titulo?: string }) {
  const grupos = GRUPOS_FICHA.map((g) => ({ ...g, campos: g.campos.filter((c) => ficha.dados[c.chave]) })).filter((g) => g.campos.length)
  if (!grupos.length) return null
  const resumo = [ficha.dados.camada, ficha.dados.paredes && `${ficha.dados.paredes} paredes`, ficha.dados.preench, ficha.dados.tBico].filter(Boolean).join(' · ')
  return (
    <details className="fichaimp">
      <summary><span className="fichaimp-titulo">{titulo}</span>{resumo && <span className="fichaimp-resumo">{resumo}</span>}</summary>
      <div className="fichaimp-grupos">
        {grupos.map((g) => (
          <section key={g.titulo} className="fichaimp-grupo" aria-label={g.titulo}>
            <h4>{g.titulo}</h4>
            <dl>{g.campos.map((c) => <div key={c.chave}><dt>{c.rotulo}</dt><dd>{ficha.dados[c.chave]}</dd></div>)}</dl>
          </section>
        ))}
      </div>
      {ficha.ajustados.length > 0 && <p className="fichaimp-ajustes"><b>Ajustado no perfil:</b> {ficha.ajustados.join(', ')}.</p>}
      <p className="fichaimp-ajustes">Esta é a configuração geral do arquivo. Se você mudou algo só em uma peça no fatiador, confira lá: o G-code não informa.</p>
    </details>
  )
}
