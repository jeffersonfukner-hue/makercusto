// Aviso da parte reaproveitada (opção A): o custo da parte mudou, o produto que a usa mudou junto. Mostra o efeito na margem.
import type { MudancaParte } from './domain/trabalhos'
import { money, pct } from './format'

export function textoMudanca(m: MudancaParte): string {
  const subiu = m.custoDepois > m.custoAntes
  const dif = money(Math.abs(m.custoDepois - m.custoAntes))
  const base = `${m.produto}: o custo ${subiu ? 'subiu' : 'caiu'} ${dif} (de ${money(m.custoAntes)} para ${money(m.custoDepois)}) porque ${m.partes.length > 1 ? `as partes ${m.partes.join(', ')} mudaram` : `a parte ${m.partes[0]} mudou`}.`
  if (m.precoProprio) return `${base} No seu preço de ${money(m.precoDepois)}, a margem ${subiu ? 'caiu' : 'subiu'} de ${pct(m.margemAntes)} para ${pct(m.margemDepois)}.${m.margemDepois < 0 ? ' Você está vendendo abaixo do custo.' : ''}`
  return `${base} O preço sugerido ${subiu ? 'subiu' : 'caiu'} para ${money(m.precoDepois)} e a margem continua a mesma.`
}

export function AvisoPartes({ mudancas }: { mudancas: MudancaParte[] }) {
  if (!mudancas.length) return null
  const ruim = mudancas.some((m) => m.precoProprio && m.margemDepois < m.margemAntes)
  return (
    <section className={ruim ? 'card2 avisopartes ruim' : 'card2 avisopartes'} role="status">
      <h2>Custo atualizado pelas partes</h2>
      <ul>{mudancas.map((m) => <li key={m.produto} className={m.precoProprio && m.margemDepois < 0 ? 'loss' : undefined}>{textoMudanca(m)}</li>)}</ul>
      <p className="note">Pedidos já feitos não mudam: cada um guarda o custo do dia. Para ajustar o preço, abra o produto em Produtos salvos e salve de novo: o aviso some.</p>
    </section>
  )
}
