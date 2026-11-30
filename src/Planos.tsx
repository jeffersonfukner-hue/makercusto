import { Aviso } from './Aviso'
import { Tabela } from './Tabela'
import { NOME_FORMA, PLANOS, PRECO_MENSAL, precoAnual, TABELA_PLANOS, avisoAssinatura, diasRestantes, emTeste, fimPago, nomePlano, renovaSozinho, type Assinatura, type Plano } from './domain/planos'
import { diaBR, money } from './format'

/** Tela Planos: o que cada plano libera e o plano da pessoa. A cobrança ainda não abriu (decisão do dono). */
export function Planos({ assinatura, logado, onEntrar }: { assinatura: Assinatura | null; logado: boolean; onEntrar?: () => void }) {
  const atual: Plano | null = assinatura?.efetivo ?? null
  const teste = assinatura && emTeste(assinatura)
  return (
    <>
      {!logado && <Aviso info="Sem conta, você usa a calculadora para um cálculo rápido. Entre com Google para testar o plano Comunidade por 7 dias e depois seguir no Grátis ou assinar." />}
      {assinatura && (
        <section className="card2">
          <h2>Seu plano: {nomePlano(assinatura.efetivo)}{teste ? ' (teste)' : ''}</h2>
          {teste && <p>Você está testando o Comunidade: G-code, produtos com partes, estoque, painel completo e canais. Pedidos, clientes e consignação são do Pro, só na assinatura. Faltam {diasRestantes(assinatura.testeAte)} dias (até {diaBR(assinatura.testeAte!.slice(0, 10))}). Depois a conta segue no Grátis, sem perder nada: o que passar do limite fica guardado e você continua vendo.</p>}
          {!teste && assinatura.efetivo !== 'gratis' && <MinhaAssinatura a={assinatura} />}
          {!teste && assinatura.efetivo === 'gratis' && <p>Calculadora completa e até 10 produtos guardados. Para importar G-code, ter estoque, painel completo e vender em vários canais, o Comunidade. Para pedidos e clientes, o Pro.</p>}
        </section>
      )}
      <div className="plans tresplanos">
        {PLANOS.map((p) => (
          <div key={p.id} className={`card${atual === p.id ? ' plan-pro' : ''}`}>
            <h3>{p.nome}{atual === p.id && <span className="tag">seu plano</span>}</h3>
            <p>{p.resumo}</p>
            {p.id === 'gratis'
              ? <p className="note">Grátis para sempre.</p>
              : <><p className="preco"><strong>{money(PRECO_MENSAL[p.id])}</strong> por mês</p>
                  <p className="note">Ou {money(precoAnual(PRECO_MENSAL[p.id]))} por ano (12 meses pelo preço de 10). Cartão ou Pix.{p.id === 'comunidade' ? ' Teste grátis de 7 dias ao criar a conta.' : ''} Assinatura: em breve.</p></>}
          </div>
        ))}
      </div>
      <section className="card2">
        <h2>O que cada plano libera</h2>
        <Tabela chave={(x) => x.recurso} linhas={TABELA_PLANOS} colunas={[
          { titulo: 'Recurso', cel: (x) => x.recurso }, { titulo: 'Grátis', cel: (x) => x.gratis }, { titulo: 'Comunidade', cel: (x) => x.comunidade }, { titulo: 'Pro', cel: (x) => x.pro }]} />
        <p className="note">Em todos os planos, seus clientes, pedidos, preços e margens são só seus. No Comunidade, a ficha técnica dos produtos (gramas, tempo, partes e foto, sem preços) entra na biblioteca da comunidade quando ela abrir.</p>
      </section>
      {!logado && onEntrar && <p><button type="button" className="primary" onClick={onEntrar}>Entrar com Google e começar o teste</button></p>}
    </>
  )
}

const SITUACAO = { ativa: 'Em dia', atrasada: 'Pagamento pendente', cancelada: 'Cancelada' } as const
const ACAO = { planos: 'Ver planos', pagar: 'Pagar agora', cartao: 'Trocar o cartão' } as const

/** Minha assinatura: situação, forma de pagamento e próxima cobrança. Botões de pagar, trocar cartão e cancelar abrem com a cobrança. */
function MinhaAssinatura({ a }: { a: Assinatura }) {
  if (!a.validoAte) return <p>Sem prazo de validade.</p>
  const sit = a.situacao ?? 'ativa', vence = diaBR(a.validoAte.slice(0, 10))
  const linhas: [string, string][] = [['Situação', SITUACAO[sit]]]
  if (a.forma) linhas.push(['Forma de pagamento', `${NOME_FORMA[a.forma]}${renovaSozinho(a.forma) ? ' (renova sozinho todo mês)' : ' (a cobrança chega por e-mail antes de vencer)'}`])
  if (sit === 'cancelada') linhas.push(['Plano liberado até', vence])
  else linhas.push([sit === 'atrasada' ? 'Venceu em' : 'Próxima cobrança', vence])
  if (sit === 'atrasada') linhas.push(['Plano liberado até', diaBR(new Date(fimPago(a)!).toISOString().slice(0, 10))])
  return (
    <>
      <dl className="minhaassinatura">{linhas.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <p className="note">Pagar, trocar o cartão e cancelar: em breve, quando a cobrança abrir. Se cancelar, o plano segue até o fim do período pago. Se atrasar, o plano continua por mais 5 dias; depois a conta vai para o Grátis sem perder nada, e volta na hora quando o pagamento cair.</p>
    </>
  )
}

/** Faixa do topo: teste, vencimento, atraso e cancelamento (regra em avisoAssinatura). */
export function AvisoPlano({ assinatura }: { assinatura: Assinatura | null }) {
  const av = avisoAssinatura(assinatura)
  if (!av) return null
  return <div className={`avisoconta avisoplano${av.nivel === 'alerta' ? ' alerta' : ''}`} role={av.nivel === 'alerta' ? 'alert' : 'note'}><span>{av.texto} <a href="#/planos">{ACAO[av.acao]}</a></span></div>
}
