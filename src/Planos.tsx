import { Aviso } from './Aviso'
import { Tabela } from './Tabela'
import { PLANOS, TABELA_PLANOS, diasRestantes, emTeste, nomePlano, type Assinatura, type Plano } from './domain/planos'
import { diaBR } from './format'

/** Tela Planos: o que cada plano libera e o plano da pessoa. A cobrança ainda não abriu (decisão do dono). */
export function Planos({ assinatura, logado, onEntrar }: { assinatura: Assinatura | null; logado: boolean; onEntrar?: () => void }) {
  const atual: Plano | null = assinatura?.efetivo ?? null
  const teste = assinatura && emTeste(assinatura)
  return (
    <>
      {!logado && <Aviso info="Sem conta, você usa a calculadora para um cálculo rápido. Entre com Google para ganhar 14 dias do plano Pro e depois seguir no Grátis ou assinar." />}
      {assinatura && (
        <section className="card2">
          <h2>Seu plano: {nomePlano(assinatura.efetivo)}{teste ? ' (teste)' : ''}</h2>
          {teste && <p>Você está testando o Pro com tudo liberado. Faltam {diasRestantes(assinatura.testeAte)} dias (até {diaBR(assinatura.testeAte!.slice(0, 10))}). Depois a conta segue no Grátis, sem perder nada: o que passar do limite fica guardado e você continua vendo.</p>}
          {!teste && assinatura.efetivo !== 'gratis' && <p>{assinatura.validoAte ? `Válido até ${diaBR(assinatura.validoAte.slice(0, 10))}.` : 'Sem prazo de validade.'}</p>}
          {!teste && assinatura.efetivo === 'gratis' && <p>Calculadora completa e até 10 produtos guardados. Para importar G-code, ter estoque, painel completo e vender em vários canais, o Comunidade. Para pedidos e clientes, o Pro.</p>}
        </section>
      )}
      <div className="plans tresplanos">
        {PLANOS.map((p) => (
          <div key={p.id} className={`card${atual === p.id ? ' plan-pro' : ''}`}>
            <h3>{p.nome}{atual === p.id && <span className="tag">seu plano</span>}</h3>
            <p>{p.resumo}</p>
            {p.id === 'gratis' ? <p className="note">Grátis para sempre.</p> : <p className="note">Assinatura: em breve. A cobrança ainda não abriu.</p>}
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

/** Faixa do teste do Pro, abaixo do cabeçalho. */
export function AvisoPlano({ assinatura }: { assinatura: Assinatura | null }) {
  if (!assinatura || !emTeste(assinatura)) return null
  const d = diasRestantes(assinatura.testeAte)
  return <div className="avisoconta avisoplano" role="note"><span>Teste do plano Pro: {d === 1 ? 'falta 1 dia' : `faltam ${d} dias`}. <a href="#/planos">Ver planos</a></span></div>
}
