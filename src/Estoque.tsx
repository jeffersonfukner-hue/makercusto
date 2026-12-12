import { Acao } from './Icones'
import { CampoLista } from './CampoLista'
import { Aviso } from './Aviso'
import { AJUDA } from './ajuda'
import { useMemo } from 'react'
import { Fld } from './Campos'
import { AcoesFicha, Ficha, FormComLista, ListaLateral, TituloLista, useFormLista } from './FormLista'
import type { Sinal as SinalFicha } from './FichaBase'
import { canonical } from './domain/catalogo'
import type { Supplier, SupplierDraft } from './domain/supplier'
import { faltasSupply, isLow, stockValueCents, withQty, type Supply, type SupplyDraft } from './domain/supply'
import { centavosTexto, money } from './format'
import { ListaFaltas } from './Pendencias'
import { Numeros } from './Numeros'

type Form = { name: string; category: string; supplier: string; qty: string; min: string; cost: string }
const empty = (): Form => ({ name: '', category: '', supplier: '', qty: '0', min: '0', cost: '' })
const toCents = (s: string) => Math.round(Number(s.replace(',', '.')) * 100)

export function Estoque({ list, suppliers, onAdd, onUpdate, onRemove, msg }: {
  list: Supply[]; suppliers: Supplier[]; onAddSupplier?: (d: SupplierDraft) => Promise<void>; onAdd: (d: SupplyDraft) => Promise<void>; onUpdate: (s: Supply) => Promise<void>
  onRemove: (id: string) => void; msg: string
}) {
  const supplierOpts = useMemo(() => suppliers.map((s) => s.name), [suppliers])
  const draft = (f: Form): SupplyDraft => ({ name: f.name, category: f.category, supplier: canonical(supplierOpts, f.supplier), qty: f.qty.trim() === '' ? NaN : Number(f.qty), min: f.min.trim() === '' ? NaN : Number(f.min), costCents: f.cost.trim() === '' ? NaN : toCents(f.cost) })
  const fl = useFormLista<Form, Supply>({ itens: list, vazio: empty, faltas: (f) => faltasSupply(draft(f)), prefixo: 'estoque',
    paraForm: (s) => ({ name: s.name, category: s.category, supplier: s.supplier, qty: String(s.qty), min: String(s.min), cost: centavosTexto(s.costCents) }),
    gravar: (f, id) => (id ? onUpdate({ id, ...draft(f) }) : onAdd(draft(f))),
    depoisDeNovo: (f) => ({ ...empty(), category: f.category, supplier: f.supplier }) })
  const { f, setF, c } = fl
  const low = list.filter(isLow)
  const botoesQtd = (s: Supply) => <>
    <Acao icone="menos" label={`Tirar 1 de ${s.name}`} disabled={s.qty <= 0} onClick={() => void onUpdate(withQty(s, s.qty - 1))} />
    <Acao icone="mais" label={`Colocar 1 em ${s.name}`} onClick={() => void onUpdate(withQty(s, s.qty + 1))} />
    <button type="button" className="acao txt" aria-label={`Colocar 10 em ${s.name}`} title="Colocar 10" onClick={() => void onUpdate(withQty(s, s.qty + 10))}>+10</button>
  </>
  const ficha = (s: Supply) => (
    <Ficha id={fl.fichaId} titulo={s.name} sub={[s.category, s.supplier].filter(Boolean).join(' · ') || undefined} selo={isLow(s) ? 'Estoque baixo' : 'Em estoque'}
      resumo={[
        { rotulo: 'Em estoque', valor: s.qty, sub: `avisa com ${s.min}`, sinal: (isLow(s) ? 'ruim' : 'bom') as SinalFicha },
        { rotulo: 'Custo de cada', valor: money(s.costCents) },
        { rotulo: 'Valor parado', valor: money(s.qty * s.costCents), sub: 'quantidade × custo' },
      ]}
      linhas={[
      { rotulo: 'Mudar a quantidade', valor: <span className="rowacts inline">{botoesQtd(s)}</span> },
    ]} acoes={<AcoesFicha nome={s.name} onEditar={() => fl.editar(s)} onExcluir={() => { onRemove(s.id); fl.fechar() }} onNovo={fl.novo} novoLabel="Novo item" />}>
      <p className="note">A baixa automática acontece ao registrar uma produção no Painel: os itens comprados do produto saem daqui (pelo mesmo nome).</p>
    </Ficha>
  )
  return (
    <>
      <Numeros itens={[{ valor: money(stockValueCents(list)), rotulo: 'valor parado' }, { valor: String(list.length), rotulo: 'itens' }, { valor: String(low.length), rotulo: 'estoque baixo', ruim: low.length > 0 }]} />
      {low.length > 0 && <p className="loss" role="status"><strong>Estoque baixo:</strong> {low.map((s) => `${s.name} (${s.qty})`).join(', ')}</p>}
      <FormComLista janela={fl.troca.janela} form={fl.aberto ? ficha(fl.aberto) : (
        <section className="card2" id={fl.formId} tabIndex={-1}>
          <h2>{fl.editando ? 'Editar item' : 'Novo item'}</h2>
          {!fl.editando && <p className="note">Comprou insumos? Lance em <a href="#/financeiro">Financeiro &gt; Compras</a>: a quantidade e o preço entram aqui sozinhos. Use este cadastro para o que você já tinha (chaveiros, copos de alumínio, LEDs, ímãs).</p>}
          <form onSubmit={(e) => { e.preventDefault(); void fl.salvar() }} noValidate>
            <div className="pair">
              <Fld id={c.id('name')} missing={c.falta('name')} label="Nome" info={AJUDA.nomeItem} mode="text" value={f.name} onChange={(v) => setF({ ...f, name: v })} placeholder="Ex.: Copo de alumínio" />
              <CampoLista tipo="categoriaEstoque" id={c.id('category')} missing={c.falta('category')} opcional info={AJUDA.categoria} value={f.category} onChange={(v) => setF({ ...f, category: v })} />
            </div>
            <CampoLista tipo="fornecedor" id={c.id('supplier')} opcional info={AJUDA.fornecedor} value={f.supplier} onChange={(v) => setF({ ...f, supplier: v })} />
            <div className="trio">
              <Fld id={c.id('cost')} missing={c.falta('cost')} label="Custo de cada" info={AJUDA.custoUnidade} unit="R$" value={f.cost} onChange={(v) => setF({ ...f, cost: v })} />
              <Fld id={c.id('qty')} missing={c.falta('qty')} label="Quantidade agora" info={AJUDA.qtdAgora} mode="numeric" unit="un" value={f.qty} onChange={(v) => setF({ ...f, qty: v })} />
              <Fld id={c.id('min')} missing={c.falta('min')} label="Avisar em" info={AJUDA.minimo} mode="numeric" unit="un" value={f.min} onChange={(v) => setF({ ...f, min: v })} />
            </div>
            <ListaFaltas faltas={c.mostrar} prefixo="estoque" />
            <p className="rowacts">
              <button type="submit" className="primary">{fl.editando ? 'Salvar alterações' : 'Salvar item'}</button>
              {fl.editando && <button type="button" onClick={fl.cancelar}>Cancelar edição</button>}
            </p>
            <Aviso info={fl.nota} />
          </form>
        </section>
      )} lista={
        <section className="card2">
          <TituloLista titulo="Meus insumos" n={list.length} />
          <Aviso erro={msg} info={fl.aberto ? fl.nota : ''} />
          {!list.length ? <p className="note">Nenhum item cadastrado.</p> : (
            <ListaLateral ativo={fl.modo.tipo === 'novo' ? null : fl.modo.id} destaque={fl.dest.destaque} onAbrir={fl.abrir} rotulo={(x) => `Abrir ${list.find((s) => s.id === x.id)?.name}`}
              itens={list.map((s) => ({ id: s.id, titulo: s.name, sub: [s.category, s.supplier].filter(Boolean).join(' · ') || undefined,
                valor: <span className={isLow(s) ? 'loss' : undefined}>{s.qty} un</span>, nota: `${money(s.costCents)} cada${isLow(s) ? ' · baixo' : ''}` }))} />
          )}
        </section>
      } />
    </>
  )
}
