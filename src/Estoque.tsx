import { Acao } from './Icones'
import { Aviso } from './Aviso'
import { Tabela } from './Tabela'
import { BotaoExcluir } from './Janela'
import { AJUDA } from './ajuda'
import { useMemo, useState } from 'react'
import { Combo, Fld, Label, QuickAdd } from './Campos'
import { canonical } from './domain/catalogo'
import { supplierVazio, type Supplier, type SupplierDraft } from './domain/supplier'
import { foldText, titleCase } from './domain/texto'
import { faltasSupply, isLow, stockValueCents, withQty, type Supply, type SupplyDraft } from './domain/supply'
import { money } from './format'
import { ListaFaltas, useConferir } from './Pendencias'

const empty = () => ({ name: '', category: '', supplier: '', qty: '0', min: '0', cost: '' })
const toCents = (s: string) => Math.round(Number(s.replace(',', '.')) * 100)

export function Estoque({ list, suppliers, onAdd, onUpdate, onRemove, onAddSupplier, msg }: {
  list: Supply[]; suppliers: Supplier[]; onAddSupplier?: (d: SupplierDraft) => Promise<void>; onAdd: (d: SupplyDraft) => Promise<void>; onUpdate: (s: Supply) => Promise<void>
  onRemove: (id: string) => void; msg: string
}) {
  const [f, setF] = useState(empty)
  const [note, setNote] = useState('')
  const [modal, setModal] = useState<string | null>(null)
  const supplierOpts = useMemo(() => suppliers.map((s) => s.name), [suppliers])
  const set = (k: keyof ReturnType<typeof empty>) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const draft = (): SupplyDraft => ({ name: f.name, category: f.category, supplier: canonical(supplierOpts, f.supplier), qty: f.qty.trim() === '' ? NaN : Number(f.qty), min: f.min.trim() === '' ? NaN : Number(f.min), costCents: f.cost.trim() === '' ? NaN : toCents(f.cost) })
  const c = useConferir(faltasSupply(draft()), 'estoque')
  const save = async () => {
    if (!c.conferir()) { setNote(''); return }
    try {
      await onAdd(draft())
      setF({ ...empty(), category: f.category, supplier: f.supplier }); setNote('Salvo.'); c.limpar()
    } catch (e) { setNote((e as Error).message) }
  }
  const low = list.filter(isLow)
  return (
    <div className="dash">
      <section className="card">
        <h2>Novo item</h2>
        <p className="note">Comprou insumos? Lance em <a href="#/financeiro">Financeiro &gt; Compras</a>: a quantidade e o preço entram aqui sozinhos. Use este cadastro para o que você já tinha.</p>
        <p className="note">Insumos que você compra pronto para montar o produto: chaveiros, copos de alumínio, LEDs, velas artificiais, ímãs.</p>
        <form onSubmit={(e) => { e.preventDefault(); void save() }} noValidate>
          <div className="pair">
            <Fld id={c.id('name')} missing={c.falta('name')} label="Nome" info={AJUDA.nomeItem} mode="text" value={f.name} onChange={(v) => setF({ ...f, name: v })} placeholder="Ex.: Copo de alumínio" />
            <Fld id={c.id('category')} missing={c.falta('category')} label="Categoria (opcional)" info={AJUDA.categoria} mode="text" value={f.category} onChange={(v) => setF({ ...f, category: v })} placeholder="Ex.: Canecas" />
          </div>
          <div className="field">
            <Label htmlFor={c.id('supplier')} info={AJUDA.fornecedor} plus={onAddSupplier ? { label: 'Cadastrar novo fornecedor', onClick: () => setModal('') } : undefined}>Fornecedor (opcional)</Label>
            <Combo id={c.id('supplier')} value={f.supplier} onChange={(v) => setF({ ...f, supplier: v })} options={supplierOpts} onCreate={onAddSupplier ? (t) => setModal(t) : undefined} />
          </div>
          <div className="trio">
            <Fld id={c.id('cost')} missing={c.falta('cost')} label="Custo de cada" info={AJUDA.custoUnidade} unit="R$" value={f.cost} onChange={(v) => setF({ ...f, cost: v })} />
            <Fld id={c.id('qty')} missing={c.falta('qty')} label="Quantidade agora" info={AJUDA.qtdAgora} mode="numeric" unit="un" value={f.qty} onChange={(v) => setF({ ...f, qty: v })} />
            <Fld id={c.id('min')} missing={c.falta('min')} label="Avisar em" info={AJUDA.minimo} mode="numeric" unit="un" value={f.min} onChange={(v) => setF({ ...f, min: v })} />
          </div>
          <ListaFaltas faltas={c.mostrar} prefixo="estoque" />
          <p><button type="submit" className="primary">Salvar item</button></p>
          <Aviso info={note} />
        </form>
      </section>
      <section className="card">
        <h2>Resumo</h2>
        <p className="big">{money(stockValueCents(list))}</p>
        <p className="note">Valor parado em insumos ({list.length} itens).</p>
        {low.length > 0 && (
          <p className="loss" role="status"><strong>Estoque baixo:</strong> {low.map((s) => `${s.name} (${s.qty})`).join(', ')}</p>
        )}
      </section>
      <section className="card wide">
        <h2>Meus insumos</h2>
        <Aviso erro={msg} />
        {!list.length ? <p className="note">Nenhum item cadastrado.</p> : (
          <Tabela chave={(s) => s.id} linhas={list} colunas={[
            { titulo: 'Item', cel: (s) => s.name }, { titulo: 'Categoria', cel: (s) => s.category || '-' }, { titulo: 'Fornecedor', cel: (s) => s.supplier || '-' },
            { titulo: 'Custo', cel: (s) => money(s.costCents) },
            { titulo: 'Estoque', cel: (s) => <><strong>{s.qty}</strong>{isLow(s) ? ' (baixo)' : ''}</>, cls: (s) => (isLow(s) ? 'loss' : undefined) }]}
            acoes={(s) => <>
              <Acao icone="menos" label={`Tirar 1 de ${s.name}`} disabled={s.qty <= 0} onClick={() => void onUpdate(withQty(s, s.qty - 1))} />
              <Acao icone="mais" label={`Colocar 1 em ${s.name}`} onClick={() => void onUpdate(withQty(s, s.qty + 1))} />
              <button type="button" className="acao txt" aria-label={`Colocar 10 em ${s.name}`} title="Colocar 10" onClick={() => void onUpdate(withQty(s, s.qty + 10))}>+10</button>
              <BotaoExcluir nome={s.name} onConfirm={() => onRemove(s.id)} />
            </>} />
        )}
        <p className="note">Entrada e saída são feitas aqui, na mão. A baixa automática acontece ao registrar uma produção no Painel: os itens comprados do produto saem daqui (pelo mesmo nome).</p>
      </section>
      {modal !== null && onAddSupplier && <QuickAdd title="Novo fornecedor" label="Nome do fornecedor" placeholder="Ex.: Masterprint" initial={modal}
        onSave={async (n) => {
          const existing = supplierOpts.find((o) => foldText(o) === foldText(n))
          if (!existing) await onAddSupplier({ ...supplierVazio(), name: titleCase(n) })
          setF({ ...f, supplier: existing ?? titleCase(n) })
        }} onClose={() => setModal(null)} />}
    </div>
  )
}
