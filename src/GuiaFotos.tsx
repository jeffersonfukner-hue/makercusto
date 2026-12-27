// Guia de fotos do anúncio (27/12/2026, pedido do dono): abre ao lado, sem sair do anúncio. Lista para marcar, como tirar e o que o canal pede.
import { Fld } from './Campos'
import { PainelEspiar } from './FichaBase'
import { COMO_FOTOGRAFAR, LADO_FOTO, comArtigo, listaDeFotos, maxFotos, type CanalAnuncio } from './domain/anuncios'

export function GuiaFotos({ produto, canal, fotos, onFotos, feitas, onFeitas, onFechar }: {
  produto: string; canal: CanalAnuncio; fotos: string; onFotos: (v: string) => void
  feitas: string[]; onFeitas: (v: string[]) => void; onFechar: () => void
}) {
  const { itens, daIA } = listaDeFotos(fotos)
  const prontas = itens.filter((i) => feitas.includes(i)).length
  return (
    <PainelEspiar titulo="Como tirar as fotos" sub={produto} onFechar={onFechar} fechar="Fechar e voltar ao anúncio" foco="input">
      <section className="guiafotos">
        <h3>Fotos para tirar <small>{prontas} de {itens.length}</small></h3>
        <p className="note">{daIA ? 'Lista feita para este produto.' : 'Lista que serve para quase toda peça. Se usar "Escrever com a IA", aqui entra a lista feita para o produto.'}</p>
        <ul className="guia-lista">{itens.map((i) => (
          <li key={i}><label><input type="checkbox" checked={feitas.includes(i)} onChange={(e) => onFeitas(e.target.checked ? [...feitas, i] : feitas.filter((x) => x !== i))} /><span>{i}</span></label></li>))}</ul>
        <h3>Como tirar com o celular</h3>
        <ol>{COMO_FOTOGRAFAR.map((p) => <li key={p.titulo}><strong>{p.titulo}</strong> {p.texto}</li>)}</ol>
        <h3>Para usar {comArtigo(canal, 'em')}</h3>
        <ul>
          <li>Capa com fundo branco, a peça inteira e no centro.</li>
          <li>Nada de texto, logo, preço ou moldura na capa.</li>
          <li>Foto quadrada, com {LADO_FOTO} px ou mais de cada lado. Foto de celular já passa disso.</li>
          <li>Até {maxFotos(canal)} fotos por anúncio.</li>
        </ul>
        <details><summary>Editar a lista de fotos</summary>
          <Fld label="Uma foto por linha" info="Vazia, volta a lista de sempre. É salva junto com o anúncio.">
            <textarea rows={6} maxLength={2000} value={fotos} onChange={(e) => onFotos(e.target.value)} placeholder={itens.slice(0, 2).join('\n')} /></Fld>
        </details>
      </section>
    </PainelEspiar>
  )
}
