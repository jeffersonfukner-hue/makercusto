// Financeiro > Bancos e cartões (Pro): contas e cartões da empresa e dos sócios, saldo de cada conta e conferência com o banco.
// Regras em domain/contasFin.ts. Do cartão só ficam banco, bandeira e os 4 últimos números.
import { useState } from 'react'
import { Aviso } from './Aviso'
import { Combo, DateParts, Fld, Label, QuickForm } from './Campos'
import { Acao } from './Icones'
import { BotaoExcluir } from './Janela'
import { ListaFaltas, useConferir } from './Pendencias'
import { Tabela } from './Tabela'
import { AJUDA } from './ajuda'
import { BANCOS, BANDEIRAS, contaFinVazia, faltasContaFin, movimentosConta, nomeContaFin, saldoConta, type ContaFin, type ContaFinDraft, type TipoContaFin } from './domain/contasFin'
import { mergeOptions } from './domain/catalogo'
import type { Compra } from './domain/compras'
import type { Lancamento, ParcelaAPagar } from './domain/financeiro'
import type { Pedido } from './domain/pedidos'
import type { Socio } from './domain/socios'
import { centavosTexto, diaBR, money, paraCentavos } from './format'

type Form = { tipo: TipoContaFin; nome: string; banco: string; dono: string; bandeira: string; final: string; fechamento: string; vencimento: string; saldo: string; negativo: boolean; saldoDesde: string; ativa: boolean }
const vazio = (tipo: TipoContaFin, hoje: string): Form => ({ tipo, nome: '', banco: '', dono: '', bandeira: '', final: '', fechamento: '', vencimento: '', saldo: '', negativo: false, saldoDesde: hoje, ativa: true })
const dia = (s: string) => (s.trim() === '' ? 0 : Number(s))
const paraDraft = (f: Form): ContaFinDraft => {
  const v = paraCentavos(f.saldo.replace('-', ''), 0)
  return { ...contaFinVazia(f.tipo), nome: f.nome, banco: f.banco, dono: f.dono, bandeira: f.bandeira, final: f.final, fechamento: dia(f.fechamento), vencimento: dia(f.vencimento),
    saldoInicialCents: f.negativo ? -v : v, saldoDesde: f.saldoDesde, ativa: f.ativa }
}
const sinal = (c: number) => (c < 0 ? `- ${money(-c)}` : money(c))
/** Nome do dono para mostrar: empresa ou o sócio. */
export const donoTexto = (dono: string, socios: Socio[]) => (dono ? socios.find((s) => s.id === dono)?.nome ?? 'sócio removido' : 'Empresa')
/** Opções do "Pago com" / "Recebido na conta": nome da conta ou cartão e de quem é. */
export const opcoesContaFin = (l: ContaFin[], socios: Socio[], atual = '', soContas = false) =>
  l.filter((c) => (c.ativa || c.id === atual) && (!soContas || c.tipo === 'conta')).map((c) => ({ value: c.id, label: `${nomeContaFin(c)} · ${donoTexto(c.dono, socios)}` }))

export function ContasFin({ hoje, lista, socios, lancs, pedidos, compras, faturas, onAdd, onUpdate, onRemove }: {
  hoje: string; lista: ContaFin[]; socios: Socio[]; lancs: Lancamento[]; pedidos: Pedido[]; compras: Compra[]; faturas: ParcelaAPagar[]
  onAdd: (d: ContaFinDraft) => Promise<void>; onUpdate: (c: ContaFin) => Promise<void>; onRemove: (id: string) => void
}) {
  const [f, setF] = useState<Form>(() => vazio('conta', hoje))
  const [editando, setEditando] = useState<string | null>(null)
  const [nota, setNota] = useState('')
  const [aberta, setAberta] = useState<string | null>(null)
  const [conferindo, setConferindo] = useState<ContaFin | null>(null)
  const [conferida, setConferida] = useState('')
  const draft = paraDraft(f)
  const c = useConferir(faltasContaFin(draft), 'contafin')
  const set = (p: Partial<Form>) => setF({ ...f, ...p })
  const cartao = f.tipo === 'cartao'
  const salvar = async () => {
    if (!c.conferir()) { setNota(''); return }
    try {
      if (editando) await onUpdate({ id: editando, ...draft }); else await onAdd(draft)
      setF(vazio(f.tipo, hoje)); setEditando(null); setNota('Salvo.')
    } catch (e) { setNota((e as Error).message) }
  }
  const editar = (x: ContaFin) => {
    setF({ tipo: x.tipo, nome: x.nome, banco: x.banco, dono: x.dono, bandeira: x.bandeira, final: x.final, fechamento: x.fechamento ? String(x.fechamento) : '', vencimento: x.vencimento ? String(x.vencimento) : '',
      saldo: centavosTexto(Math.abs(x.saldoInicialCents)), negativo: x.saldoInicialCents < 0, saldoDesde: x.saldoDesde || hoje, ativa: x.ativa })
    setEditando(x.id); setNota(''); c.limpar()
    window.setTimeout(() => document.getElementById(c.id('banco'))?.focus(), 50)
  }
  // Conta ou cartão já usado em compra, lançamento ou pedido não pode ser excluído (só desativado), para não perder o histórico.
  const emUso = (id: string) => lancs.some((l) => l.contaFinId === id || l.pagoComId === id) || pedidos.some((p) => p.contaFinId === id) || compras.some((x) => x.contaFinId === id)
  const contas = lista.filter((x) => x.tipo === 'conta')
  const cartoes = lista.filter((x) => x.tipo === 'cartao')
  const doCartao = (id: string) => faturas.filter((p) => p.cartaoId === id)
  const bancos = mergeOptions(BANCOS, lista.map((x) => x.banco))
  return (
    <>
      <section className="card2">
        <h2>Contas no banco</h2>
        {contas.length ? (
          <Tabela chave={(x) => x.id} linhas={contas} colunas={[
            { titulo: 'Conta', cel: (x) => `${nomeContaFin(x)}${x.ativa ? '' : ' (parada)'}` }, { titulo: 'De quem', cel: (x) => donoTexto(x.dono, socios) },
            { titulo: 'Saldo hoje', cel: (x) => sinal(saldoConta(x, lancs, pedidos)), cls: (x) => (saldoConta(x, lancs, pedidos) < 0 ? 'num loss' : 'num') },
          ]} acoes={(x) => <>
            <Acao icone="dinheiro" label={`Conferir saldo de ${nomeContaFin(x)} com o banco`} onClick={() => { setConferida(''); setConferindo(x) }} />
            <button type="button" className="textbtn" aria-expanded={aberta === x.id} onClick={() => setAberta(aberta === x.id ? null : x.id)}>{aberta === x.id ? 'Fechar' : 'Movimentos'}</button>
          </>} />
        ) : <p className="note">Nenhuma conta cadastrada. Cadastre abaixo a conta da empresa com o saldo de um dia e o app acompanha o saldo a partir dele.</p>}
        <Aviso info={conferida} />
        {contas.filter((x) => x.id === aberta).map((x) => {
          const movs = movimentosConta(x, lancs, pedidos)
          return (
            <div key={x.id}>
              <h3>Movimentos de {nomeContaFin(x)} desde {diaBR(x.saldoDesde)}</h3>
              <p className="note">Saldo em {diaBR(x.saldoDesde)}: <strong>{sinal(x.saldoInicialCents)}</strong>.</p>
              {movs.length ? (
                <Tabela chave={(m) => `${m.data}-${m.descricao}-${m.valor}`} linhas={movs} colunas={[
                  { titulo: 'Data', cel: (m) => diaBR(m.data) }, { titulo: 'O que foi', cel: (m) => m.descricao },
                  { titulo: 'Valor', cel: (m) => sinal(m.valor), cls: (m) => (m.valor < 0 ? 'num loss' : 'num') },
                ]} />
              ) : <p className="note">Nenhum movimento ainda. Escolha esta conta em "Pago com" nas compras e lançamentos e em "Recebido na conta" nos pedidos.</p>}
            </div>
          )
        })}
      </section>
      {conferindo && (
        <QuickForm title={`Conferir: ${nomeContaFin(conferindo)}`} note={`Pelo app, o saldo hoje é ${sinal(saldoConta(conferindo, lancs, pedidos))}. Digite o saldo que o banco mostra.`}
          fields={[{ key: 'banco', label: 'Saldo no banco', unit: 'R$', kind: 'number', info: AJUDA.saldoBanco }]}
          validar={(v) => (Number.isFinite(paraCentavos(v.banco ?? '')) ? [] : [{ campo: 'banco', msg: 'Informe o saldo do banco (use - se estiver negativo).' }])}
          onSave={async (v) => {
            const dif = paraCentavos(v.banco) - saldoConta(conferindo, lancs, pedidos)
            setConferida(dif === 0 ? `${nomeContaFin(conferindo)}: bateu certinho com o banco.`
              : `${nomeContaFin(conferindo)}: o banco tem ${money(Math.abs(dif))} ${dif > 0 ? 'a mais' : 'a menos'} que o app. Veja os movimentos: falta lançar ${dif > 0 ? 'alguma entrada (pedido recebido ou aporte)' : 'alguma saída (despesa, tarifa, fatura)'}, ou a conta não foi escolhida em algum lançamento.`)
          }} onClose={() => setConferindo(null)} />
      )}
      <section className="card2">
        <h2>Cartões de crédito</h2>
        {cartoes.length ? (
          <Tabela chave={(x) => x.id} linhas={cartoes} colunas={[
            { titulo: 'Cartão', cel: (x) => `${nomeContaFin(x)}${x.ativa ? '' : ' (parado)'}` }, { titulo: 'De quem', cel: (x) => donoTexto(x.dono, socios) },
            { titulo: 'Fecha / vence', cel: (x) => (x.fechamento ? `dia ${x.fechamento} / dia ${x.vencimento}` : '-') },
            { titulo: 'Próxima fatura', cel: (x) => { const p = doCartao(x.id)[0]; return p ? `${money(p.valor)} em ${diaBR(p.vence)}` : x.dono ? 'paga pelo sócio' : '-' }, cls: () => 'num' },
          ]} />
        ) : <p className="note">Nenhum cartão cadastrado. Cadastre o da empresa e os dos sócios que pagam coisas do negócio.</p>}
        <p className="note">As faturas da empresa aparecem em Contas, com o "Paguei a fatura". Compras no cartão de um sócio entram como pagas por ele (e a devolver, se for o caso).</p>
      </section>
      <section className="card2">
        <h2>{editando ? 'Editar conta ou cartão' : 'Nova conta ou cartão'}</h2>
        <form onSubmit={(e) => { e.preventDefault(); void salvar() }} noValidate>
          {!editando && (
            <fieldset className="startpref"><legend>O que é</legend>
              <label><input type="radio" name="tipocontafin" checked={!cartao} onChange={() => set({ tipo: 'conta' })} /> Conta no banco</label>
              <label><input type="radio" name="tipocontafin" checked={cartao} onChange={() => set({ tipo: 'cartao' })} /> Cartão de crédito</label>
            </fieldset>
          )}
          <div className="pair">
            <div className="field">
              <Label htmlFor={c.id('banco')}>Banco</Label>
              <Combo id={c.id('banco')} missing={c.falta('banco')} value={f.banco} onChange={(v) => set({ banco: v })} options={bancos} placeholder="Ex.: Nubank" />
            </div>
            <Fld label="De quem é" info={AJUDA.donoContaFin}>
              <select value={f.dono} onChange={(e) => set({ dono: e.target.value })}>
                <option value="">Empresa</option>
                {socios.filter((s) => s.ativo || s.id === f.dono).map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
              </select>
            </Fld>
          </div>
          {cartao ? (
            <>
              <div className="pair">
                <Fld id={c.id('bandeira')} missing={c.falta('bandeira')} label="Bandeira">
                  <select value={f.bandeira} onChange={(e) => set({ bandeira: e.target.value })}><option value="">Não informar</option>{BANDEIRAS.map((b) => <option key={b}>{b}</option>)}</select>
                </Fld>
                <Fld id={c.id('final')} missing={c.falta('final')} label="4 últimos números" info={AJUDA.finalCartao} mode="numeric" value={f.final} onChange={(v) => set({ final: v.replace(/\D/g, '').slice(0, 4) })} placeholder="Ex.: 2734" maxLength={4} />
              </div>
              <div className="pair">
                <Fld id={c.id('fechamento')} missing={c.falta('fechamento')} label="Fatura fecha no dia" info={AJUDA.fechamentoCartao} mode="numeric" value={f.fechamento} onChange={(v) => set({ fechamento: v.replace(/\D/g, '').slice(0, 2) })} placeholder="Ex.: 13" />
                <Fld id={c.id('vencimento')} missing={c.falta('vencimento')} label="Fatura vence no dia" mode="numeric" value={f.vencimento} onChange={(v) => set({ vencimento: v.replace(/\D/g, '').slice(0, 2) })} placeholder="Ex.: 20" />
              </div>
            </>
          ) : (
            <>
              <div className="pair">
                <Fld id={c.id('saldoInicial')} missing={c.falta('saldoInicial')} label="Saldo nesse dia" info={AJUDA.saldoInicial} unit="R$" value={f.saldo} onChange={(v) => set({ saldo: v })} />
                <DateParts id={c.id('saldoDesde')} missing={c.falta('saldoDesde')} legend="Dia do saldo" value={f.saldoDesde} onChange={(v) => set({ saldoDesde: v })} />
              </div>
              <label className="check"><input type="checkbox" checked={f.negativo} onChange={(e) => set({ negativo: e.target.checked })} /> O saldo estava negativo (cheque especial)</label>
            </>
          )}
          <Fld id={c.id('nome')} missing={c.falta('nome')} label="Apelido (opcional)" mode="text" value={f.nome} onChange={(v) => set({ nome: v })} placeholder={cartao ? 'Ex.: Cartão do Jeff' : 'Ex.: Conta PJ'} maxLength={40} />
          {editando && <label className="check"><input type="checkbox" checked={f.ativa} onChange={(e) => set({ ativa: e.target.checked })} /> Em uso (desmarque para não aparecer mais nas escolhas)</label>}
          <ListaFaltas faltas={c.mostrar} prefixo="contafin" />
          <p className="rowacts">
            <button type="submit" className="primary">{editando ? 'Salvar alterações' : cartao ? 'Salvar cartão' : 'Salvar conta'}</button>
            {editando && <button type="button" onClick={() => { setF(vazio(f.tipo, hoje)); setEditando(null); c.limpar() }}>Cancelar edição</button>}
          </p>
          <Aviso info={nota} />
        </form>
      </section>
      {lista.length > 0 && (
        <section className="card2">
          <h2>Cadastrados ({lista.length})</h2>
          <Tabela chave={(x) => x.id} linhas={lista} colunas={[
            { titulo: 'Nome', cel: (x) => nomeContaFin(x) }, { titulo: 'Tipo', cel: (x) => (x.tipo === 'cartao' ? 'Cartão' : 'Conta') },
            { titulo: 'De quem', cel: (x) => donoTexto(x.dono, socios) }, { titulo: 'Situação', cel: (x) => (x.ativa ? 'Em uso' : 'Parado') },
          ]} acoes={(x) => <>
            <Acao icone="editar" label={`Editar ${nomeContaFin(x)}`} onClick={() => editar(x)} />
            {emUso(x.id) ? <span className="note">em uso</span> : <BotaoExcluir nome={nomeContaFin(x)} onConfirm={() => onRemove(x.id)} />}
          </>} />
          <p className="note">Conta ou cartão já usado não pode ser excluído, para não perder o histórico. Edite e desmarque "Em uso".</p>
        </section>
      )}
    </>
  )
}
