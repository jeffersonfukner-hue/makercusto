// Entregas no Painel: pedidos atrasados ou com entrega em até 3 dias. Um toque abre o pedido.
import { ABRIR_PEDIDO } from './domain/avisos'
import { entregasPerto, totais, type Pedido } from './domain/pedidos'
import { ListaLateral } from './FormLista'
import { money } from './format'
import type { Alerta } from './AlertasPainel'

export const DIAS_ENTREGA = 3
const quando = (d: number) => d < 0 ? `atrasado ${-d} ${d === -1 ? 'dia' : 'dias'}` : d === 0 ? 'entrega hoje' : d === 1 ? 'entrega amanhã' : `entrega em ${d} dias`

/** Alerta "Entregas" para a faixa do Painel (AlertasPainel). */
export function alertaEntregas(pedidos: Pedido[], hoje: string): Alerta | null {
  const l = entregasPerto(pedidos, hoje, DIAS_ENTREGA)
  if (!l.length) return null
  const atrasados = l.filter((x) => x.dias < 0).length
  const hojeN = l.filter((x) => x.dias === 0).length
  const abrir = (id: string) => { try { sessionStorage.setItem(ABRIR_PEDIDO, id) } catch { /* sem armazenamento */ } location.hash = '#/pedidos' }
  return { chave: 'entregas', titulo: l.length === 1 ? 'entrega' : 'entregas', numero: l.length, ruim: atrasados > 0,
    resumo: [atrasados ? `${atrasados} ${atrasados === 1 ? 'atrasada' : 'atrasadas'}` : '', hojeN ? `${hojeN} hoje` : '', `até ${DIAS_ENTREGA} dias`].filter(Boolean).join(' · '), conteudo: (
    <>
      <h2>Entregas dos próximos {DIAS_ENTREGA} dias</h2>
      <ListaLateral onAbrir={abrir} rotulo={(x) => `Abrir pedido: ${x.titulo}`}
        itens={l.map(({ pedido: p, dias }) => ({ id: p.id, titulo: `#${p.numero} · ${p.clienteNome}`, sub: p.itens.map((i) => `${i.qtd} × ${i.nome}`).join(', '),
          valor: money(totais(p).total), nota: dias < 0 ? <span className="loss">{quando(dias)}</span> : quando(dias) }))} />
    </>
  ) }
}
