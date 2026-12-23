// Financeiro > Bancos e cartões (Pro): contas e cartões da empresa e dos sócios, saldo de cada conta e conferência com o banco.
// Regras em domain/contasFin.ts. Do cartão só ficam banco, bandeira e os 4 últimos números.
import { useState } from 'react'
import { Aviso } from './Aviso'
import { Combo, DateParts, Fld, Label, QuickForm, Segmentos } from './Campos'
import { ICONES } from './Icones'
import type { Sinal } from './FichaBase'
import { AcoesFicha, Ficha, FormComLista, ListaLateral, TituloLista, useFormLista } from './FormLista'
import { ListaFaltas } from './Pendencias'
import { Tabela } from './Tabela'
import { AJUDA } from './ajuda'
import { BANCOS, BANDEIRAS, codigoDoBanco, contaFinVazia, faltasContaFin, movimentosConta, nomeContaFin, saldoConta, type ContaFin, type ContaFinDraft, type TipoContaFin } from './domain/contasFin'
import { mergeOptions } from './domain/catalogo'
import type { Compra } from './domain/compras'
import type { Lancamento, ParcelaAPagar } from './domain/financeiro'
import type { Pedido } from './domain/pedidos'
import type { Socio } from './domain/socios'
import { centavosTexto, diaBR, money, paraCentavos } from './format'

type Form = { tipo: TipoContaFin; nome: string; banco: string; dono: string; bandeira: string; final: string; fechamento: string; vencimento: string; saldo: string; negativo: boolean; saldoDesde: string; bancoCodigo: string; agencia: string; numero: string; ativa: boolean }
const vazio = (tipo: TipoContaFin, hoje: string): Form => ({ tipo, nome: '', banco: '', dono: '', bandeira: '', final: '', fechamento: '', vencimento: '', saldo: '', negativo: false, saldoDesde: hoje, bancoCodigo: '', agencia: '', numero: '', ativa: true })
const dia = (s: string) => (s.trim() === '' ? 0 : Number(s))
const paraDraft = (f: Form): ContaFinDraft => {
  const v = paraCentavos(f.saldo.replace('-', ''), 0)
  return { ...contaFinVazia(f.tipo), nome: f.nome, banco: f.banco, dono: f.dono, bandeira: f.bandeira, final: f.final, fechamento: dia(f.fechamento), vencimento: dia(f.vencimento),
    saldoInicialCents: f.negativo ? -v : v, saldoDesde: f.saldoDesde, bancoCodigo: f.bancoCodigo, agencia: f.agencia, numero: f.numero, ativa: f.ativa }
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
  const [conferindo, setConferindo] = useState<ContaFin | null>(null)
  const [conferida, setConferida] = useState('')
  const fl = useFormLista<Form, ContaFin>({ itens: lista, vazio: () => vazio('conta', hoje), faltas: (x) => faltasContaFin(paraDraft(x)), prefixo: 'contafin',
    paraForm: (x) => ({ tipo: x.tipo, nome: x.nome, banco: x.banco, dono: x.dono, bandeira: x.bandeira, final: x.final, fechamento: x.fechamento ? String(x.fechamento) : '', vencimento: x.vencimento ? String(x.vencimento) : '',
      saldo: centavosTexto(Math.abs(x.saldoInicialCents)), negativo: x.saldoInicialCents < 0, saldoDesde: x.saldoDesde || hoje, bancoCodigo: x.bancoCodigo, agencia: x.agencia, numero: x.numero, ativa: x.ativa }),
    gravar: (x, id) => (id ? onUpdate({ id, ...paraDraft(x) }) : onAdd(paraDraft(x))), depoisDeNovo: (x) => vazio(x.tipo, hoje) })
  const { f, setF, c, editando, nota } = fl
  const set = (p: Partial<Form>) => setF({ ...f, ...p })
  const cartao = f.tipo === 'cartao'
  // Conta ou cartão já usado em compra, lançamento ou pedido não pode ser excluído (só desativado), para não perder o histórico.
  const emUso = (id: string) => lancs.some((l) => l.contaFinId === id || l.pagoComId === id) || pedidos.some((p) => p.contaFinId === id) || compras.some((x) => x.contaFinId === id)
  const doCartao = (id: string) => faturas.filter((p) => p.cartaoId === id)
  const bancos = mergeOptions(BANCOS, lista.map((x) => x.banco))
  const ordenada = [...lista.filter((x) => x.tipo === 'conta'), ...lista.filter((x) => x.tipo === 'cartao')]
  const ficha = (x: ContaFin) => {
    const ehCartao = x.tipo === 'cartao'
    const saldo = saldoConta(x, lancs, pedidos)
    const movs = ehCartao ? [] : movimentosConta(x, lancs, pedidos)
    const prox = doCartao(x.id)[0]
    return (
      <Ficha id={fl.fichaId} titulo={`${nomeContaFin(x)}${x.ativa ? '' : ' (parado)'}`} sub={donoTexto(x.dono, socios)} selo={ehCartao ? 'Cartão de crédito' : 'Conta no banco'}
        resumo={ehCartao
          ? [{ rotulo: 'Próxima fatura', valor: prox ? money(prox.valor) : 'nada', sub: prox ? `vence ${diaBR(prox.vence)}` : x.dono ? 'paga pelo sócio' : 'nada em aberto', sinal: (prox?.atrasada ? 'ruim' : '') as Sinal },
            { rotulo: 'Fecha e vence', valor: x.fechamento ? `dia ${x.fechamento} / ${x.vencimento}` : 'não informado' }]
          : [{ rotulo: 'Saldo hoje', valor: sinal(saldo), sub: `começou com ${sinal(x.saldoInicialCents)} em ${diaBR(x.saldoDesde)}`, sinal: (saldo < 0 ? 'ruim' : 'bom') as Sinal },
            { rotulo: 'Movimentos', valor: movs.length, sub: 'desde o saldo inicial' }]}
        linhas={[
        { rotulo: 'Banco, agência e conta', valor: !ehCartao && x.numero ? [x.bancoCodigo, x.agencia, x.numero].filter(Boolean).join(' · ') : '' },
      ]} acoes={<>
        {!ehCartao && <button type="button" onClick={() => { setConferida(''); setConferindo(x) }}>{ICONES.dinheiro}<span>Conferir com o banco</span></button>}
        <AcoesFicha nome={nomeContaFin(x)} onEditar={() => fl.editar(x)} onExcluir={emUso(x.id) ? undefined : () => { onRemove(x.id); fl.fechar() }} onNovo={fl.novo} novoLabel="Nova conta ou cartão" />
      </>}>
        <Aviso info={conferida} />
        {emUso(x.id) && <p className="note">Já foi usado, então não pode ser excluído (para não perder o histórico). Para parar de usar, edite e desmarque "Em uso".</p>}
        {ehCartao && <p className="note">As faturas da empresa aparecem em Contas, com o "Paguei a fatura". Compras no cartão de um sócio entram como pagas por ele (e a devolver, se for o caso).</p>}
        {!ehCartao && <>
          <h3>Movimentos desde {diaBR(x.saldoDesde)}</h3>
          <p className="note">Saldo em {diaBR(x.saldoDesde)}: <strong>{sinal(x.saldoInicialCents)}</strong>.</p>
          {movs.length ? (
            <Tabela chave={(m) => `${m.data}-${m.descricao}-${m.valor}`} linhas={movs} colunas={[
              { titulo: 'Data', cel: (m) => diaBR(m.data) }, { titulo: 'O que foi', cel: (m) => m.descricao },
              { titulo: 'Valor', cel: (m) => sinal(m.valor), cls: (m) => (m.valor < 0 ? 'num loss' : 'num') },
            ]} />
          ) : <p className="note">Nenhum movimento ainda. Escolha esta conta em "Pago com" nas compras e lançamentos e em "Recebido na conta" nos pedidos.</p>}
        </>}
      </Ficha>
    )
  }
  return (
    <>
      <FormComLista janela={fl.troca.janela} form={fl.aberto ? ficha(fl.aberto) : (
      <section className="card2" id={fl.formId} tabIndex={-1}>
        <h2>{editando ? 'Editar conta ou cartão' : 'Nova conta ou cartão'}</h2>
        <form onSubmit={(e) => { e.preventDefault(); void fl.salvar() }} noValidate>
          {!editando && (
            <fieldset className="startpref"><legend>O que é</legend>
              <label><input type="radio" name="tipocontafin" checked={!cartao} onChange={() => set({ tipo: 'conta' })} /> Conta no banco</label>
              <label><input type="radio" name="tipocontafin" checked={cartao} onChange={() => set({ tipo: 'cartao' })} /> Cartão de crédito</label>
            </fieldset>
          )}
          <div className="pair">
            <div className="field">
              <Label htmlFor={c.id('banco')}>Banco</Label>
              <Combo id={c.id('banco')} missing={c.falta('banco')} value={f.banco} onChange={(v) => set({ banco: v, bancoCodigo: !f.bancoCodigo || f.bancoCodigo === codigoDoBanco(f.banco) ? codigoDoBanco(v) : f.bancoCodigo })} options={bancos} placeholder="Ex.: Nubank" />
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
              {/* Positivo/negativo em botões claros (06/12/2026: a caixinha marcava sem querer e a conta nasceu negativa) */}
              <Segmentos legend="O saldo estava" value={f.negativo ? 'neg' : 'pos'} options={[{ value: 'pos', label: 'Positivo' }, { value: 'neg', label: 'Negativo (cheque especial)' }]}
                onChange={(v) => set({ negativo: v === 'neg' })} />
              <div className="trio">
                <Fld id={c.id('bancoCodigo')} missing={c.falta('bancoCodigo')} label="Código do banco" info={AJUDA.dadosExtrato} mode="numeric" value={f.bancoCodigo} onChange={(v) => set({ bancoCodigo: v.replace(/\D/g, '').slice(0, 5) })} placeholder="Ex.: 260" />
                <Fld id={c.id('agencia')} missing={c.falta('agencia')} label="Agência" mode="text" value={f.agencia} onChange={(v) => set({ agencia: v.slice(0, 12) })} placeholder="Ex.: 0001" />
                <Fld id={c.id('numero')} missing={c.falta('numero')} label="Conta com dígito" mode="text" value={f.numero} onChange={(v) => set({ numero: v.slice(0, 20) })} placeholder="Ex.: 12345678-9" />
              </div>
            </>
          )}
          <Fld caixa id={c.id('nome')} missing={c.falta('nome')} label="Apelido (opcional)" mode="text" value={f.nome} onChange={(v) => set({ nome: v })} placeholder={cartao ? 'Ex.: Cartão do Jeff' : 'Ex.: Conta PJ'} maxLength={40} />
          {editando && <label className="check"><input type="checkbox" checked={f.ativa} onChange={(e) => set({ ativa: e.target.checked })} /> Em uso (desmarque para não aparecer mais nas escolhas)</label>}
          <ListaFaltas faltas={c.mostrar} prefixo="contafin" />
          <p className="rowacts">
            <button type="submit" className="primary">{editando ? 'Salvar alterações' : cartao ? 'Salvar cartão' : 'Salvar conta'}</button>
            {editando && <button type="button" onClick={fl.cancelar}>Cancelar edição</button>}
          </p>
          <Aviso info={nota} />
        </form>
      </section>
      )} lista={
        <section className="card2">
          <TituloLista titulo="Contas e cartões" n={lista.length} />
          {fl.aberto && <Aviso info={nota} />}
          {!lista.length ? <p className="note">Nenhuma conta ou cartão ainda. Cadastre a conta da empresa com o saldo de um dia (o app acompanha o saldo a partir dele) e os cartões da empresa e dos sócios.</p> : (
            <ListaLateral ativo={fl.modo.tipo === 'novo' ? null : fl.modo.id} destaque={fl.dest.destaque} onAbrir={fl.abrir} rotulo={(x) => `Abrir ${nomeContaFin(lista.find((k) => k.id === x.id)!)}`}
              itens={ordenada.map((x) => {
                if (x.tipo === 'cartao') { const p = doCartao(x.id)[0]; return { id: x.id, titulo: `${nomeContaFin(x)}${x.ativa ? '' : ' (parado)'}`, sub: `Cartão · ${donoTexto(x.dono, socios)}`, valor: p ? money(p.valor) : undefined, nota: p ? `fatura ${diaBR(p.vence)}` : undefined } }
                const sd = saldoConta(x, lancs, pedidos)
                return { id: x.id, titulo: `${nomeContaFin(x)}${x.ativa ? '' : ' (parada)'}`, sub: `Conta · ${donoTexto(x.dono, socios)}`, valor: <span className={sd < 0 ? 'loss' : undefined}>{sinal(sd)}</span>, nota: 'saldo hoje' }
              })} />
          )}
        </section>
      } />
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
    </>
  )
}
