import { Aviso } from './Aviso'
import { Tabela } from './Tabela'
import { NOME_FORMA, PLANOS, PRECO_MENSAL, precoAnual, TABELA_PLANOS, avisoAssinatura, diasRestantes, emTeste, fimPago, nomePlano, renovaSozinho, type Assinatura, type Plano } from './domain/planos'
import { diaBR, money } from './format'
import { useCallback, useEffect, useState } from 'react'
import { cloud } from './supabase'
import { FUNDADOR_PADRAO, situacaoFundador, textoContador, type ContadorFundadores, type VagaFundador } from './domain/fundadores'

/** Tela Planos: o que cada plano libera e o plano da pessoa. A cobrança ainda não abriu (decisão do dono). */
type ListaApi = { entrarNaLista: () => Promise<void>; sairDaLista: () => Promise<void> }
export function Planos({ assinatura, logado, onEntrar, fundador = null, listaApi = null, onMudouLista }: {
  assinatura: Assinatura | null; logado: boolean; onEntrar?: () => void
  fundador?: VagaFundador | null; listaApi?: ListaApi | null; onMudouLista?: () => void
}) {
  const atual: Plano | null = assinatura?.efetivo ?? null
  const teste = assinatura && emTeste(assinatura)
  return (
    <>
      {!logado && <Aviso info="Sem conta, você usa a calculadora para um cálculo rápido. Entre com Google para testar o plano Comunidade por 7 dias e depois seguir no Grátis ou assinar." />}
      {assinatura && (
        <section className="card2">
          <h2>Seu plano: {nomePlano(assinatura.efetivo)}{teste ? ' (teste)' : ''}{fundador?.fundador && <span className="tag selo">Fundador</span>}</h2>
          {teste && <p>Você está testando o Comunidade: G-code, produtos com partes, estoque, painel completo e canais. Pedidos, clientes e consignação são do Pro, só na assinatura. Faltam {diasRestantes(assinatura.testeAte)} dias (até {diaBR(assinatura.testeAte!.slice(0, 10))}). Depois a conta segue no Grátis, sem perder nada: o que passar do limite fica guardado e você continua vendo.</p>}
          {!teste && assinatura.efetivo !== 'gratis' && <MinhaAssinatura a={assinatura} />}
          {!teste && assinatura.efetivo === 'gratis' && <p>Calculadora completa, até 10 produtos guardados e, por dia, 3 importações de G-code, 3 arquivos do Personalizador e 5 leituras de anúncio. Para estoque, painel completo e vários canais, o Comunidade. Para tudo sem limite, pedidos e clientes, o Pro.</p>}
        </section>
      )}
      <CartoesPlanos atual={atual} />
      <Fundadores v={fundador} logado={logado} api={listaApi} onMudou={onMudouLista} />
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

/** Cartões dos 3 planos: nome, preço, resumo e destaques. Mesmo componente na tela Planos e na página inicial. */
export function CartoesPlanos({ atual = null, curto = false }: { atual?: Plano | null; curto?: boolean }) {
  return (
    <div className="plans tresplanos">
      {PLANOS.map((p) => (
        <div key={p.id} className={`card plano-card${atual === p.id ? ' plan-pro' : ''}${p.id === 'pro' ? ' plano-destaque' : ''}`}>
          <h3>{p.nome}{atual === p.id && <span className="tag">seu plano</span>}{!atual && p.id === 'pro' && <span className="tag">mais completo</span>}</h3>
          {p.id === 'gratis'
            ? <p className="preco"><strong>R$ 0</strong> para sempre</p>
            : <p className="preco"><strong>{money(PRECO_MENSAL[p.id])}</strong> por mês</p>}
          {!curto && <p>{p.resumo}</p>}
          <ul className="plano-destaques">{p.destaques.map((d) => <li key={d}>{d}</li>)}</ul>
          {p.id !== 'gratis' && <p className="note">Ou {money(precoAnual(PRECO_MENSAL[p.id]))} por ano (12 meses pelo preço de 10). Cartão ou Pix.{p.id === 'comunidade' ? ' Teste grátis de 7 dias ao criar a conta.' : ''} Assinatura: em breve.</p>}
        </div>
      ))}
    </div>
  )
}

/** Contador público dos Fundadores (0/100). Sem nuvem ou sem a função no banco: nulo, e o contador some. */
export function useContadorFundadores(): [ContadorFundadores | null, () => void] {
  const [c, setC] = useState<ContadorFundadores | null>(null)
  const carregar = useCallback(() => { cloud?.fundadores.contador().then(setC).catch(() => {}) }, [])
  useEffect(() => { carregar() }, [carregar])
  return [c, carregar]
}

/** "37/100 vagas reservadas", barra e quantos faltam ou quantos estão na lista de espera. Mesmo bloco na página inicial e em Planos. */
export function ContadorFundadoresView({ c }: { c: ContadorFundadores | null }) {
  if (!c || c.vagas <= 0) return null
  const t = textoContador(c)
  const pct = Math.round((Math.min(c.interessados, c.vagas) / c.vagas) * 100)
  return (
    <div className="contador-fund" role="status">
      <div className="contador-fund-linha"><strong>{t.principal}</strong><span>{t.detalhe}</span></div>
      <div className="contador-fund-barra" role="progressbar" aria-label="Vagas de Fundador reservadas" aria-valuemin={0} aria-valuemax={c.vagas} aria-valuenow={Math.min(c.interessados, c.vagas)}><span style={{ width: `${pct}%` }} /></div>
    </div>
  )
}

/** Fundadores do Pro: preço travado, vagas, lista de espera e selo. Assinar abre com a cobrança. */
function Fundadores({ v, logado, api, onMudou }: { v: VagaFundador | null; logado: boolean; api: ListaApi | null; onMudou?: () => void }) {
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const [contador, recarregar] = useContadorFundadores()
  const mensal = v?.precoMensal ?? FUNDADOR_PADRAO.precoMensal, anual = v?.precoAnual ?? FUNDADOR_PADRAO.precoAnual
  const agir = async (f: () => Promise<void>) => {
    setOcupado(true); setErro('')
    try { await f(); onMudou?.(); recarregar() } catch (e) { setErro(e instanceof Error ? e.message : 'Não deu certo. Tente de novo.') } finally { setOcupado(false) }
  }
  return (
    <section className="card2 fundadores">
      <h2>Fundadores do Pro <span className="tag selo">Fundador</span></h2>
      <p>Os primeiros {v?.vagas ?? FUNDADOR_PADRAO.vagas} assinantes do Pro pagam <strong>{money(mensal)} por mês</strong> (ou {money(anual)} por ano) para sempre, enquanto mantiverem a assinatura, e ganham o selo de Fundador. Se cancelar, a vaga vai para o próximo da lista de espera.</p>
      <ContadorFundadoresView c={contador} />
      {v && <p className="fundadores-situacao" role="status">{situacaoFundador(v)}</p>}
      {v && !v.fundador && v.pode && <p className="note">Assinar como Fundador: em breve, quando a cobrança abrir.</p>}
      {v && api && !v.fundador && (v.naLista
        ? <button type="button" disabled={ocupado} onClick={() => void agir(api.sairDaLista)}>Sair da lista de espera</button>
        : <button type="button" className="primary" disabled={ocupado} onClick={() => void agir(api.entrarNaLista)}>Entrar na lista de espera</button>)}
      {!logado && <p className="note">Entre com Google para garantir seu lugar na lista de espera.</p>}
      {erro && <Aviso erro={erro} />}
    </section>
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
