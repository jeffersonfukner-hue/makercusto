// Produção > Personalizar (07/12/2026, pedido do dono): o que tem texto para pôr na peça e ainda não foi impresso,
// com o botão da próxima etapa (a montar → montado → impresso). O mesmo botão existe na ficha do pedido.
import { ICONES } from './Icones'
import { personalizacoesPendentes, proximaEtapa, ROTULO_ETAPA, VERBO_ETAPA, type EtapaPerson, type Pedido } from './domain/pedidos'
import { Tabela } from './Tabela'

export function Personalizar({ pedidos, onUpdate }: { pedidos: Pedido[]; onUpdate: (p: Pedido) => Promise<void> }) {
  const pend = personalizacoesPendentes(pedidos)
  if (!pend.length) return null
  const mudar = (p: Pedido, item: Pedido['itens'][number], etapa: EtapaPerson) => void onUpdate({ ...p, itens: p.itens.map((x) => (x === item ? { ...x, etapa } : x)) })
  return (
    <section className="card2">
      <h2>Personalizar <span className="note">({pend.length})</span></h2>
      <Tabela chave={(x, i) => `${x.pedido.id}-${i}`} linhas={pend} colunas={[
        { titulo: 'Pedido', cel: (x) => <a href={`#/pedidos`}>#{x.pedido.numero} · {x.pedido.clienteNome}</a> },
        { titulo: 'Peça', cel: (x) => `${x.item.qtd} × ${x.item.nome}` },
        { titulo: 'Texto na peça', cel: (x) => <strong>{x.item.personalizacao}</strong> },
        { titulo: 'Etapa', cel: (x) => <span className={`pill st-${x.item.etapa === 'montado' ? 'producao' : 'atrasado'}`}>{ROTULO_ETAPA[x.item.etapa ?? 'montar']}</span> },
      ]} acoes={(x) => { const prox = proximaEtapa(x.item.etapa); return prox ? <button type="button" className="primary" onClick={() => mudar(x.pedido, x.item, prox)}>{ICONES.check}<span>{VERBO_ETAPA[prox]}</span></button> : null }} />
    </section>
  )
}
