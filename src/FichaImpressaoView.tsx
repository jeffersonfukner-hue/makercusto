// "Como imprimir": a ficha que veio do G-code (13/12/2026). Fechada por padrão, para não pesar o formulário.
// Usada na parte do produto (Produto.tsx) e na ficha de leitura do produto (FichaProduto.tsx).
import { AvisoDetalhe } from './AvisoDetalhe'
import { GRUPOS_FICHA, type FichaImpressao } from './domain/fichaImpressao'

export function FichaImpressaoView({ ficha, titulo = 'Como imprimir (do G-code)', aviso = true }: { ficha: FichaImpressao; titulo?: string; aviso?: boolean }) {
  const grupos = GRUPOS_FICHA.map((g) => ({ ...g, campos: g.campos.filter((c) => ficha.dados[c.chave]) })).filter((g) => g.campos.length)
  if (!grupos.length) return null
  const resumo = [ficha.dados.camada, ficha.dados.paredes && `${ficha.dados.paredes} paredes`, ficha.dados.preench, ficha.dados.tBico].filter(Boolean).join(' · ')
  return (<>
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
    </details>
    {aviso && <AvisoFichaGeral />}
  </>)
}

/** O G-code só traz a configuração geral. Em tela com várias fichas, usar uma vez só (as fichas com `aviso={false}`). */
export function AvisoFichaGeral() {
  return (
    <AvisoDetalhe texto="só a configuração geral foi importada.">
      <p>O arquivo do fatiador (G-code) não traz os ajustes feitos em uma peça só. Se você mudou paredes, preenchimento ou outra opção em uma peça, a ficha pode mostrar um valor diferente do usado.</p>
      <p>Para conferir, abra o projeto (.3mf) no fatiador e clique na peça. O custo não muda: o tempo e os gramas já vêm com esses ajustes.</p>
    </AvisoDetalhe>
  )
}
