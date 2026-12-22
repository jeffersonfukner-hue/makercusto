// Página inicial para quem não tem conta (14/12/2026, pedido do dono): a calculadora grátis é a vitrine e,
// em volta dela, a landing do MakerCusto: promessa, o que a conta faz, como funciona, planos, Fundadores, dicas e dúvidas.
// Planos e preços vêm de domain/planos.ts (mesmos cartões da tela Planos): mudou lá, muda aqui.
import { useEffect, useState } from 'react'
import { cloud } from './supabase'
import { ultimasPublicadas, type Dica } from './dicas'
import { useConfigSistema } from './configSistema'
import { emLancamento } from './domain/admin'
import { FUNDADOR_PADRAO, FUNDADOR_PRAZO_DIAS, textoReserva } from './domain/fundadores'
import { money } from './format'
import { CartoesPlanos, ContadorFundadoresView, useContadorFundadores } from './Planos'

/** Data do fim do lançamento (dd/mm/aaaa) se o período estiver valendo hoje; senão, null. */
function useLancamento(): string | null {
  const cfg = useConfigSistema()
  if (!cfg.lancamentoAte || !emLancamento(cfg, new Date().toLocaleDateString('sv-SE'))) return null
  const [a, m, d] = cfg.lancamentoAte.split('-')
  return `${d}/${m}/${a}`
}

/** Leva até a calculadora (id="inicio-calc" no topo dela). As rotas usam #, então nada de link com âncora. */
const irParaCalculadora = () => document.getElementById('inicio-calc')?.scrollIntoView({ behavior: 'smooth', block: 'start' })

export const FATIADORES = 'Bambu Studio, OrcaSlicer, Cura, PrusaSlicer, Creality Print e Anycubic Slicer Next'

export function LandingHero({ onEntrar }: { onEntrar?: () => void }) {
  const ate = useLancamento()
  return (
    <section className="lhero">
      {ate && <p className="lhero-selo"><b>Lançamento:</b> crie sua conta e use tudo do plano Pro grátis até {ate}.</p>}
      <h1>Quanto custa de verdade cada peça impressa em 3D?</h1>
      <p className="lead">Some filamento, energia, máquina, seu tempo e as falhas em segundos e descubra o preço que dá lucro. O cálculo rápido é grátis e não pede cadastro.</p>
      <div className="lhero-acoes">
        <button type="button" className="primary" onClick={irParaCalculadora}>Calcular agora</button>
        {onEntrar && <button type="button" onClick={onEntrar}>Entrar com Google, grátis</button>}
      </div>
      <ul className="lhero-provas">
        <li>Sem cadastro para calcular</li>
        <li>Celular, tablet e computador</li>
        <li>Lê o G-code do seu fatiador</li>
      </ul>
    </section>
  )
}

function Waitlist({ vagas, onEntrou }: { vagas: number; onEntrou?: () => void }) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'ok' | 'erro'>('idle')
  const [msg, setMsg] = useState('')
  if (!cloud) return null
  const join = async () => {
    try { const pos = await cloud!.waitlist.join(email); setState('ok'); setMsg(textoReserva(pos, vagas)); setEmail(''); onEntrou?.() }
    catch (e) { setState('erro'); setMsg((e as Error).message) }
  }
  return (
    <form className="wait" onSubmit={(e) => { e.preventDefault(); void join() }} noValidate>
      <label><span>Seu e-mail</span>
        <span className="input"><input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@exemplo.com" /></span></label>
      <button type="submit" className="primary">Reservar minha vaga</button>
      {msg && <p className={state === 'erro' ? 'errors' : 'note'} role="status">{msg}</p>}
      <small>Usamos o e-mail só para avisar sobre a vaga e os planos pagos. Nada de spam. Para sair da lista, é só pedir. <a href="/privacidade/">Privacidade</a></small>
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

/** O que a conta faz. plano = onde aparece por inteiro (o Grátis prova com limite). Só o que já existe no app. */
const RECURSOS: { titulo: string; texto: string; plano: string }[] = [
  { titulo: 'Importa o G-code do fatiador', texto: `Peso, tempo e cores se preenchem sozinhos, com a purga e a torre das trocas de cor separadas. Funciona com ${FATIADORES}.`, plano: 'Grátis com limite' },
  { titulo: 'Produtos e rolos com seus preços', texto: 'Caneca com 4 impressões, várias cores e o copo de alumínio comprado: o custo fecha de ponta a ponta. Cada rolo com o preço que você pagou e aviso quando está acabando.', plano: 'Comunidade' },
  { titulo: 'Quanto sobra em cada canal', texto: 'Venda direta, Mercado Livre, Shopee, TikTok Shop e loja física com as taxas de verdade, e o preço que bate a sua meta em cada um.', plano: 'Comunidade' },
  { titulo: 'Pedidos, clientes e produção', texto: 'Fila de cada impressora com o que falta para os pedidos, clientes, consignação em lojas e o lucro real de cada venda.', plano: 'Pro' },
  { titulo: 'Financeiro do negócio', texto: 'Compras, contas fixas, cartões, sócios e o resultado do mês em dinheiro de verdade. Confere até o extrato do banco.', plano: 'Pro' },
  { titulo: 'MakerMolde: crie a peça sem modelar', texto: 'Chaveiro, placa de mesa e letra com nome, com textura, um ou uma lista inteira, e o arquivo .3mf pronto para o fatiador.', plano: 'Grátis com limite (em testes)' },
]

const PASSOS: { titulo: string; texto: string }[] = [
  { titulo: 'Calcule grátis', texto: 'Use a calculadora aqui mesmo, sem cadastro, para chegar ao preço da peça.' },
  { titulo: 'Entre com Google', texto: 'A conta é grátis. Seus cálculos ficam guardados e abrem em qualquer aparelho.' },
  { titulo: 'Cuide do negócio inteiro', texto: 'Produtos, estoque, pedidos e dinheiro no mesmo lugar, quando você quiser ir além do preço.' },
]

function perguntas(ate: string | null): { p: string; r: string }[] {
  return [
    { p: 'Preciso pagar para usar?', r: `Não. A calculadora funciona sem cadastro, e a conta grátis guarda até 10 produtos.${ate ? ` No lançamento, até ${ate}, toda conta usa todos os recursos do Pro.` : ' Conta nova testa o plano Comunidade por 7 dias.'}` },
    { p: 'Funciona no celular?', r: 'Sim. Funciona no celular, no tablet e no computador, e dá para instalar como aplicativo na tela inicial.' },
    { p: 'Quais fatiadores ele lê?', r: `O G-code do ${FATIADORES}. O app lê peso, tempo, cores e a configuração de impressão gravada no arquivo.` },
    { p: 'Outras pessoas veem meus preços?', r: 'Não. Clientes, pedidos, preços e margens são só seus, em qualquer plano.' },
    { p: 'Como vou pagar quando assinar?', r: 'Cartão de crédito, Pix Automático ou Pix, por mês ou por ano (12 meses pelo preço de 10). A assinatura abre em breve.' },
    { p: 'Se eu parar de pagar, perco meus dados?', r: 'Não. A conta volta para o Grátis e nada é apagado: o que passar do limite fica guardado e você continua vendo.' },
  ]
}

/** Fundadores na página inicial: contador 0/100, reserva pelo e-mail e a regra do prazo quando a venda abrir. */
function Fundadores() {
  const [c, recarregar] = useContadorFundadores()
  const vagas = c?.vagas ?? FUNDADOR_PADRAO.vagas
  return (
    <section className="card2 fundadores" aria-labelledby="l-fundadores">
      <h2 id="l-fundadores">Fundadores do Pro <span className="tag selo">Fundador</span></h2>
      <p>As primeiras {vagas} pessoas pagam <strong>{money(FUNDADOR_PADRAO.precoMensal)} por mês</strong> no Pro (ou {money(FUNDADOR_PADRAO.precoAnual)} por ano) para sempre, enquanto mantiverem a assinatura, e ganham o selo de Fundador.</p>
      <ContadorFundadoresView c={c} />
      <p className="note">Deixe seu e-mail para reservar a vaga, na ordem de inscrição. Quando a venda abrir, cada vaga reservada tem {FUNDADOR_PRAZO_DIAS} dias para assinar; quem não assinar no prazo passa a vez para o próximo da lista de espera.</p>
      <Waitlist vagas={vagas} onEntrou={recarregar} />
    </section>
  )
}

export function LandingSections({ onEntrar }: { onEntrar?: () => void }) {
  const ate = useLancamento()
  return (
    <div className="landing">
      <section aria-labelledby="l-recursos">
        <h2 id="l-recursos">Com a conta, o MakerCusto cuida do negócio inteiro</h2>
        <p className="lead">A calculadora é só o começo. Com a conta, o mesmo custo de cada peça alimenta produtos, estoque, pedidos e o dinheiro do mês.</p>
        <div className="l-recursos">
          {RECURSOS.map((r) => (
            <div className="card" key={r.titulo}>
              <h3>{r.titulo}</h3>
              <p>{r.texto}</p>
              <span className="l-plano">{r.plano}</span>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="l-passos">
        <h2 id="l-passos">Como funciona</h2>
        <ol className="l-passos">
          {PASSOS.map((x) => <li key={x.titulo}><strong>{x.titulo}</strong><span>{x.texto}</span></li>)}
        </ol>
      </section>

      <section aria-labelledby="l-planos">
        <h2 id="l-planos">Planos</h2>
        {ate && <p className="l-aviso"><b>Lançamento:</b> até {ate}, toda conta usa todos os recursos do Pro, sem pagar nada. Depois, você escolhe o plano e não perde nada do que guardou.</p>}
        <CartoesPlanos curto />
        <p className="note"><a href="#/planos">Comparar os planos item por item</a></p>
      </section>

      <Fundadores />

      <UltimasDicas />

      <section aria-labelledby="l-duvidas">
        <h2 id="l-duvidas">Dúvidas comuns</h2>
        <div className="l-duvidas">
          {perguntas(ate).map((x) => (
            <details key={x.p}><summary>{x.p}</summary><p>{x.r}</p></details>
          ))}
        </div>
      </section>

      <section className="l-final" aria-labelledby="l-final">
        <h2 id="l-final">Descubra o preço certo da sua próxima peça</h2>
        <div className="lhero-acoes">
          <button type="button" className="primary" onClick={irParaCalculadora}>Calcular agora</button>
          {onEntrar && <button type="button" onClick={onEntrar}>Entrar com Google, grátis</button>}
        </div>
      </section>
    </div>
  )
}
