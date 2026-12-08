// Avisos do Painel: contas, faturas e devoluções a sócio que vencem nos próximos dias ou já venceram. Um toque abre o Financeiro na aba certa.
import { ABRIR_ABA_FIN, avisosDoPainel, JANELA_DIAS } from './domain/avisos'
import type { ContaFixa, Lancamento } from './domain/financeiro'
import type { Socio } from './domain/socios'
import { ListaLateral } from './FormLista'
import { money } from './format'
import type { Alerta } from './AlertasPainel'

/** Alerta "A pagar" para a faixa do Painel (AlertasPainel). */
export function alertaAPagar(p: { socios: Socio[]; lancs: Lancamento[]; contas: ContaFixa[]; cartoes: Record<string, string>; hoje: string }): Alerta | null {
  const avisos = avisosDoPainel(p)
  if (!avisos.length) return null
  const atrasados = avisos.filter((a) => a.atrasado).length
  const total = avisos.reduce((t, a) => t + a.valor, 0)
  const abrir = (aba: string) => { try { sessionStorage.setItem(ABRIR_ABA_FIN, aba) } catch { /* sem armazenamento */ } location.hash = '#/financeiro' }
  return { chave: 'apagar', titulo: `a pagar em ${JANELA_DIAS} dias`, numero: avisos.length, ruim: atrasados > 0,
    resumo: `${money(total)}${atrasados ? ` · ${atrasados} ${atrasados === 1 ? 'atrasado' : 'atrasados'}` : ''}`, conteudo: (
    <>
      <h2>A pagar nos próximos {JANELA_DIAS} dias</h2>
      <ListaLateral onAbrir={(id) => abrir(avisos[Number(id)].aba)} rotulo={(x) => `Abrir no Financeiro: ${avisos[Number(x.id)].texto}`}
        itens={avisos.map((a, i) => ({ id: String(i), titulo: a.texto, valor: money(a.valor), nota: a.atrasado ? <span className="loss">atrasado</span> : a.tipo === 'socio' ? 'sócio' : a.tipo === 'parcela' ? 'cartão ou boleto' : 'conta fixa' }))} />
    </>
  ) }
}
