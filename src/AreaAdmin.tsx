// Área administrativa (plano aprovado pelo dono em 07/12/2026, docs/PLANO_ADMIN.md).
// Resumo (painel de decisão), Usuários, Lista de espera, Ajuda (tickets), Configurações, Tarefas e Teste guiado. Só a conta do dono vê.
import { useCallback, useEffect, useState } from 'react'
import { Abas } from './Abas'
import { Aviso } from './Aviso'
import { DateParts } from './Campos'
import { ICONES } from './Icones'
import { Numeros } from './Numeros'
import { Tabela } from './Tabela'
import { TesteGuiado, tarefasMd, TEXTOS_TAREFAS, type Api as ApiQA } from './TesteGuiado'
import { TextoLongo } from './TextoLongo'
import { baixarArquivo } from './baixarArquivo'
import type { createCloud } from './cloud'
import { recarregarConfig, useConfigSistema } from './configSistema'
import {
  diasDesde, esperaCsv, EVENTOS_ATIVACAO, juntarEspera, normalizarWhats, ondeEntrou, pct, ROTULO_EVENTO, ROTULO_TELA, sumiu, taxas, usuariosCsv,
  type LinhaEspera, type PessoaEspera, type ResumoAdmin, type StatusTicket, type Ticket, type UsuarioAdmin,
} from './domain/admin'
import { versaoApp } from './domain/suporte'
import { diaBR, numero } from './format'
import { ROTULO_AREA, tabelaAcessos, type Acessos as DadosAcessos } from './domain/contadores'
import { salvando } from './salvamento'

type ApiAdmin = ReturnType<typeof createCloud>['admin']
type Aba = 'adm-resumo' | 'adm-usuarios' | 'adm-espera' | 'adm-ajuda' | 'adm-config' | 'adm-tarefas' | 'adm-qa'
const p100 = (v: number | null) => (v === null ? '-' : `${v}%`)

export function AreaAdmin({ api, qa }: { api: ApiAdmin | null; qa: ApiQA }) {
  // Volta do login do Mercado Livre (11/12): o endereço traz ?ml=..., então abre direto em Configurações.
  const [aba, setAba] = useState<Aba>(() => (resultadoML() ? 'adm-config' : 'adm-resumo'))
  const [abertos, setAbertos] = useState(0)
  return (
    <>
      <Abas rotulo="Área administrativa" ativa={aba} onChange={setAba} rolar abas={[
        { chave: 'adm-resumo', titulo: 'Resumo' }, { chave: 'adm-usuarios', titulo: 'Usuários' }, { chave: 'adm-espera', titulo: 'Lista de espera' },
        { chave: 'adm-ajuda', titulo: 'Ajuda', contagem: abertos, pendente: abertos > 0 }, { chave: 'adm-config', titulo: 'Configurações' },
        { chave: 'adm-tarefas', titulo: 'Tarefas' }, { chave: 'adm-qa', titulo: 'Teste guiado' },
      ]} />
      <div role="tabpanel" id={`painel-${aba}`} aria-labelledby={`tab-${aba}`}>
        {!api && (aba === 'adm-resumo' || aba === 'adm-usuarios' || aba === 'adm-espera' || aba === 'adm-ajuda' || aba === 'adm-config')
          ? <section className="card2"><p className="note">Entre na conta do administrador para ver estes dados.</p></section>
          : aba === 'adm-resumo' ? <Resumo api={api!} onAbertos={setAbertos} />
          : aba === 'adm-usuarios' ? <Usuarios api={api!} />
          : aba === 'adm-espera' ? <ListaEspera api={api!} />
          : aba === 'adm-ajuda' ? <Tickets api={api!} onAbertos={setAbertos} />
          : aba === 'adm-config' ? <Configuracoes api={api!} />
          : aba === 'adm-tarefas' ? <TesteGuiado key="tarefas" api={qa} md={tarefasMd} textos={TEXTOS_TAREFAS} />
          : <TesteGuiado key="qa" api={qa} />}
      </div>
    </>
  )
}

function useCarregar<T>(fn: () => Promise<T>) {
  const [dado, setDado] = useState<T | null>(null)
  const [erro, setErro] = useState('')
  const carregar = useCallback(() => { setErro(''); fn().then(setDado).catch((e: Error) => setErro(e.message)) }, [fn])
  useEffect(() => { carregar() }, [carregar])
  return { dado, erro, carregar }
}

/** Painel de decisão: poucos números, olhados toda semana. Cada um diz o que fazer se cair. */
function Resumo({ api, onAbertos }: { api: ApiAdmin; onAbertos: (n: number) => void }) {
  const fn = useCallback(() => api.resumo(8), [api])
  const { dado: r, erro } = useCarregar<ResumoAdmin>(fn)
  useEffect(() => { if (r) onAbertos(r.tickets_abertos) }, [r, onAbertos])
  if (erro) return <Aviso erro={erro} />
  if (!r) return <p className="note">Carregando...</p>
  const tx = taxas(r.semanas)
  const pagantes = Object.entries(r.planos).filter(([k]) => k !== 'gratis').reduce((t, [, n]) => t + n, 0)
  const atual = versaoApp().versao
  const antigos = r.versoes.filter((v) => v.versao !== atual).reduce((t, v) => t + v.pessoas, 0)
  return (
    <>
      <Numeros itens={[
        { valor: r.ativos_7d, rotulo: 'usaram nos últimos 7 dias' },
        { valor: p100(tx.ativacao), rotulo: `ativaram em 7 dias (${ROTULO_EVENTO[r.ativacao] ?? r.ativacao})`, ruim: tx.ativacao !== null && tx.ativacao < 40 },
        { valor: p100(tx.retencao2), rotulo: 'voltaram na 2ª semana', ruim: tx.retencao2 !== null && tx.retencao2 < 30 },
        { valor: r.tickets_abertos, rotulo: 'pedidos de ajuda abertos', ruim: r.tickets_abertos > 0 },
        { valor: `${pagantes} de ${r.total_usuarios}`, rotulo: 'contas pagas ou de teste' },
      ]} />
      <section className="card2 admresumo">
        <h2>Semana a semana</h2>
        <Tabela chave={(s) => s.ini} linhas={[...r.semanas].reverse()} colunas={[
          { titulo: 'Semana de', cel: (s) => diaBR(s.ini) },
          { titulo: 'Cadastros', cel: (s) => s.cadastros, cls: () => 'num' },
          { titulo: 'Usaram', cel: (s) => s.ativos, cls: () => 'num' },
          { titulo: 'Ativaram', cel: (s) => (s.cadastros ? `${s.ativaram} (${pct(s.ativaram, s.cadastros)}%)` : '-'), cls: () => 'num' },
          { titulo: 'Voltaram 2ª sem.', cel: (s) => (s.cadastros ? s.voltaram_s2 : '-'), cls: () => 'num' },
          { titulo: 'Voltaram 4ª sem.', cel: (s) => (s.cadastros ? s.voltaram_s4 : '-'), cls: () => 'num' },
          { titulo: 'Erros ao salvar', cel: (s) => s.erros, cls: (s) => (s.erros ? 'num loss' : 'num') },
        ]} />
        <ul className="admdicas">
          <li><strong>Ativação abaixo de 40%:</strong> os novos não chegam ao primeiro resultado. Melhore a primeira tela, o exemplo e a Ajuda.</li>
          <li><strong>Pouca gente voltando na 2ª semana:</strong> o app não virou hábito. Pense em lembrete, resumo da semana ou um motivo para voltar.</li>
          <li><strong>Erros ao salvar:</strong> olhe a aba Ajuda e peça o log a quem reclamou.</li>
        </ul>
      </section>
      <Acessos api={api} />
      <UsoAreas api={api} />
      <div className="admduas">
        <section className="card2">
          <h2>O que fizeram <span className="note">(7 dias)</span></h2>
          {r.acoes.length ? <Tabela chave={(a) => a.evento} linhas={r.acoes} colunas={[
            { titulo: 'Ação', cel: (a) => ROTULO_EVENTO[a.evento] ?? a.evento }, { titulo: 'Pessoas', cel: (a) => a.pessoas, cls: () => 'num' }, { titulo: 'Vezes', cel: (a) => a.vezes, cls: () => 'num' },
          ]} /> : <p className="note">Nada registrado ainda.</p>}
        </section>
        <section className="card2">
          <h2>Versões em uso <span className="note">(14 dias)</span></h2>
          {r.versoes.length ? <Tabela chave={(v) => v.versao} linhas={r.versoes} colunas={[
            { titulo: 'Versão', cel: (v) => <>{v.versao}{v.versao === atual && <span className="pill st-entregue">atual</span>}</> }, { titulo: 'Pessoas', cel: (v) => v.pessoas, cls: () => 'num' },
          ]} /> : <p className="note">Nada registrado ainda.</p>}
          {antigos > 0 && <p className="note">{antigos} pessoa{antigos === 1 ? '' : 's'} em versão antiga: o botão de atualizar aparece para elas no topo.</p>}
        </section>
      </div>
    </>
  )
}

function Usuarios({ api }: { api: ApiAdmin }) {
  const fn = useCallback(() => api.usuarios(), [api])
  const { dado, erro } = useCarregar<UsuarioAdmin[]>(fn)
  const [so, setSo] = useState<'todos' | 'sumiram' | 'nunca'>('todos')
  if (erro) return <Aviso erro={erro} />
  if (!dado) return <p className="note">Carregando...</p>
  const lista = dado.filter((u) => so === 'todos' || (so === 'sumiram' ? sumiu(u) : !u.ultimoUso))
  return (
    <section className="card2">
      <div className="rowacts">
        <div className="filtros" role="group" aria-label="Mostrar">
          {([['todos', `Todos (${dado.length})`], ['sumiram', `Sumiram há 14 dias (${dado.filter((u) => sumiu(u)).length})`], ['nunca', `Sem uso registrado (${dado.filter((u) => !u.ultimoUso).length})`]] as const).map(([k, t]) => (
            <button key={k} type="button" aria-pressed={so === k} onClick={() => setSo(k)}>{t}</button>
          ))}
        </div>
        <button type="button" onClick={() => void baixarArquivo(usuariosCsv(lista), 'usuarios-makercusto.csv', 'text/csv')}>{ICONES.arquivo}<span>Baixar planilha</span></button>
      </div>
      <Tabela chave={(u) => u.userId} linhas={lista} colunas={[
        { titulo: 'E-mail', cel: (u) => <TextoLongo texto={u.email} max={30} /> },
        { titulo: 'Cadastro', cel: (u) => diaBR(u.criadoEm.slice(0, 10)) },
        { titulo: 'Último uso', cel: (u) => { const d = diasDesde(u.ultimoUso); return d === null ? <span className="note">sem registro</span> : <span className={d >= 14 ? 'loss' : undefined}>{d === 0 ? 'hoje' : `há ${d} dia${d === 1 ? '' : 's'}`}</span> } },
        { titulo: 'Plano', cel: (u) => (u.origem === 'dono' ? 'dono' : u.plano) },
        { titulo: 'Áreas (30 dias)', cel: (u) => <TextoLongo texto={u.areas.map((a) => ROTULO_TELA[a] ?? a).join(', ') || '-'} max={32} /> },
        { titulo: 'Ações', cel: (u) => u.acoes30d, cls: () => 'num' },
      ]} />
    </section>
  )
}

/** Lista de espera: uma pessoa por e-mail, nas duas listas (página inicial e Fundadores). Copiar, baixar e tirar da lista quem pedir. */
function ListaEspera({ api }: { api: ApiAdmin }) {
  const fn = useCallback(() => api.listaEspera(), [api])
  const { dado, erro, carregar } = useCarregar<LinhaEspera[]>(fn)
  const [nota, setNota] = useState('')
  const [tirar, setTirar] = useState<string | null>(null)
  if (erro) return <Aviso erro={erro} />
  if (!dado) return <p className="note">Carregando...</p>
  const pessoas = juntarEspera(dado)
  const copiar = () => { void navigator.clipboard?.writeText(pessoas.map((p) => p.email).join(', ')).then(() => setNota('E-mails copiados.'), () => setNota('Não deu para copiar neste navegador.')) }
  const remover = async (p: PessoaEspera) => {
    setNota('')
    try { for (const l of [p.site, p.fundador]) if (l) await api.removerEspera(l.origem, l.chave); setTirar(null); setNota(`${p.email} saiu da lista.`); carregar() }
    catch (e) { setNota((e as Error).message) }
  }
  return (
    <>
    <Numeros itens={[
      { rotulo: 'Pessoas na lista', valor: String(pessoas.length) },
      { rotulo: 'Pela página inicial', valor: String(pessoas.filter((p) => p.site).length) },
      { rotulo: 'Fundadores do Pro', valor: String(pessoas.filter((p) => p.fundador).length) },
    ]} />
    <section className="card2">
      <div className="rowacts">
        <button type="button" onClick={copiar} disabled={!pessoas.length}>Copiar e-mails</button>
        <button type="button" onClick={() => void baixarArquivo(esperaCsv(pessoas), 'lista-de-espera-makercusto.csv', 'text/csv')} disabled={!pessoas.length}>{ICONES.arquivo}<span>Baixar planilha</span></button>
      </div>
      {nota && <p className="note" role="status">{nota}</p>}
      {pessoas.length ? (
        <Tabela chave={(p) => p.email || p.desde} linhas={pessoas} colunas={[
          { titulo: 'E-mail', cel: (p) => <TextoLongo texto={p.email || '(sem e-mail)'} max={30} /> },
          { titulo: 'Desde', cel: (p) => diaBR(p.desde.slice(0, 10)) },
          { titulo: 'Onde entrou', cel: (p) => ondeEntrou(p) },
          { titulo: 'Ações', cel: (p) => (tirar === p.email
            ? <span className="rowacts"><button type="button" className="danger" onClick={() => void remover(p)}>Confirmar</button><button type="button" onClick={() => setTirar(null)}>Voltar</button></span>
            : <button type="button" onClick={() => setTirar(p.email)}>Tirar da lista</button>) },
        ]} />
      ) : <p className="note">Ninguém na lista ainda. O formulário fica no fim da página inicial (sem conta) e em Planos (Fundadores do Pro).</p>}
      <p className="note">Quem pedir para sair (pelo WhatsApp ou pela ajuda do app) sai por aqui. Regras em <a href="/privacidade/" target="_blank" rel="noopener">makercusto.com.br/privacidade</a>.</p>
    </section>
    </>
  )
}

/** Acessos por tipo de conta (1 por navegador por dia) e cálculos da calculadora grátis. O público só vê o total, e só depois do mínimo. */
function Acessos({ api }: { api: ApiAdmin }) {
  const fn = useCallback(() => api.acessos(), [api])
  const { dado, erro } = useCarregar<DadosAcessos>(fn)
  if (erro) return <Aviso erro={erro} />
  if (!dado) return null
  const { linhas, semDono } = tabelaAcessos(dado)
  const n = (v: number) => numero(v, 0)
  return (
    <section className="card2">
      <h2>Acessos <span className="note">(1 por navegador por dia; a contagem começou em 11/12/2026)</span></h2>
      <Tabela chave={(l) => l.area} linhas={[...linhas, { area: 'total' as const, ...semDono }]} colunas={[
        { titulo: 'Quem', cel: (l) => (l.area === 'total' ? <strong>Total (sem você)</strong> : ROTULO_AREA[l.area]) },
        { titulo: 'Hoje', cel: (l) => n(l.hoje), cls: () => 'num' }, { titulo: '7 dias', cel: (l) => n(l.d7), cls: () => 'num' },
        { titulo: '30 dias', cel: (l) => n(l.d30), cls: () => 'num' }, { titulo: 'Desde o início', cel: (l) => n(l.total), cls: () => 'num' },
      ]} />
      <p className="note">Cálculos na calculadora grátis: <strong>{n(dado.calculos.hoje)}</strong> hoje, {n(dado.calculos.d7)} em 7 dias, {n(dado.calculos.d30)} em 30 dias, {n(dado.calculos.total)} no total.</p>
      <p className="note">Muita visita sem conta e pouco cadastro: a página inicial não convence (melhore a chamada e o exemplo). O olhinho de acessos e a frase dos cálculos só aparecem para o público a partir de 1.000 acessos e 100 cálculos.</p>
    </section>
  )
}

/** Uso por área: quantas pessoas abriram cada tela no período (7 ou 30 dias). */
function UsoAreas({ api }: { api: ApiAdmin }) {
  const [dias, setDias] = useState(7)
  const fn = useCallback(() => api.areas(dias), [api, dias])
  const { dado, erro } = useCarregar<{ tela: string; pessoas: number; ativos: number }[]>(fn)
  const ativos = dado?.[0]?.ativos ?? 0
  return (
    <section className="card2">
      <div className="rowacts">
        <h2>Uso por área <span className="note">(últimos {dias} dias{dado ? `, de ${ativos} pessoas` : ''})</span></h2>
        <div className="filtros" role="group" aria-label="Período">
          {[7, 30].map((d) => <button key={d} type="button" aria-pressed={dias === d} onClick={() => setDias(d)}>{d} dias</button>)}
        </div>
      </div>
      {erro ? <Aviso erro={erro} /> : !dado ? <p className="note">Carregando...</p> : dado.length ? <ul className="admbarras">{dado.map((a) => {
        const v = pct(a.pessoas, ativos) ?? 0
        return <li key={a.tela}><span>{ROTULO_TELA[a.tela] ?? a.tela}</span><span className="barra" aria-hidden="true"><i style={{ width: `${v}%` }} /></span><strong>{v}%</strong></li>
      })}</ul> : <p className="note">Ainda sem registro. Os números aparecem conforme as pessoas usam o app (a contagem começou em 07/12/2026).</p>}
      <p className="note">Área pouco usada: ou ninguém sabe que existe (mostre na Ajuda e nas dicas) ou não resolve um problema real (pense em tirar).</p>
    </section>
  )
}

const ROTULO_STATUS: Record<StatusTicket, string> = { aberto: 'Aberto', respondendo: 'Respondendo', resolvido: 'Resolvido' }
function Tickets({ api, onAbertos }: { api: ApiAdmin; onAbertos: (n: number) => void }) {
  const fn = useCallback(() => api.tickets(), [api])
  const { dado, erro, carregar } = useCarregar<Ticket[]>(fn)
  const [filtro, setFiltro] = useState<'abertos' | 'resolvidos'>('abertos')
  const [msg, setMsg] = useState('')
  useEffect(() => { if (dado) onAbertos(dado.filter((t) => t.status !== 'resolvido').length) }, [dado, onAbertos])
  if (erro) return <Aviso erro={erro} />
  if (!dado) return <p className="note">Carregando...</p>
  const lista = dado.filter((t) => (filtro === 'abertos' ? t.status !== 'resolvido' : t.status === 'resolvido'))
  const mudar = async (t: Ticket, x: { status?: StatusTicket; nota?: string }) => {
    setMsg('')
    try { await salvando('Atualizando o pedido de ajuda', () => api.ticket(t.id, x)); carregar() } catch (e) { setMsg((e as Error).message) }
  }
  return (
    <section className="card2">
      <div className="filtros" role="group" aria-label="Mostrar">
        <button type="button" aria-pressed={filtro === 'abertos'} onClick={() => setFiltro('abertos')}>Abertos ({dado.filter((t) => t.status !== 'resolvido').length})</button>
        <button type="button" aria-pressed={filtro === 'resolvidos'} onClick={() => setFiltro('resolvidos')}>Resolvidos</button>
      </div>
      <Aviso erro={msg} />
      {lista.length ? <ul className="admtickets">{lista.map((t) => (
        <li key={t.id}>
          <div className="extl-topo"><span className="note">{new Date(t.criadoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })} · {t.email || 'sem e-mail'}</span><span className={`pill st-${t.status === 'resolvido' ? 'entregue' : t.status === 'respondendo' ? 'producao' : 'atrasado'}`}>{ROTULO_STATUS[t.status]}</span></div>
          <p className="admtexto">{t.texto}</p>
          <p className="note">Tela: {t.tela || '-'} · Versão: {t.versao || '-'} · {t.aparelho}</p>
          <NotaTicket inicial={t.nota} onSalvar={(nota) => mudar(t, { nota })} />
          <div className="extl-acoes">
            {t.email && <a className="botao" href={`mailto:${t.email}?subject=${encodeURIComponent('MakerCusto: sobre o seu pedido de ajuda')}&body=${encodeURIComponent(`Olá!\n\nSobre o que você escreveu: "${t.texto.slice(0, 200)}"\n\n`)}`}>{ICONES.mensagem}<span>Responder por e-mail</span></a>}
            {t.status === 'aberto' && <button type="button" onClick={() => void mudar(t, { status: 'respondendo' })}>Respondendo</button>}
            {t.status !== 'resolvido' ? <button type="button" className="primary" onClick={() => void mudar(t, { status: 'resolvido' })}>{ICONES.check}<span>Resolvido</span></button>
              : <button type="button" onClick={() => void mudar(t, { status: 'aberto' })}>Reabrir</button>}
          </div>
        </li>
      ))}</ul> : <p className="note">{filtro === 'abertos' ? 'Nenhum pedido de ajuda aberto.' : 'Nenhum resolvido ainda.'} Quem toca na versão do app pode mandar um pedido por aqui ou pelo WhatsApp.</p>}
    </section>
  )
}

function NotaTicket({ inicial, onSalvar }: { inicial: string; onSalvar: (n: string) => Promise<void> }) {
  const [v, setV] = useState(inicial)
  return (
    <div className="admnota">
      <label className="lab" htmlFor={`nota-${inicial.length}-${v.length}`}>Sua anotação</label>
      <div className="rowacts">
        <input value={v} maxLength={1000} onChange={(e) => setV(e.target.value)} placeholder="Ex.: respondi no WhatsApp, era o cache" aria-label="Sua anotação" />
        {v !== inicial && <button type="button" onClick={() => void onSalvar(v)}>Salvar anotação</button>}
      </div>
    </div>
  )
}

function Configuracoes({ api }: { api: ApiAdmin }) {
  const cfg = useConfigSistema()
  const [zap, setZap] = useState(cfg.whatsappSuporte)
  const [aviso, setAviso] = useState(cfg.aviso.texto)
  const [ate, setAte] = useState(cfg.aviso.ate ?? '')
  const [ativ, setAtiv] = useState(cfg.ativacao)
  const [lanc, setLanc] = useState(cfg.lancamentoAte ?? '')
  const [msg, setMsg] = useState({ erro: '', info: '' })
  useEffect(() => { setZap(cfg.whatsappSuporte); setAviso(cfg.aviso.texto); setAte(cfg.aviso.ate ?? ''); setAtiv(cfg.ativacao); setLanc(cfg.lancamentoAte ?? '') }, [cfg])
  const salvar = async () => {
    setMsg({ erro: '', info: '' })
    const z = normalizarWhats(zap)
    if (z && !/^\d{12,13}$/.test(z)) { setMsg({ erro: 'WhatsApp com DDD, só números. Ex.: 43 99865-0196.', info: '' }); return }
    try {
      await salvando('Salvando as configurações', async () => {
        await api.salvarConfig('whatsapp_suporte', z)
        await api.salvarConfig('aviso', { texto: aviso.trim().slice(0, 300), ate: ate || null })
        await api.salvarConfig('ativacao', ativ)
        await api.salvarConfig('periodo_lancamento', { ate: lanc || null })
        await recarregarConfig()
      })
      setMsg({ erro: '', info: 'Configurações salvas. Já valem para todo mundo.' })
    } catch (e) { setMsg({ erro: (e as Error).message, info: '' }) }
  }
  return (
    <section className="card2 admconfig">
      <ConexaoML api={api} />
      <h2>Suporte</h2>
      <label className="lab" htmlFor="cfg-zap">WhatsApp que recebe os pedidos de ajuda</label>
      <input id="cfg-zap" inputMode="tel" value={zap} onChange={(e) => setZap(e.target.value)} placeholder="Ex.: 43 99865-0196" />
      <h2>Aviso para todos</h2>
      <label className="lab" htmlFor="cfg-aviso">Texto da faixa no topo do app (vazio = sem aviso)</label>
      <textarea id="cfg-aviso" rows={2} maxLength={300} value={aviso} onChange={(e) => setAviso(e.target.value)} placeholder="Ex.: Manutenção hoje às 22h. O app pode ficar fora do ar por 10 minutos." />
      <DateParts legend="Mostrar até o dia (vazio = até apagar)" opcional value={ate} onChange={setAte} />
      <h2>Período de lançamento</h2>
      <p className="note">Até este dia, toda conta usa o MakerCusto como Pro, sem limites. Depois, cada conta volta ao plano dela (quem não assina fica no Grátis, sem perder nada do que guardou). Vazio = sem lançamento.</p>
      <DateParts legend="Tudo liberado até o dia" opcional value={lanc} onChange={setLanc} />
      <h2>Painel de decisão</h2>
      <label className="lab" htmlFor="cfg-ativ">O que conta como "ativou" (o primeiro resultado da pessoa)</label>
      <select id="cfg-ativ" value={ativ} onChange={(e) => setAtiv(e.target.value)}>
        {EVENTOS_ATIVACAO.map((e) => <option key={e} value={e}>{ROTULO_EVENTO[e]}</option>)}
      </select>
      <Aviso erro={msg.erro} info={msg.info} />
      <div className="rowacts"><button type="button" className="primary" onClick={() => void salvar()}>{ICONES.check}<span>Salvar configurações</span></button></div>
    </section>
  )
}

const MOTIVO_ML: Record<string, string> = {
  expirou: 'O pedido de conexão venceu (vale 10 minutos). Toque em Conectar de novo.',
  recusado: 'O Mercado Livre recusou a autorização. Confira o endereço de retorno no DevCenter e tente de novo.',
  'nao-gravou': 'A autorização veio, mas não deu para guardar. Tente de novo; se repetir, avise o suporte.',
  'sem-autorizacao': 'O Mercado Livre não devolveu a autorização. Tente de novo.',
}
/** Resultado que o ml-retorno deixa no endereço (?ml=conectado&conta=... ou ?ml=erro&motivo=...). */
function resultadoML(): { ok: boolean; texto: string } | null {
  const q = new URLSearchParams(location.search)
  const ml = q.get('ml')
  if (ml === 'conectado') return { ok: true, texto: `Mercado Livre conectado${q.get('conta') ? ` com a conta ${q.get('conta')}` : ''}.` }
  if (ml === 'erro') return { ok: false, texto: MOTIVO_ML[q.get('motivo') ?? ''] ?? 'Não deu para conectar. Tente de novo.' }
  return null
}

/** Mercado Livre pela API oficial: os Achados leem título, preço e foto sem esbarrar na verificação de robôs do site. */
function ConexaoML({ api }: { api: ApiAdmin }) {
  const st = useCarregar(api.mlStatus)
  const [volta] = useState(resultadoML)
  const [erro, setErro] = useState(volta && !volta.ok ? volta.texto : '')
  useEffect(() => { if (volta) history.replaceState(null, '', location.pathname + location.hash) }, [volta])
  const conectar = async () => { setErro(''); try { window.location.href = await api.mlConectar() } catch (e) { setErro((e as Error).message) } }
  return (
    <>
      <h2>Mercado Livre</h2>
      {st.erro ? <Aviso erro={st.erro} /> : !st.dado ? <p className="note">Carregando...</p> : st.dado.conectado
        ? <p className="note">Conectado{st.dado.conta ? ` com a conta ${st.dado.conta}` : ''}{st.dado.atualizadoEm ? ` (token renovado em ${diaBR(st.dado.atualizadoEm.slice(0, 10))})` : ''}. Os Achados buscam título, preço e foto pela API oficial.</p>
        : <p className="note">Desligado. O Mercado Livre bloqueia a leitura da página dos anúncios; conectando a sua conta, os Achados passam a usar a API oficial (gratuita).</p>}
      <p className="rowacts"><button type="button" onClick={() => void conectar()}>{st.dado?.conectado ? 'Conectar de novo' : 'Conectar Mercado Livre'}</button></p>
      <Aviso erro={erro} info={volta?.ok ? volta.texto : undefined} />
    </>
  )
}
