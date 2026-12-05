// Avisos do Painel: contas, faturas e devoluções a sócio que vencem nos próximos dias ou já venceram. Um toque abre o Financeiro na aba certa.
import { ABRIR_ABA_FIN, avisosDoPainel, JANELA_DIAS } from './domain/avisos'
import type { ContaFixa, Lancamento } from './domain/financeiro'
import type { Socio } from './domain/socios'
import { ListaLateral } from './FormLista'
import { money } from './format'

export function AvisosPainel(p: { socios: Socio[]; lancs: Lancamento[]; contas: ContaFixa[]; cartoes: Record<string, string>; hoje: string }) {
  const avisos = avisosDoPainel(p)
  if (!avisos.length) return null
  const atrasados = avisos.filter((a) => a.atrasado).length
  const abrir = (aba: string) => { try { sessionStorage.setItem(ABRIR_ABA_FIN, aba) } catch { /* sem armazenamento */ } location.hash = '#/financeiro' }
  return (
    <section className={atrasados ? 'card2 avisopartes ruim' : 'card2 avisopartes'} role="status">
      <h2>A pagar nos próximos {JANELA_DIAS} dias <span className="note">({avisos.length}{atrasados ? `, ${atrasados} ${atrasados === 1 ? 'atrasado' : 'atrasados'}` : ''})</span></h2>
      <ListaLateral onAbrir={(id) => abrir(avisos[Number(id)].aba)} rotulo={(x) => `Abrir no Financeiro: ${avisos[Number(x.id)].texto}`}
        itens={avisos.map((a, i) => ({ id: String(i), titulo: a.texto, valor: money(a.valor), nota: a.atrasado ? <span className="loss">atrasado</span> : a.tipo === 'socio' ? 'sócio' : a.tipo === 'parcela' ? 'cartão ou boleto' : 'conta fixa' }))} />
    </section>
  )
}
