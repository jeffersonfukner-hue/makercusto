// Sugestão de compra no Painel: filamento que falta para a fila e os pedidos, cor no fim e insumo no aviso. Um toque abre Financeiro > Movimentos > Comprei material.
import { ABRIR_ABA_FIN } from './domain/avisos'
import { compraSugerida, tituloSugestao } from './domain/compraSugerida'
import type { Filament } from './domain/filament'
import type { FaltaImprimir, ItemFila } from './domain/fila'
import type { Supply } from './domain/supply'
import { ListaLateral } from './FormLista'
import { money } from './format'
import type { Alerta } from './AlertasPainel'

/** Alerta "Comprar" para a faixa do Painel (AlertasPainel). */
export function alertaCompra(p: { rolos: Filament[]; fila: ItemFila[]; faltas: FaltaImprimir[]; insumos: Supply[]; podeComprar: boolean }): Alerta | null {
  const s = compraSugerida(p)
  if (!s.itens.length) return null
  const urgentes = s.itens.filter((x) => x.tipo === 'filamento' && x.precisa > x.resta).length
  const abrir = () => { if (!p.podeComprar) return; try { sessionStorage.setItem(ABRIR_ABA_FIN, 'compras') } catch { /* sem armazenamento */ } location.hash = '#/financeiro' }
  return { chave: 'compra', titulo: s.itens.length === 1 ? 'item para comprar' : 'itens para comprar', numero: s.itens.length, ruim: urgentes > 0,
    resumo: `${money(s.total)}${s.semPreco ? ` + ${s.semPreco} sem preço` : ''}${urgentes ? ` · ${urgentes} para a fila` : ''}`, conteudo: (
    <>
      <h2>Sugestão de compra</h2>
      <ListaLateral onAbrir={abrir} rotulo={(x) => p.podeComprar ? `Lançar compra: ${x.titulo}` : String(x.titulo)}
        itens={s.itens.map((x, i) => ({ id: String(i), titulo: tituloSugestao(x), sub: x.motivo, valor: x.custo === null ? 'sem preço' : money(x.custo), nota: x.loja || undefined }))} />
      <p className="note">Total estimado: <b>{money(s.total)}</b>{s.semPreco ? ` (mais ${s.semPreco} sem preço cadastrado)` : ''}. Preço da última compra de cada cor.</p>
    </>
  ) }
}
