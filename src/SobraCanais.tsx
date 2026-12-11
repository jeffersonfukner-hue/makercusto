// "Quanto sobra em cada canal" (10/12/2026, quadro "navegação simplificada", lote 2 da calculadora).
// Vendendo a peça pelo mesmo preço em cada canal cadastrado: quanto sobra depois das taxas, do imposto e do custo.
// A conta é a do Painel de canais (`matrizProdutos` em domain/canais.ts): mudou lá, muda aqui.
import { matrizProdutos, type Canal, type Imposto } from './domain/canais'
import { money, pct } from './format'

export function SobraCanais({ custo, preco, canais, imposto, meta }: { custo: number; preco: number; canais: Canal[]; imposto: Imposto; meta: number }) {
  const [linha] = matrizProdutos([{ id: 'calc', nome: '', custo, preco }], canais, meta, imposto)
  if (!linha || !canais.length) return null
  return (
    <section className="card2 sobracanais" aria-labelledby="sobra-titulo">
      <h2 id="sobra-titulo">Quanto sobra em cada canal</h2>
      <p className="note">Vendendo a {money(preco)} por peça. Meta de {meta}% de margem.</p>
      <ul>
        {linha.canais.map((c) => {
          const canal = canais.find((x) => x.id === c.canalId)
          return (
            <li key={c.canalId} className={c.sinal}>
              <span>{canal?.nome ?? 'Canal'}{c.sinal !== 'bom' && c.precoMeta ? <small>para a meta: {money(c.precoMeta)}</small> : null}</span>
              <strong>{c.lucro >= 0 ? `sobra ${money(c.lucro)}` : `falta ${money(-c.lucro)}`}<small>{pct(c.margem)}</small></strong>
            </li>
          )
        })}
      </ul>
      <a className="linkish" href="#/canais">Ajustar taxas dos canais</a>
    </section>
  )
}
