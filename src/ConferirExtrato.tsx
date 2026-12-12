// Financeiro > Conferir extrato (Pro, só na nuvem). Autorizado pelo dono em 05/12/2026; regras em docs/CONCILIACAO.md.
// 1) Importa o OFX do banco (lido no aparelho); 2) o app reconhece a conta e confere cada linha com o que foi lançado;
// 3) a pessoa resolve o que sobrou: conferir com um lançamento, justificar ou revisar o alerta.
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Abas } from './Abas'
import { Aviso } from './Aviso'
import { Info, QuickForm } from './Campos'
import { ICONES, Acao } from './Icones'
import { BotaoConfirmar, Modal } from './Janela'
import { Numeros } from './Numeros'
import { Tabela } from './Tabela'
import { AJUDA } from './ajuda'
import type { createCloud } from './cloud'
import { ALERT_INFO, type AlertFlag } from './domain/conciliacao/alerts'
import { analisarExtrato, candidatos, chaveMov, linhasDoExtrato, periodoDoExtrato, resumoDescricao, resumoExtrato, temAlerta,
  type Importacao, type LinhaExtrato, type MovimentoSistema, type Vinculo } from './domain/conciliacao/analise'
import { identifyAccount } from './domain/conciliacao/identifyAccount'
import { dayDiff } from './domain/conciliacao/matching'
import { decodeOfxBytes, parseOfx } from './domain/conciliacao/ofxParser'
import { nomeContaFin, type ContaFin } from './domain/contasFin'
import { ENTRADAS, type Lancamento, type LancamentoDraft } from './domain/financeiro'
import { classificarLinha } from './domain/conciliacao/classificar'
import { FORMAS, type FormaMov } from './domain/conciliacao/lerDescricao'
import { clienteVazio, type Cliente, type ClienteDraft } from './domain/clientes'
import { supplierVazio, type Supplier, type SupplierDraft } from './domain/supplier'
import { formatarDocumento, soDigitos } from './domain/documento'
import { foldText } from './domain/texto'
import { diaBR, money } from './format'
import { salvando } from './salvamento'
import { baixarArquivo } from './baixarArquivo'
import { linkAjuda } from './Ajuda'
import { TextoLongo } from './TextoLongo'

export type ApiExtrato = ReturnType<typeof createCloud>['extrato']
type Aba = 'ext-pendentes' | 'ext-alertas' | 'ext-conferidas' | 'ext-justificadas' | 'ext-importacoes'
const sinal = (c: number) => (c < 0 ? `- ${money(-c)}` : money(c))
/** Categoria que a pessoa usou para a mesma descrição do banco: o app lembra no aparelho (07/12/2026). */
const MEMO = 'makercusto:extrato-categorias'
const chaveDesc = (d: string) => foldText(d).replace(/\d+/g, '').replace(/\s+/g, ' ').trim().slice(0, 40)
const lembrada = (d: string): string => { try { return (JSON.parse(localStorage.getItem(MEMO) ?? '{}') as Record<string, string>)[chaveDesc(d)] ?? '' } catch { return '' } }
const lembrar = (d: string, cat: string) => { try { const m = JSON.parse(localStorage.getItem(MEMO) ?? '{}') as Record<string, string>; m[chaveDesc(d)] = cat; localStorage.setItem(MEMO, JSON.stringify(m)) } catch { /* sem armazenamento */ } }
/** Categoria de quem aprova tudo sem escolher: fica fácil achar e corrigir depois em Movimentos. */
export const A_CLASSIFICAR = 'A classificar'
const SAIDAS_COMUNS = ['Tarifa do banco', 'Frete', 'Embalagem', 'Assinatura', 'Ferramenta', 'Manutenção', 'Energia', 'Internet']
const somaDias = (iso: string, n: number) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }

export function ConferirExtrato({ api, contas, hoje, categorias = [], onAddLanc, lancs = [], clientes = [], fornecedores = [], onAddCliente, onAddFornecedor }: {
  api: ApiExtrato | null; contas: ContaFin[]; hoje: string; categorias?: string[]; onAddLanc?: (d: LancamentoDraft) => Promise<void>
  lancs?: Lancamento[]; clientes?: Cliente[]; fornecedores?: Supplier[]; onAddCliente?: (d: ClienteDraft) => Promise<void>; onAddFornecedor?: (d: SupplierDraft) => Promise<void>
}) {
  const classificar = (l: LinhaExtrato) => classificarLinha(l.descricao, l.valorCents > 0, lancs, clientes, fornecedores)
  const bancarias = contas.filter((c) => c.tipo === 'conta')
  const [contaId, setContaId] = useState(() => bancarias.find((c) => c.ativa)?.id ?? bancarias[0]?.id ?? '')
  const [aba, setAba] = useState<Aba>('ext-pendentes')
  const [linhas, setLinhas] = useState<LinhaExtrato[]>([])
  const [imps, setImps] = useState<Importacao[]>([])
  const [vinc, setVinc] = useState<Vinculo[]>([])
  const [movs, setMovs] = useState<MovimentoSistema[]>([])
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')
  const [info, setInfo] = useState('')
  const [escolher, setEscolher] = useState<LinhaExtrato | null>(null)
  const [justificar, setJustificar] = useState<LinhaExtrato | null>(null)
  const [lancarLinha, setLancarLinha] = useState<LinhaExtrato | null>(null)
  const [aprovar, setAprovar] = useState(false)
  const [revisar, setRevisar] = useState<{ l: LinhaExtrato; status: 'reconhecido' | 'contestado' } | null>(null)
  const conta = bancarias.find((c) => c.id === contaId) ?? null

  const carregar = useCallback(async (id = contaId) => {
    if (!api || !id) return
    setCarregando(true); setErro('')
    try {
      const [l, i] = await Promise.all([api.linhas(id), api.importacoes(id)])
      const datas = l.map((x) => x.data).sort()
      const [v, m] = await Promise.all([api.vinculos(l.map((x) => x.id)), datas.length ? api.movimentos(id, somaDias(datas[0], -95), somaDias(datas.at(-1)!, 95)) : Promise.resolve([])])
      setLinhas(l); setImps(i); setVinc(v); setMovs(m)
    } catch (e) { setErro((e as Error).message) } finally { setCarregando(false) }
  }, [api, contaId])
  useEffect(() => { setLinhas([]); setImps([]); setVinc([]); setMovs([]); void carregar() }, [carregar])

  /** Confere sozinho o que der (confiança alta), sugere o resto e marca os alertas. */
  const analisar = async (id: string) => {
    if (!api) return null
    const l = await api.linhas(id)
    const datas = l.map((x) => x.data).sort()
    if (!datas.length) return null
    const [v, m] = await Promise.all([api.vinculos(l.map((x) => x.id)), api.movimentos(id, somaDias(datas[0], -95), somaDias(datas.at(-1)!, 95))])
    return api.aplicarAnalise(analisarExtrato(l, m, v))
  }
  const acao = async (titulo: string, fn: () => Promise<void>, ok = '') => {
    setErro(''); setInfo('')
    try { await salvando(titulo, async () => { await fn() }); if (ok) setInfo(ok); await carregar() } catch (e) { setErro((e as Error).message) }
  }

  // Arquivo de outra conta (07/12/2026: o dono importou o extrato pessoal na conta PJ): pergunta antes de gravar.
  const [confirmar, setConfirmar] = useState<{ f: File; conta: string; doArquivo: string } | null>(null)
  const importar = async (f: File, forcar = false) => {
    if (!api) return
    setErro(''); setInfo('')
    try {
      const texto = decodeOfxBytes(new Uint8Array(await f.arrayBuffer()))
      if (!/<OFX>|OFXHEADER/i.test(texto)) throw new Error(`${f.name} não é um extrato OFX. No app do banco, exporte o extrato no formato OFX (às vezes chamado de Money ou Quicken).`)
      const sts = parseOfx(texto)
      const st = sts.find((s) => s.kind === 'bank') ?? sts[0]
      if (!st || !st.transactions.length) throw new Error('O arquivo não tem movimentos.')
      if (st.kind === 'card') throw new Error('Este é um extrato de cartão. Por enquanto a conferência é só de conta no banco.')
      const achou = identifyAccount(st, bancarias.map((c) => ({ id: c.id, bank_code: c.bancoCodigo, agency: c.agencia, account_number: c.numero, is_active: c.ativa })))
      let destino = contaId
      let aviso = ''
      if (achou.status === 'found') destino = achou.accountId
      else if (!contaId) throw new Error('Cadastre a conta em Bancos e cartões antes de importar.')
      else if (!forcar) { setConfirmar({ f, conta: nomeContaFin(bancarias.find((c) => c.id === contaId)!), doArquivo: [st.bankId, st.branchId, st.accountId].filter(Boolean).join(' · ') }); return }
      else aviso = achou.status === 'ambiguous' ? ' Mais de uma conta parece com este extrato: confira se a conta escolhida está certa.'
        : ` O app não reconheceu a conta do arquivo${st.accountId ? ` (${st.accountId})` : ''}; entrou na conta escolhida. Para reconhecer sozinho, preencha banco, agência e conta em Bancos e cartões.`
      const nome = nomeContaFin(bancarias.find((c) => c.id === destino)!)
      const { inicio, fim } = periodoDoExtrato(st)
      let msg = ''
      await salvando(`Importando o extrato de ${nome}`, async (passo) => {
        passo(`Lendo ${st.transactions.length} linhas de ${f.name}`)
        const r = await api.importar({ contaId: destino, arquivo: f.name, inicio, fim, saldoCents: st.ledgerBalanceCents, saldoEm: st.ledgerBalanceDate ?? '', linhas: linhasDoExtrato(st) })
        passo('Conferindo com os lançamentos')
        const a = r.novas ? await analisar(destino) : null
        msg = `${nome}: ${r.novas} linha${r.novas === 1 ? '' : 's'} nova${r.novas === 1 ? '' : 's'}${r.novas < st.transactions.length ? ` (${st.transactions.length - r.novas} já estavam no app)` : ''}.`
          + (a ? ` ${a.vinculadas} conferida${a.vinculadas === 1 ? '' : 's'} sozinha${a.vinculadas === 1 ? '' : 's'}, ${a.sugeridas} com sugestão, ${a.alertas} com alerta.` : '')
      })
      setInfo(msg + aviso)
      if (destino !== contaId) setContaId(destino); else await carregar(destino)
      setAba('ext-pendentes')
    } catch (e) { setErro((e as Error).message || 'Não deu para ler este arquivo.') }
  }

  /**
   * Aprovar tudo (07/12/2026, pedido do dono): quem só quer importar e corrigir depois.
   * Linha com sugestão: confere com ela. Sem sugestão: vira movimento com a categoria lembrada ou "A classificar", e confere.
   * Alertas continuam abertos na aba Alertas.
   */
  const aprovarTudo = async () => {
    if (!api || !onAddLanc) return
    const pend = linhas.filter((l) => l.status === 'pendente')
    const comSug = pend.filter((l) => l.sugestoes.length)
    const sem = pend.filter((l) => !l.sugestoes.length)
    let msg = ''
    await acao('Aprovando o extrato', async () => {
      for (const l of comSug) { try { await api.vincular(l.id, l.sugestoes) } catch { sem.push(l) } }
      for (const l of sem) {
        const saida = l.valorCents < 0
        const k = classificar(l)
        await onAddLanc({ tipo: saida ? 'despesa' : 'receita', data: l.data, valorCents: Math.abs(l.valorCents), categoria: k.categoria || lembrada(l.descricao) || A_CLASSIFICAR, descricao: l.descricao.slice(0, 80),
          contaId: '', referente: '', socioId: '', devolver: false, vence: '', aPagar: false, compraId: '', contaFinId: contaId, pagoComId: '',
          forma: k.forma, contraparte: k.contraparte, documento: k.documento, clienteId: k.clienteId, fornecedorId: k.fornecedorId })
      }
      if (sem.length) {
        const datas = sem.map((l) => l.data).sort()
        const [m, vs] = await Promise.all([api.movimentos(contaId, datas[0], datas.at(-1)!), api.vinculos(linhas.map((x) => x.id))])
        const usados = new Set(vs.map(chaveMov))
        for (const l of sem) {
          const mov = m.find((x) => x.origem === 'lancamento' && x.data === l.data && x.valorCents === l.valorCents && !usados.has(chaveMov(x)))
          if (!mov) continue
          usados.add(chaveMov(mov))
          try { await api.vincular(l.id, [{ origem: 'lancamento', origem_id: mov.origemId }]) } catch { /* fica em A conferir */ }
        }
      }
      const semCat = sem.filter((l) => !lembrada(l.descricao)).length
      msg = `${pend.length} linha${pend.length === 1 ? '' : 's'} aprovada${pend.length === 1 ? '' : 's'}.` + (semCat ? ` ${semCat} ficaram como "${A_CLASSIFICAR}": corrija em Movimentos quando quiser (filtro Saídas ou Entradas).` : '')
    })
    if (msg) setInfo(msg)
    setAprovar(false)
  }
  const porChave = useMemo(() => new Map(movs.map((m) => [chaveMov(m), m])), [movs])
  const doVinculo = (id: string) => vinc.filter((v) => v.linhaId === id).map((v) => resumoDescricao(porChave.get(chaveMov(v))?.rotulo ?? 'lançamento fora do período')).join(' + ')
  const sugestao = (l: LinhaExtrato) => l.sugestoes.map((r) => resumoDescricao(porChave.get(`${r.origem}:${r.origem_id}`)?.rotulo ?? '')).filter(Boolean).join(' + ')
  const r = resumoExtrato(linhas)
  const pend = linhas.filter((l) => l.status === 'pendente')
  const alertas = linhas.filter(temAlerta)
  const revisados = linhas.filter((l) => l.alertaStatus === 'reconhecido' || l.alertaStatus === 'contestado')
  const ultima = imps[0]

  if (!api) return <section className="card2"><h2>Conferir extrato</h2><p className="note">A conferência de extrato fica na nuvem: entre na sua conta para usar.</p></section>
  if (!bancarias.length) return <section className="card2"><h2>Conferir extrato</h2><p className="note">Cadastre primeiro a conta do banco em Bancos e cartões (com banco, agência e conta, o app reconhece o extrato sozinho).</p></section>

  const flags = (l: LinhaExtrato) => l.alertas.map((a) => ALERT_INFO[a as AlertFlag]?.label ?? a).join(', ')

  return (
    <div className="extratotela">
      <section className="card2">
        <h2>Conferir extrato <Info label="Conferir extrato" text={AJUDA.conferirExtrato} /></h2>
        <div className="rowacts">
          <select aria-label="Conta" value={contaId} onChange={(e) => { setInfo(''); setContaId(e.target.value) }}>
            {bancarias.map((c) => <option key={c.id} value={c.id}>{nomeContaFin(c)}{c.ativa ? '' : ' (parada)'}</option>)}
          </select>
          <label className="botao arquivo primary">{ICONES.arquivo}<span>Importar extrato (OFX)</span>
            {/* Sem "accept": no celular o .ofx aparecia apagado (iPhone e Android não conhecem o tipo). O conteúdo é conferido ao ler. */}
            <input type="file" className="sr" onChange={(e) => { const f = e.target.files?.[0]; if (f) void importar(f); e.target.value = '' }} /></label>
          {pend.length > 0 && <button type="button" onClick={() => void acao('Conferindo de novo', async () => { const a = await analisar(contaId); if (a) setInfo(`${a.vinculadas} conferida(s), ${a.sugeridas} com sugestão, ${a.alertas} com alerta.`) })}>{ICONES.check}<span>Conferir de novo</span></button>}
          <button type="button" className="linkish" onClick={async () => {
            try { const r = await fetch('/extrato-demo.ofx'); await baixarArquivo(await r.arrayBuffer(), 'extrato-demo.ofx', 'application/x-ofx') } catch { setErro('Não deu para baixar o exemplo agora.') }
          }}>Baixar extrato de exemplo (conta inventada, só para teste)</button>
        </div>
        {conta && !conta.numero && <p className="note">Dica: preencha banco, agência e conta de {nomeContaFin(conta)} em Bancos e cartões para o app reconhecer o arquivo sozinho.</p>}
        <p className="note">Dúvidas: <a href={linkAjuda('Como importo o extrato do banco?')}>como importar</a> · <a href={linkAjuda('Importei o extrato errado ou na conta errada. Como desfaço?')}>como desfazer uma importação</a> · <a href={linkAjuda('O que faz o botão "Aprovar tudo"?')}>Aprovar tudo</a></p>
        {ultima && <p className="note">Último extrato: {ultima.inicio ? `${diaBR(ultima.inicio)} a ${diaBR(ultima.fim)}` : ultima.arquivo}{ultima.saldoCents != null ? `. Saldo no banco em ${diaBR(ultima.saldoEm || ultima.fim)}: ${sinal(ultima.saldoCents)}` : ''}.</p>}
        <Aviso erro={erro} info={info} />
        {carregando && <p className="note" aria-live="polite">Carregando...</p>}
      </section>

      {linhas.length > 0 && <Numeros itens={[
        { valor: r.pendentes, rotulo: 'a conferir', ruim: r.pendentes > 0 },
        { valor: r.alertas, rotulo: 'com alerta', ruim: r.alertas > 0 },
        { valor: r.conferidas, rotulo: 'conferidas' },
        { valor: money(r.pendenteSaiCents), rotulo: 'saídas sem lançamento', ruim: r.pendenteSaiCents > 0 },
        { valor: money(r.pendenteEntraCents), rotulo: 'entradas sem lançamento' },
      ]} />}

      {linhas.length > 0 || imps.length > 0 ? (
        <>
          <Abas rotulo="Conferir extrato" ativa={aba} onChange={setAba} rolar abas={[
            { chave: 'ext-pendentes', titulo: 'A conferir', contagem: r.pendentes, pendente: r.pendentes > 0 },
            { chave: 'ext-alertas', titulo: 'Alertas', contagem: alertas.length, pendente: alertas.length > 0 },
            { chave: 'ext-conferidas', titulo: 'Conferidas', contagem: r.conferidas },
            { chave: 'ext-justificadas', titulo: 'Justificadas', contagem: r.justificadas },
            { chave: 'ext-importacoes', titulo: 'Importações', contagem: imps.length },
          ]} />
          <section className="card2" role="tabpanel" id={`painel-${aba}`} aria-labelledby={`tab-${aba}`}>
            {aba === 'ext-pendentes' && (pend.length ? (
              <>
                <p className="note">Linhas do banco sem lançamento no app. Clique em "Lançar" para trazer a linha para Movimentos (o app lembra a categoria na próxima vez), escolha um movimento que já existe, ou justifique se não precisa lançar (ex.: transferência entre contas suas).</p>
                <ListaLinhas linhas={pend} rotulo="Situação" extra={(l) => (l.sugestoes.length ? <span>Parece ser: <strong>{sugestao(l) || 'lançamento'}</strong></span> : temAlerta(l) ? <span className="loss">{flags(l)}</span> : 'sem lançamento')}
                  acoes={(l) => <>
                    {l.sugestoes.length > 0 && <button type="button" className="primary" onClick={() => void acao('Conferindo a linha do extrato', () => api.vincular(l.id, l.sugestoes), 'Linha conferida.')}>{ICONES.check}<span>Confirmar</span></button>}
                    {onAddLanc && !l.sugestoes.length && <button type="button" className="primary" onClick={() => setLancarLinha(l)}>{ICONES.mais}<span>Lançar</span></button>}
                    <Acao icone="abrir" label="Escolher o lançamento" onClick={() => setEscolher(l)} />
                    <Acao icone="editar" label="Não precisa lançar (justificar)" onClick={() => setJustificar(l)} />
                  </>} />
                {onAddLanc && <div className="aprovartudo"><button type="button" className="primary" onClick={() => setAprovar(true)}>{ICONES.check}<span>Aprovar tudo ({pend.length})</span></button></div>}
              </>
            ) : <p className="note">Tudo conferido nesta conta.</p>)}

            {aba === 'ext-alertas' && (
              <>
                {alertas.length ? (
                  <>
                    <p className="note">Saídas sem lançamento que parecem estranhas. Confira no banco: se é uma cobrança conhecida, marque "É nossa" (e lance a despesa); se não reconhece, marque "Contestar" e fale com o banco.</p>
                    <ListaLinhas linhas={alertas} rotulo="Alerta" extra={(l) => <span title={l.alertas.map((a) => ALERT_INFO[a as AlertFlag]?.hint ?? '').join(' ')}>{flags(l)}</span>}
                  acoes={(l) => <>
                        <button type="button" onClick={() => setRevisar({ l, status: 'reconhecido' })}>É nossa</button>
                        <button type="button" className="danger" onClick={() => setRevisar({ l, status: 'contestado' })}>Contestar</button>
                      </>} />
                  </>
                ) : <p className="note">Nenhum alerta aberto.</p>}
                {revisados.length > 0 && <>
                  <h3>Revisados</h3>
                  <ListaLinhas linhas={revisados} rotulo="Revisão" extra={(l) => `${l.alertaStatus === 'contestado' ? 'Contestada' : 'É nossa'}: ${l.alertaNota}`}
                  acoes={(l) => <Acao icone="desfazer" label="Reabrir o alerta" onClick={() => void acao('Reabrindo o alerta', () => api.alerta(l.id, 'aberto', ''))} />} />
                </>}
              </>
            )}

            {aba === 'ext-conferidas' && (r.conferidas ? (
              <ListaLinhas linhas={linhas.filter((l) => l.status === 'conferida')} rotulo="Conferida com" extra={(l) => <span>{doVinculo(l.id)} <small className="note">({l.vinculoTipo === 'auto' ? 'pelo app' : 'por você'})</small></span>}
                  acoes={(l) => <BotaoConfirmar icone="desfazer" label="Desfazer conferência" titulo="Desfazer a conferência?" texto="A linha volta para A conferir. O lançamento não é apagado." acao="Desfazer" perigoso={false}
                  onConfirm={() => void acao('Desfazendo a conferência', () => api.desvincular(l.id))} />} />
            ) : <p className="note">Nenhuma linha conferida ainda.</p>)}

            {aba === 'ext-justificadas' && (r.justificadas ? (
              <ListaLinhas linhas={linhas.filter((l) => l.status === 'ignorada')} rotulo="Por quê" extra={(l) => l.nota}
                  acoes={(l) => <Acao icone="desfazer" label="Voltar para A conferir" onClick={() => void acao('Voltando a linha', () => api.justificar(l.id, null))} />} />
            ) : <p className="note">Nenhuma linha justificada.</p>)}

            {aba === 'ext-importacoes' && (imps.length ? (
              <Tabela chave={(i) => i.id} linhas={imps} colunas={[
                { titulo: 'Arquivo', cel: (i) => <TextoLongo texto={i.arquivo} max={28} /> }, { titulo: 'Período', cel: (i) => (i.inicio ? `${diaBR(i.inicio)} a ${diaBR(i.fim)}` : '') },
                { titulo: 'Linhas', cel: (i) => `${i.novas} novas de ${i.total}`, cls: () => 'num' }, { titulo: 'Saldo no banco', cel: (i) => (i.saldoCents == null ? '' : sinal(i.saldoCents)), cls: () => 'num' }]}
                acoes={(i) => <BotaoConfirmar icone="excluir" label={`Desfazer a importação de ${i.arquivo}`} titulo="Desfazer esta importação?" acao="Desfazer importação"
                  texto={`Apaga as ${i.novas} linhas que entraram com este arquivo, com as conferências e justificativas delas. Os lançamentos do app não mudam.`}
                  onConfirm={() => void acao('Desfazendo a importação', () => api.excluirImportacao(i.id), 'Importação desfeita.')} />} />
            ) : <p className="note">Nenhuma importação.</p>)}
          </section>
        </>
      ) : !carregando && <section className="card2"><p className="note">Nenhum extrato importado nesta conta. No app ou site do banco, exporte o extrato em OFX e escolha o arquivo em "Importar extrato". Para ver como funciona, use o extrato de exemplo.</p></section>}

      {aprovar && (() => {
        const sug = pend.filter((l) => l.sugestoes.length).length
        return (
          <Modal titulo={`Aprovar as ${pend.length} linhas?`} onClose={() => setAprovar(false)}>
            <ul>
              {sug > 0 && <li>{sug} conferida{sug === 1 ? '' : 's'} com o movimento sugerido.</li>}
              {pend.length - sug > 0 && <li>{pend.length - sug} vira{pend.length - sug === 1 ? '' : 'm'} movimento{pend.length - sug === 1 ? '' : 's'} novo{pend.length - sug === 1 ? '' : 's'} em Movimentos, com a categoria que o app já conhece ou "{A_CLASSIFICAR}".</li>}
              {alertas.length > 0 && <li>Os {alertas.length} alerta{alertas.length === 1 ? '' : 's'} continua{alertas.length === 1 ? '' : 'm'} abertos para você olhar.</li>}
            </ul>
            <p className="note">Dá para corrigir depois: editar o movimento em Movimentos ou desfazer a conferência em Conferidas.</p>
            <div className="rowacts modalacts">
              <button type="button" onClick={() => setAprovar(false)}>Cancelar</button>
              <button type="button" className="primary" onClick={() => void aprovarTudo()}>Aprovar tudo</button>
            </div>
          </Modal>
        )
      })()}
      {confirmar && (
        <Modal titulo="Este extrato é desta conta?" onClose={() => setConfirmar(null)}>
          <p>O arquivo <strong>{confirmar.f.name}</strong> {confirmar.doArquivo ? <>é da conta <strong>{confirmar.doArquivo}</strong></> : 'não diz de qual conta é'}, e não bate com nenhuma conta cadastrada.</p>
          <p className="note">Se continuar, as linhas entram em <strong>{confirmar.conta}</strong>. Extrato de conta pessoal não deve entrar na conta da empresa.</p>
          <div className="rowacts modalacts">
            <button type="button" onClick={() => setConfirmar(null)}>Cancelar</button>
            <button type="button" className="primary" onClick={() => { const f = confirmar.f; setConfirmar(null); void importar(f, true) }}>Importar em {confirmar.conta}</button>
          </div>
        </Modal>
      )}
      {escolher && <EscolherLancamento linha={escolher} movs={candidatos(escolher, movs, vinc)}
        onClose={() => setEscolher(null)} onConferir={async (refs) => { await acao('Conferindo a linha do extrato', () => api.vincular(escolher.id, refs), 'Linha conferida.'); setEscolher(null) }} />}
      {lancarLinha && onAddLanc && (() => {
        const saida = lancarLinha.valorCents < 0
        const opcoes = saida ? [...new Set([...categorias, ...SAIDAS_COMUNS])].sort((a, b) => a.localeCompare(b, 'pt-BR')) : ENTRADAS
        const k = classificar(lancarLinha)
        const memo = k.categoria || lembrada(lancarLinha.descricao)
        const ligado = saida ? fornecedores.find((x) => x.id === k.fornecedorId)?.name : clientes.find((x) => x.id === k.clienteId)?.nome
        const podeCadastrar = !ligado && (saida ? !!onAddFornecedor : !!onAddCliente)
        const nota = [`${diaBR(lancarLinha.data)} · ${lancarLinha.descricao} · ${sinal(lancarLinha.valorCents)}.`,
          ligado ? `Ligado ao ${saida ? 'fornecedor' : 'cliente'} ${ligado}.` : '', k.deOnde ? `Categoria ${k.deOnde}.` : '', 'Entra em Movimentos já conferida.'].filter(Boolean).join(' ')
        return (
          <QuickForm title={saida ? 'Lançar despesa' : 'Lançar entrada'} note={nota}
            fields={[
              { key: 'categoria', label: saida ? 'Categoria' : 'De onde veio', kind: 'select', options: [...new Set([memo, ...opcoes].filter(Boolean))], initial: memo || opcoes[0] },
              { key: 'forma', label: saida ? 'Como pagou' : 'Como recebeu', kind: 'select', options: [{ value: '', label: 'Não sei' }, ...FORMAS], initial: k.forma },
              { key: 'contraparte', label: saida ? 'Quem recebeu' : 'Quem pagou', initial: k.contraparte, info: 'Lido do texto do banco. Serve para os relatórios por cliente e por fornecedor.' },
              { key: 'documento', label: 'CPF ou CNPJ', initial: k.documento ? formatarDocumento(k.documento) : '' },
              ...(podeCadastrar ? [{ key: 'cadastrar', label: saida ? 'Cadastrar como fornecedor?' : 'Cadastrar como cliente?', kind: 'select' as const,
                options: [{ value: '', label: 'Não' }, { value: 'sim', label: 'Sim, com este nome e documento' }], initial: '' }] : []),
              { key: 'descricao', label: 'Descrição', initial: lancarLinha.descricao.slice(0, 80) },
            ]}
            validar={(v) => [
              ...(v.categoria?.trim() ? [] : [{ campo: 'categoria', msg: 'Escolha a categoria.' }]),
              ...(/^(\d{11}|\d{14})?$/.test(soDigitos(v.documento ?? '')) ? [] : [{ campo: 'documento', msg: 'CPF com 11 números ou CNPJ com 14.' }]),
              ...(v.cadastrar === 'sim' && !(v.contraparte ?? '').trim() ? [{ campo: 'contraparte', msg: 'Informe o nome para cadastrar.' }] : []),
            ]}
            onSave={async (v) => {
              const l = lancarLinha
              const nome = (v.contraparte ?? '').trim().slice(0, 120); const doc = soDigitos(v.documento ?? '')
              await acao('Lançando a linha do extrato', async () => {
                if (v.cadastrar === 'sim') {
                  if (saida && onAddFornecedor) await onAddFornecedor({ ...supplierVazio(), name: nome.slice(0, 60), dados: { ...supplierVazio().dados, documento: formatarDocumento(doc) } })
                  if (!saida && onAddCliente) await onAddCliente({ ...clienteVazio(), nome: nome.slice(0, 60), documento: formatarDocumento(doc) })
                }
                await onAddLanc({ tipo: saida ? 'despesa' : 'receita', data: l.data, valorCents: Math.abs(l.valorCents), categoria: v.categoria, descricao: (v.descricao ?? '').trim().slice(0, 80),
                  contaId: '', referente: '', socioId: '', devolver: false, vence: '', aPagar: false, compraId: '', contaFinId: contaId, pagoComId: '',
                  forma: (v.forma ?? '') as FormaMov, contraparte: nome, documento: doc, clienteId: k.clienteId, fornecedorId: k.fornecedorId })
                lembrar(l.descricao, v.categoria)
                // Confere com o movimento que acabou de nascer (mesma conta, data e valor, ainda livre).
                const [m, vs] = await Promise.all([api.movimentos(contaId, l.data, l.data), api.vinculos(linhas.map((x) => x.id))])
                const usados = new Set(vs.map(chaveMov))
                const novo = m.find((x) => x.origem === 'lancamento' && x.valorCents === l.valorCents && !usados.has(chaveMov(x)))
                if (novo) await api.vincular(l.id, [{ origem: 'lancamento', origem_id: novo.origemId }])
              }, 'Lançado e conferido.')
              setLancarLinha(null)
            }} onClose={() => setLancarLinha(null)} />
        )
      })()}
      {justificar && (
        <QuickForm title="Não precisa lançar" note={`${diaBR(justificar.data)} · ${justificar.descricao} · ${sinal(justificar.valorCents)}`}
          fields={[{ key: 'nota', label: 'Por quê', info: 'Ex.: transferência entre contas da empresa, estorno, aplicação automática.' }]}
          validar={(v) => (v.nota?.trim() ? [] : [{ campo: 'nota', msg: 'Escreva o motivo.' }])}
          onSave={async (v) => { await acao('Justificando a linha', () => api.justificar(justificar.id, v.nota), 'Linha justificada.') }} onClose={() => setJustificar(null)} />
      )}
      {revisar && (
        <QuickForm title={revisar.status === 'reconhecido' ? 'Cobrança é nossa' : 'Contestar cobrança'} note={`${diaBR(revisar.l.data)} · ${revisar.l.descricao} · ${sinal(revisar.l.valorCents)}`}
          fields={[{ key: 'nota', label: revisar.status === 'reconhecido' ? 'O que é' : 'O que você fez', info: revisar.status === 'reconhecido' ? 'Ex.: assinatura do fatiador. Lance a despesa em Lançamentos para não aparecer de novo.' : 'Ex.: liguei para o banco, protocolo 123.' }]}
          validar={(v) => (v.nota?.trim() ? [] : [{ campo: 'nota', msg: 'Escreva uma anotação.' }])}
          onSave={async (v) => { await acao('Revisando o alerta', () => api.alerta(revisar.l.id, revisar.status, v.nota), 'Alerta revisado.') }} onClose={() => setRevisar(null)} />
      )}
    </div>
  )
}

/** Janela para escolher um ou mais lançamentos que somam o valor da linha do banco. */
function EscolherLancamento({ linha, movs, onConferir, onClose }: {
  linha: LinhaExtrato; movs: MovimentoSistema[]; onConferir: (refs: { origem: MovimentoSistema['origem']; origem_id: string }[]) => Promise<void>; onClose: () => void
}) {
  const [marcados, setMarcados] = useState<string[]>([])
  const [indo, setIndo] = useState(false)
  const soma = movs.filter((m) => marcados.includes(chaveMov(m))).reduce((t, m) => t + m.valorCents, 0)
  const falta = linha.valorCents - soma
  return (
    <Modal titulo="Escolher o lançamento" onClose={onClose}>
      <p className="note">{diaBR(linha.data)} · {resumoDescricao(linha.descricao)} · <strong>{sinal(linha.valorCents)}</strong></p>
      {movs.length ? (
        <>
          <p className="note">Lançamentos desta conta até 15 dias antes ou depois, ainda não conferidos. Marque um ou mais que somem o valor do banco.</p>
          <ul className="escolhelanc">
            {movs.map((m) => {
              const k = chaveMov(m)
              return (
                <li key={k}><label className="check">
                  <input type="checkbox" checked={marcados.includes(k)} onChange={(e) => setMarcados(e.target.checked ? [...marcados, k] : marcados.filter((x) => x !== k))} />
                  <span>{diaBR(m.data)} · {m.rotulo}{m.grupo ? ' (fatura)' : ''}{dayDiff(m.data, linha.data) ? ` · ${Math.abs(dayDiff(m.data, linha.data))} dia(s) de diferença` : ''}</span>
                  <strong className={m.valorCents < 0 ? 'loss' : undefined}>{sinal(m.valorCents)}</strong>
                </label></li>
              )
            })}
          </ul>
          <p className={falta === 0 ? 'note' : 'note loss'} aria-live="polite">{marcados.length ? (falta === 0 ? 'A soma bate com o banco.' : `Falta ${money(Math.abs(falta))} para bater.`) : 'Nada marcado.'}</p>
        </>
      ) : <p className="note">Nenhum lançamento livre perto desta data. Use "Lançar" na linha, ou lance em Movimentos (ou no pedido) escolhendo esta conta, e clique em "Conferir de novo".</p>}
      <div className="rowacts modalacts">
        <button type="button" onClick={onClose}>Cancelar</button>
        <button type="button" className="go primary" disabled={!marcados.length || falta !== 0 || indo}
          onClick={async () => { setIndo(true); try { await onConferir(movs.filter((m) => marcados.includes(chaveMov(m))).map((m) => ({ origem: m.origem, origem_id: m.origemId }))) } finally { setIndo(false) } }}>Conferir</button>
      </div>
    </Modal>
  )
}

/**
 * Lista das linhas do extrato (07/12/2026: a tabela não cabia no celular e rolava para o lado).
 * Cada linha: data e valor em cima, descrição resumida com "…", uma linha de situação e os botões embaixo.
 */
export function ListaLinhas({ linhas, rotulo, extra, acoes }: { linhas: LinhaExtrato[]; rotulo: string; extra: (l: LinhaExtrato) => ReactNode; acoes: (l: LinhaExtrato) => ReactNode }) {
  return (
    <ul className="extlinhas">
      {linhas.map((l) => {
        const x = extra(l)
        return (
          <li key={l.id}>
            <div className="extl-topo"><span className="note">{diaBR(l.data)}</span><strong className={l.valorCents < 0 ? 'loss' : undefined}>{sinal(l.valorCents)}</strong></div>
            <div className="extl-desc">{l.descricao ? <TextoLongo texto={l.descricao} resumo={resumoDescricao(l.descricao)} /> : '(sem descrição)'}</div>
            {x !== '' && x != null && <div className="extl-extra"><span className="note">{rotulo}:</span> {x}</div>}
            <div className="extl-acoes">{acoes(l)}</div>
          </li>
        )
      })}
    </ul>
  )
}
