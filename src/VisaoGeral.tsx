import { money } from './format'
import { margensProdutos, numerosDoMes, rolosEmUso } from './domain/visaoGeral'
import { hojeISO, type Pedido } from './domain/pedidos'
import type { Filament } from './domain/filament'
import type { Linha } from './domain/trabalhos'

const g = (n: number) => `${Math.round(n).toLocaleString('pt-BR')} g`

/** Visão geral do Painel (quadro aprovado em 30/11/2026): 4 números do mês, margem dos produtos e rolos em uso.
 *  `pedidos` nulo: o plano não tem pedidos; os números de venda mostram onde liberar. */
export function VisaoGeral({ pedidos, linhas, rolos }: { pedidos: Pedido[] | null; linhas: Linha[]; rolos: Filament[] }) {
  const n = numerosDoMes(pedidos ?? [], linhas, hojeISO())
  const margens = margensProdutos(linhas)
  const emUso = rolosEmUso(rolos)
  const acabando = emUso.filter((r) => r.acabando)
  const semPedidos = pedidos === null
  const kpis = [
    { rotulo: 'Vendido no mês', valor: semPedidos ? '—' : money(n.vendido), nota: semPedidos ? 'Pedidos no plano Pro' : `${n.entregues} ${n.entregues === 1 ? 'pedido entregue' : 'pedidos entregues'}`, cls: '' },
    { rotulo: 'Lucro no mês', valor: semPedidos ? '—' : money(n.lucro), nota: 'já sem as taxas dos canais', cls: semPedidos ? '' : n.lucro < 0 ? 'ruim' : 'bom' },
    { rotulo: 'A receber', valor: semPedidos ? '—' : money(n.aReceber), nota: n.atrasados ? `${n.atrasados} ${n.atrasados === 1 ? 'pedido atrasado' : 'pedidos atrasados'}` : 'nenhum atrasado', cls: n.aReceber > 0 ? 'ruim' : '' },
    { rotulo: 'Lucro por hora de máquina', valor: n.lucroHora === null ? '—' : money(n.lucroHora), nota: 'média dos produtos', cls: '' },
  ]
  return (
    <div className="visaogeral">
      <section className="kpis" aria-label="Números do mês">
        {kpis.map((k) => (
          <div className="kpi" key={k.rotulo}>
            <span>{k.rotulo}</span>
            <strong className={k.cls}>{k.valor}</strong>
            <small>{semPedidos && k.rotulo === 'Vendido no mês' ? <a href="#/planos">{k.nota}</a> : k.nota}</small>
          </div>
        ))}
      </section>
      <div className="vgcolunas">
        <section className="card2 vgmargens">
          <h2>Margem dos produtos</h2>
          {!margens.length ? <p className="note">Salve um produto com preço para ver a margem aqui.</p> : (
            <div className="tabelarolagem scroll">
              <table className="tmargens">
                <thead><tr><th scope="col">Produto</th><th scope="col" className="num custo">Custo</th><th scope="col" className="num">Preço</th><th scope="col">Margem</th></tr></thead>
                <tbody>{margens.map((m) => (
                  <tr key={m.id}>
                    <td>{m.nome}</td><td className="num suave custo">{money(m.custo)}</td><td className="num">{money(m.preco)}</td>
                    <td className="mg"><span className="mgcel"><span className="barra" aria-hidden="true"><i style={{ width: `${Math.round(m.margem * 100)}%` }} /></span><strong>{Math.round(m.margem * 100)}%</strong></span></td>
                  </tr>))}</tbody>
              </table>
            </div>
          )}
        </section>
        <section className="card2 vgrolos">
          <h2>Rolos em uso</h2>
          {!emUso.length ? <p className="note">Cadastre seus rolos em <a href="#/filamentos">Filamentos</a> para acompanhar quanto resta.</p> : (
            <ul>{emUso.map((r) => (
              <li key={r.id} className={r.acabando ? 'acabando' : ''}>
                <span className="bolinha" style={{ background: r.cor }} aria-hidden="true" />
                <span className="rolo"><span><strong>{r.nome}</strong><em>{g(r.restante)}</em></span>
                  <span className="barra" aria-hidden="true"><i style={{ width: `${Math.max(2, Math.round(r.fracao * 100))}%` }} /></span></span>
              </li>))}</ul>
          )}
          {acabando.length > 0 && <p className="note">{acabando.map((r) => r.nome).join(', ')} {acabando.length === 1 ? 'está acabando' : 'estão acabando'}. Veja em <a href="#/filamentos">Filamentos</a>.</p>}
        </section>
      </div>
    </div>
  )
}
