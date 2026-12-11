import { useEffect, useState } from 'react'
import { cloud } from './supabase'
import { ultimasPublicadas, type Dica } from './dicas'

export function LandingHero() {
  return (
    <section className="lhero">
      <h1>Quanto custa de verdade cada peça impressa em 3D?</h1>
      <p className="lead">Some filamento, energia, máquina, seu tempo e as falhas em segundos e descubra o preço que dá lucro. O cálculo rápido é grátis e não pede cadastro.</p>
    </section>
  )
}

function Waitlist() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'ok' | 'erro'>('idle')
  const [msg, setMsg] = useState('')
  if (!cloud) return null
  const join = async () => {
    try { await cloud!.waitlist.join(email); setState('ok'); setMsg('Pronto. Avisamos você por e-mail quando os planos pagos abrirem.') }
    catch (e) { setState('erro'); setMsg((e as Error).message) }
  }
  return (
    <form className="wait" onSubmit={(e) => { e.preventDefault(); void join() }} noValidate>
      <label><span>Seu e-mail</span>
        <span className="input"><input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@exemplo.com" /></span></label>
      <button type="submit" className="primary">Quero ser avisado</button>
      {msg && <p className={state === 'erro' ? 'errors' : 'note'} role="status">{msg}</p>}
      <small>Usamos o e-mail só para avisar sobre os planos pagos. Nada de spam. Para sair da lista, é só pedir. <a href="/privacidade/">Privacidade</a></small>
    </form>
  )
}

/** Últimas dicas publicadas, com link para a página pública de cada uma (/dicas/<id>/). Sem banco ou sem dica publicada, não aparece. */
export function UltimasDicas() {
  const [lista, setLista] = useState<Dica[]>([])
  useEffect(() => {
    if (!cloud) return
    let vivo = true
    cloud.dicas.recentes().then((r) => { if (vivo) setLista(ultimasPublicadas(r)) }).catch(() => {})
    return () => { vivo = false }
  }, [])
  if (!lista.length) return null
  return (
    <section aria-labelledby="ultimas-dicas">
      <h2 id="ultimas-dicas">Últimas dicas de impressão 3D</h2>
      <div className="pp-cards">
        {lista.map((d) => (
          <a className="card pp-card" key={d.id} href={`/dicas/${d.id}/`}>
            <strong>{d.titulo}</strong>
            <span>{d.sintoma ?? d.quando}</span>
          </a>
        ))}
      </div>
      <p className="note"><a href="/dicas/">Ver todas as dicas</a></p>
    </section>
  )
}

export function LandingSections() {
  return (
    <div className="landing">
      <UltimasDicas />
      <section>
        <h2>O que o MakerCusto faz por você</h2>
        <div className="three-cards">
          <div className="card"><h3>Mostra para onde vai o custo</h3><p>Filamento, purga e torre das trocas de cor, energia, desgaste da máquina, seu tempo e as falhas, tudo separado.</p></div>
          <div className="card"><h3>Produto de várias partes</h3><p>Caneca com 4 impressões, várias cores e itens comprados como o copo de alumínio: o custo do produto fecha de ponta a ponta.</p></div>
          <div className="card"><h3>Seus preços de verdade</h3><p>Cadastre cada rolo com o preço que você pagou, cada fornecedor e sua impressora. O custo muda quando o preço muda.</p></div>
        </div>
      </section>
      <section>
        <h2>Planos</h2>
        <div className="plans">
          <div className="card">
            <h3>Sem conta</h3>
            <ul>
              <li>Calculadora no modo básico e avançado</li>
              <li>Cálculo rápido, nada fica salvo</li>
            </ul>
          </div>
          <div className="card">
            <h3>Conta grátis</h3>
            <ul>
              <li>Entre com a conta Google</li>
              <li>Salve seus cálculos e use de qualquer aparelho, com limite de itens salvos</li>
            </ul>
          </div>
          <div className="card plan-pro">
            <h3>Planos pagos <span className="tag">em breve</span></h3>
            <ul>
              <li>Importar o G-code do fatiador e produto com várias partes</li>
              <li>Estoque, pedidos, clientes, canais de venda e consignação</li>
            </ul>
            <Waitlist />
          </div>
        </div>
      </section>
    </div>
  )
}
