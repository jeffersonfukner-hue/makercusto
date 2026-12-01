// Controle financeiro (Pro): resultado do mês em dinheiro real, lançamentos (despesas e retiradas) e contas fixas do mês.
// Regras e contas em domain/financeiro.ts; decisões em docs/PLANO_FINANCEIRO.md.
import { useState } from 'react'
import { Abas } from './Abas'
import { Aviso } from './Aviso'
import { Combo, Fld, Label, QuickForm } from './Campos'
import { Acao } from './Icones'
import { BotaoExcluir } from './Janela'
import { Numeros } from './Numeros'
import { ListaFaltas, useConferir } from './Pendencias'
import { Tabela } from './Tabela'
import { AJUDA } from './ajuda'
import {
  CATEGORIA_FILAMENTO, categoriasUsadas, contasDoMes, faltasConta, faltasLancamento, mesDe, nomeMes, resultadoMes, somarMes,
  type ContaDoMes, type ContaFixa, type ContaFixaDraft, type Lancamento, type LancamentoDraft, type TipoLancamento,
} from './domain/financeiro'
import { hojeISO, type Pedido } from './domain/pedidos'
import type { Filament } from './domain/filament'
import { centavosTexto, diaBR, money, paraCentavos } from './format'

type Aba = 'resultado' | 'lancamentos' | 'contas'
type FormLanc = { tipo: TipoLancamento; data: string; valor: string; categoria: string; descricao: string; contaId: string; referente: string }
type FormConta = { nome: string; categoria: string; valor: string; dia: string; ativa: boolean; desde: string }
const lancVazio = (data: string): FormLanc => ({ tipo: 'despesa', data, valor: '', categoria: '', descricao: '', contaId: '', referente: '' })
const contaVazia = (mes: string): FormConta => ({ nome: '', categoria: '', valor: '', dia: '', ativa: true, desde: mes })
const paraLanc = (f: FormLanc): LancamentoDraft => ({ tipo: f.tipo, data: f.data, valorCents: paraCentavos(f.valor), categoria: f.categoria, descricao: f.descricao, contaId: f.contaId, referente: f.referente })
const paraConta = (f: FormConta): ContaFixaDraft => ({ nome: f.nome, categoria: f.categoria, valorCents: paraCentavos(f.valor, 0), dia: f.dia.trim() === '' ? NaN : Number(f.dia), ativa: f.ativa, desde: f.desde })
const sinal = (c: number) => (c < 0 ? `- ${money(-c)}` : money(c))

export function Financeiro({ pedidos, filamentos, lancs, contas, onAddLanc, onUpdateLanc, onRemoveLanc, onAddConta, onUpdateConta, onRemoveConta, msg, hoje = hojeISO() }: {
  pedidos: Pedido[]; filamentos: Filament[]; lancs: Lancamento[]; contas: ContaFixa[]
  onAddLanc: (d: LancamentoDraft) => Promise<void>; onUpdateLanc: (l: Lancamento) => Promise<void>; onRemoveLanc: (id: string) => void
  onAddConta: (d: ContaFixaDraft) => Promise<void>; onUpdateConta: (c: ContaFixa) => Promise<void>; onRemoveConta: (id: string) => void
  msg: string; hoje?: string
}) {
  const [aba, setAba] = useState<Aba>('resultado')
  const [mes, setMes] = useState(mesDe(hoje))
  const r = resultadoMes({ pedidos, filamentos, lancs, contas, mes, hoje })
  const antes = resultadoMes({ pedidos, filamentos, lancs, contas, mes: somarMes(mes, -1), hoje })
  const doMes = contasDoMes(contas, lancs, mes, hoje)
  const atrasadas = doMes.filter((c) => c.atrasada).length
  const categorias = categoriasUsadas(lancs, contas)

  return (
    <>
      <div className="mesnav" role="group" aria-label="Mês">
        <button type="button" onClick={() => setMes(somarMes(mes, -1))} aria-label="Mês anterior">‹</button>
        <strong aria-live="polite">{nomeMes(mes)}</strong>
        <button type="button" onClick={() => setMes(somarMes(mes, 1))} aria-label="Próximo mês">›</button>
        {mes !== mesDe(hoje) && <button type="button" className="textbtn" onClick={() => setMes(mesDe(hoje))}>Voltar para este mês</button>}
      </div>
      <Numeros itens={[
        { valor: money(r.entrou), rotulo: 'entrou' }, { valor: money(r.saiu), rotulo: 'saiu' },
        { valor: sinal(r.sobrou), rotulo: 'sobrou', ruim: r.sobrou < 0 }, { valor: money(r.retiradas), rotulo: 'você retirou' },
      ]} />
      <Aviso info={msg} />
      <Abas rotulo="Financeiro" ativa={aba} onChange={setAba} abas={[
        { chave: 'resultado', titulo: 'Resultado' },
        { chave: 'lancamentos', titulo: 'Lançamentos', contagem: lancs.filter((l) => mesDe(l.data) === mes).length },
        { chave: 'contas', titulo: 'Contas', contagem: atrasadas, pendente: atrasadas > 0 },
      ]} />
      <div role="tabpanel" id="painel-resultado" aria-labelledby="tab-resultado" hidden={aba !== 'resultado'}>
        <Resultado r={r} antes={antes.sobrou} mesAntes={nomeMes(somarMes(mes, -1))} />
      </div>
      <div role="tabpanel" id="painel-lancamentos" aria-labelledby="tab-lancamentos" hidden={aba !== 'lancamentos'}>
        <Lancamentos mes={mes} hoje={hoje} lancs={lancs} contas={contas} filamentos={filamentos} categorias={categorias} onAdd={onAddLanc} onUpdate={onUpdateLanc} onRemove={onRemoveLanc} />
      </div>
      <div role="tabpanel" id="painel-contas" aria-labelledby="tab-contas" hidden={aba !== 'contas'}>
        <Contas mes={mes} hoje={hoje} doMes={doMes} contas={contas} categorias={categorias} onPagar={onAddLanc} onDesfazer={onRemoveLanc}
          onAdd={onAddConta} onUpdate={onUpdateConta} onRemove={onRemoveConta} />
      </div>
    </>
  )
}

function Resultado({ r, antes, mesAntes }: { r: ReturnType<typeof resultadoMes>; antes: number; mesAntes: string }) {
  type L = { rotulo: string; valor: string; cls?: string }
  const linhas: L[] = [
    { rotulo: 'Recebido dos pedidos', valor: money(r.recebido) },
    ...(r.taxas ? [{ rotulo: 'Taxas dos canais', valor: `- ${money(r.taxas)}` }] : []),
    { rotulo: 'Entrou', valor: money(r.entrou), cls: 'total' },
    ...r.porCategoria.map((x) => ({ rotulo: x.categoria === CATEGORIA_FILAMENTO ? 'Filamento (compras)' : x.categoria, valor: `- ${money(x.valor)}` })),
    { rotulo: 'Saiu', valor: `- ${money(r.saiu)}`, cls: 'total' },
    { rotulo: 'Sobrou', valor: sinal(r.sobrou), cls: r.sobrou < 0 ? 'total loss' : 'total' },
    ...(r.retiradas ? [{ rotulo: 'Você retirou', valor: `- ${money(r.retiradas)}` }, { rotulo: 'Ficou no negócio', valor: sinal(r.ficou), cls: r.ficou < 0 ? 'total loss' : 'total' }] : []),
  ]
  const dif = r.sobrou - antes
  return (
    <section className="card2">
      <h2>De onde veio e para onde foi</h2>
      <dl className="extrato">{linhas.map((x) => <div key={x.rotulo} className={x.cls}><dt>{x.rotulo}</dt><dd>{x.valor}</dd></div>)}</dl>
      <p className="note">{dif === 0 ? `Igual a ${mesAntes}.` : `${dif > 0 ? 'Sobrou mais' : 'Sobrou menos'} que em ${mesAntes}: ${money(Math.abs(dif))} de diferença.`}</p>
      <ul className="note lista">
        <li>Lucro estimado dos pedidos entregues no mês: <strong>{money(r.lucroPedidos)}</strong>. A diferença para o "Sobrou" vem das compras para estoque, das contas e do que ainda vai receber.</li>
        {r.aReceber > 0 && <li>Ainda a receber de pedidos: <strong>{money(r.aReceber)}</strong>.</li>}
        {r.contasAbertas > 0 && <li>Contas fixas deste mês ainda sem pagamento: <strong>{money(r.contasAbertas)}</strong> (valor previsto).</li>}
      </ul>
    </section>
  )
}

function Lancamentos({ mes, hoje, lancs, contas, filamentos, categorias, onAdd, onUpdate, onRemove }: {
  mes: string; hoje: string; lancs: Lancamento[]; contas: ContaFixa[]; filamentos: Filament[]; categorias: string[]
  onAdd: (d: LancamentoDraft) => Promise<void>; onUpdate: (l: Lancamento) => Promise<void>; onRemove: (id: string) => void
}) {
  const dataPadrao = mesDe(hoje) === mes ? hoje : `${mes}-01`
  const [f, setF] = useState<FormLanc>(() => lancVazio(dataPadrao))
  const [editando, setEditando] = useState<string | null>(null)
  const [nota, setNota] = useState('')
  const draft = paraLanc(f)
  const c = useConferir(faltasLancamento(draft), 'lanc')
  const salvar = async () => {
    if (!c.conferir()) { setNota(''); return }
    try {
      if (editando) await onUpdate({ id: editando, ...draft }); else await onAdd(draft)
      setF(lancVazio(f.data)); setEditando(null); setNota('Salvo.')
    } catch (e) { setNota((e as Error).message) }
  }
  const editar = (l: Lancamento) => {
    setF({ tipo: l.tipo, data: l.data, valor: centavosTexto(l.valorCents), categoria: l.categoria, descricao: l.descricao, contaId: l.contaId, referente: l.referente })
    setEditando(l.id); setNota(''); c.limpar(); window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  type Linha = { id: string; data: string; descricao: string; categoria: string; valor: number; lanc?: Lancamento }
  const nomeConta = (id: string) => contas.find((x) => x.id === id)?.nome
  const linhas: Linha[] = [
    ...lancs.filter((l) => mesDe(l.data) === mes).map((l) => ({ id: l.id, data: l.data, descricao: l.descricao || (l.contaId ? `Conta: ${nomeConta(l.contaId) ?? 'conta fixa'}` : ''), categoria: l.categoria, valor: l.valorCents, lanc: l })),
    ...filamentos.filter((x) => mesDe(x.boughtAt) === mes).map((x) => ({ id: `fil-${x.id}`, data: x.boughtAt, descricao: `${x.name} (cadastro de filamentos)`, categoria: CATEGORIA_FILAMENTO, valor: x.priceCents })),
  ].sort((a, b) => b.data.localeCompare(a.data))
  return (
    <>
      <section className="card2">
        <h2>{editando ? 'Editar lançamento' : 'Novo lançamento'}</h2>
        <form onSubmit={(e) => { e.preventDefault(); void salvar() }} noValidate>
          <fieldset className="startpref"><legend>O que foi</legend>
            <label><input type="radio" name="tipolanc" checked={f.tipo === 'despesa'} onChange={() => setF({ ...f, tipo: 'despesa' })} /> Despesa do negócio</label>
            <label><input type="radio" name="tipolanc" checked={f.tipo === 'retirada'} onChange={() => setF({ ...f, tipo: 'retirada' })} /> Retirada para você</label>
          </fieldset>
          <div className="pair">
            <Fld id={c.id('valor')} missing={c.falta('valor')} label="Valor pago" info={AJUDA.valorLancamento} unit="R$" value={f.valor} onChange={(v) => setF({ ...f, valor: v })} />
            <Fld id={c.id('data')} missing={c.falta('data')} label="Pago em" info={AJUDA.dataLancamento}><input type="date" value={f.data} onChange={(e) => setF({ ...f, data: e.target.value })} /></Fld>
          </div>
          <div className="pair">
            {f.tipo === 'despesa' && (
              <div className="field">
                <Label htmlFor={c.id('categoria')} info={AJUDA.categoriaDespesa}>Categoria</Label>
                <Combo id={c.id('categoria')} missing={c.falta('categoria')} value={f.categoria} onChange={(v) => setF({ ...f, categoria: v })} options={categorias} placeholder="Ex.: Embalagem" />
              </div>
            )}
            <Fld id={c.id('descricao')} missing={c.falta('descricao')} label="Descrição (opcional)" info={AJUDA.descricaoLancamento} mode="text" value={f.descricao} onChange={(v) => setF({ ...f, descricao: v })}
              placeholder={f.tipo === 'despesa' ? 'Ex.: caixas para envio' : 'Ex.: pró-labore'} maxLength={80} />
          </div>
          <ListaFaltas faltas={c.mostrar} prefixo="lanc" />
          <p className="rowacts">
            <button type="submit" className="primary">{editando ? 'Salvar alterações' : 'Salvar lançamento'}</button>
            {editando && <button type="button" onClick={() => { setF(lancVazio(dataPadrao)); setEditando(null); c.limpar() }}>Cancelar edição</button>}
          </p>
          <Aviso info={nota} />
        </form>
      </section>
      <section className="card2">
        <h2>Lançamentos de {nomeMes(mes)}</h2>
        {linhas.length ? (
          <Tabela chave={(x) => x.id} linhas={linhas} colunas={[
            { titulo: 'Data', cel: (x) => diaBR(x.data) }, { titulo: 'Descrição', cel: (x) => x.descricao || '-' },
            { titulo: 'Categoria', cel: (x) => x.categoria }, { titulo: 'Valor', cel: (x) => money(x.valor), cls: () => 'num' },
          ]} acoes={(x) => x.lanc ? <><Acao icone="editar" label={`Editar lançamento de ${diaBR(x.data)}`} onClick={() => editar(x.lanc!)} /><BotaoExcluir nome={`lançamento de ${money(x.valor)}`} onConfirm={() => onRemove(x.id)} /></>
            : <a className="acao" href="#/filamentos" aria-label="Abrir cadastro de filamentos" title="Abrir cadastro de filamentos">›</a>} />
        ) : <p className="note">Nada lançado neste mês. Compras de filamento entram aqui sozinhas, pela data da compra.</p>}
      </section>
    </>
  )
}

function Contas({ mes, hoje, doMes, contas, categorias, onPagar, onDesfazer, onAdd, onUpdate, onRemove }: {
  mes: string; hoje: string; doMes: ContaDoMes[]; contas: ContaFixa[]; categorias: string[]
  onPagar: (d: LancamentoDraft) => Promise<void>; onDesfazer: (id: string) => void
  onAdd: (d: ContaFixaDraft) => Promise<void>; onUpdate: (c: ContaFixa) => Promise<void>; onRemove: (id: string) => void
}) {
  const [pagando, setPagando] = useState<ContaDoMes | null>(null)
  const [f, setF] = useState<FormConta>(() => contaVazia(mes))
  const [editando, setEditando] = useState<string | null>(null)
  const [nota, setNota] = useState('')
  const draft = paraConta(f)
  const c = useConferir(faltasConta(draft), 'conta')
  const salvar = async () => {
    if (!c.conferir()) { setNota(''); return }
    try {
      if (editando) await onUpdate({ id: editando, ...draft }); else await onAdd(draft)
      setF(contaVazia(mes)); setEditando(null); setNota('Salvo.')
    } catch (e) { setNota((e as Error).message) }
  }
  const editar = (x: ContaFixa) => {
    setF({ nome: x.nome, categoria: x.categoria, valor: centavosTexto(x.valorCents), dia: String(x.dia), ativa: x.ativa, desde: x.desde })
    setEditando(x.id); setNota(''); c.limpar()
    window.setTimeout(() => document.getElementById(c.id('nome'))?.focus(), 50)
  }
  const situacao = (x: ContaDoMes) => x.pago ? `Paga em ${diaBR(x.pago.data)}` : x.atrasada ? 'Atrasada' : x.venc === hoje ? 'Vence hoje' : 'A pagar'
  return (
    <>
      <section className="card2">
        <h2>Contas de {nomeMes(mes)}</h2>
        {doMes.length ? (
          <Tabela chave={(x) => x.conta.id} linhas={doMes} colunas={[
            { titulo: 'Conta', cel: (x) => x.conta.nome }, { titulo: 'Vence', cel: (x) => diaBR(x.venc) },
            { titulo: 'Valor', cel: (x) => money(x.pago ? x.pago.valorCents : x.conta.valorCents), cls: () => 'num' },
            { titulo: 'Situação', cel: (x) => situacao(x), cls: (x) => (x.atrasada ? 'loss' : undefined) },
          ]} acoes={(x) => x.pago
            ? <Acao icone="desfazer" label={`Desfazer pagamento de ${x.conta.nome}`} onClick={() => onDesfazer(x.pago!.id)} />
            : <Acao icone="dinheiro" label={`Paguei ${x.conta.nome}`} onClick={() => setPagando(x)} />} />
        ) : <p className="note">Nenhuma conta fixa neste mês. Cadastre abaixo energia, internet, DAS e o que se repete todo mês.</p>}
      </section>
      {pagando && (
        <QuickForm title={`Paguei: ${pagando.conta.nome}`} note="O valor pode mudar todo mês (a luz, por exemplo). Ajuste se precisar."
          fields={[
            { key: 'valor', label: 'Valor pago', unit: 'R$', kind: 'number', initial: pagando.conta.valorCents ? centavosTexto(pagando.conta.valorCents) : '' },
            { key: 'data', label: 'Pago em', kind: 'date', initial: mesDe(hoje) === mes ? hoje : pagando.venc },
          ]}
          validar={(v) => faltasLancamento(pagamento(pagando, mes, v)).map((x) => ({ ...x, campo: x.campo === 'valor' ? 'valor' : 'data' }))}
          onSave={async (v) => onPagar(pagamento(pagando, mes, v))} onClose={() => setPagando(null)} />
      )}
      <section className="card2">
        <h2>{editando ? 'Editar conta fixa' : 'Nova conta fixa'}</h2>
        <form onSubmit={(e) => { e.preventDefault(); void salvar() }} noValidate>
          <div className="pair">
            <Fld id={c.id('nome')} missing={c.falta('nome')} label="Nome" info={AJUDA.nomeConta} mode="text" value={f.nome} onChange={(v) => setF({ ...f, nome: v })} placeholder="Ex.: Conta de luz" maxLength={40} />
            <div className="field">
              <Label htmlFor={c.id('categoria')} info={AJUDA.categoriaDespesa}>Categoria</Label>
              <Combo id={c.id('categoria')} missing={c.falta('categoria')} value={f.categoria} onChange={(v) => setF({ ...f, categoria: v })} options={categorias} placeholder="Ex.: Energia" />
            </div>
          </div>
          <div className="pair">
            <Fld id={c.id('valor')} missing={c.falta('valor')} label="Valor previsto" info={AJUDA.valorConta} unit="R$" value={f.valor} onChange={(v) => setF({ ...f, valor: v })} />
            <Fld id={c.id('dia')} missing={c.falta('dia')} label="Vence todo dia" info={AJUDA.diaConta} mode="numeric" value={f.dia} onChange={(v) => setF({ ...f, dia: v.replace(/\D/g, '').slice(0, 2) })} placeholder="Ex.: 10" />
          </div>
          {editando && <label className="check"><input type="checkbox" checked={f.ativa} onChange={(e) => setF({ ...f, ativa: e.target.checked })} /> Conta ativa (desmarque para parar de aparecer nos próximos meses)</label>}
          <ListaFaltas faltas={c.mostrar} prefixo="conta" />
          <p className="rowacts">
            <button type="submit" className="primary">{editando ? 'Salvar alterações' : 'Salvar conta'}</button>
            {editando && <button type="button" onClick={() => { setF(contaVazia(mes)); setEditando(null); c.limpar() }}>Cancelar edição</button>}
          </p>
          <Aviso info={nota} />
        </form>
      </section>
      {contas.length > 0 && (
        <section className="card2">
          <h2>Minhas contas fixas ({contas.length})</h2>
          <Tabela chave={(x) => x.id} linhas={contas} colunas={[
            { titulo: 'Conta', cel: (x) => x.nome }, { titulo: 'Categoria', cel: (x) => x.categoria },
            { titulo: 'Previsto', cel: (x) => money(x.valorCents), cls: () => 'num' }, { titulo: 'Vence', cel: (x) => `todo dia ${x.dia}` },
            { titulo: 'Situação', cel: (x) => (x.ativa ? 'Ativa' : 'Parada') },
          ]} acoes={(x) => <><Acao icone="editar" label={`Editar ${x.nome}`} onClick={() => editar(x)} /><BotaoExcluir nome={x.nome} onConfirm={() => onRemove(x.id)} /></>} />
          <p className="note">Excluir a conta não apaga os pagamentos já lançados. Para parar de pagar, edite e desmarque "Conta ativa".</p>
        </section>
      )}
    </>
  )
}

const pagamento = (x: ContaDoMes, mes: string, v: Record<string, string>): LancamentoDraft => ({
  tipo: 'despesa', data: v.data, valorCents: paraCentavos(v.valor), categoria: x.conta.categoria, descricao: '', contaId: x.conta.id, referente: mes,
})
