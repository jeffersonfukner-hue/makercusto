import { Aviso } from './Aviso'
import { ListaItens } from './ListaItens'
import { AJUDA } from './ajuda'
import { Fld } from './Campos'
import { useState } from 'react'
import { faltasSupplier, type Supplier, type SupplierDraft } from './domain/supplier'
import { ListaFaltas, useConferir } from './Pendencias'

const empty = () => ({ name: '', contact: '', site: '', notes: '' })

export function Fornecedores({ list, onAdd, onRemove, msg }: {
  list: Supplier[]; onAdd: (d: SupplierDraft) => Promise<void>; onRemove: (id: string) => void; msg: string
}) {
  const [f, setF] = useState(empty)
  const [note, setNote] = useState('')
  const set = (k: keyof ReturnType<typeof empty>) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const c = useConferir(faltasSupplier(f), 'forn')
  const save = async () => {
    if (!c.conferir()) { setNote(''); return }
    try { await onAdd(f); setF(empty()); setNote('Salvo.') } catch (e) { setNote((e as Error).message) }
  }
  const link = (s: string) => (/^https?:\/\//i.test(s) ? s : `https://${s}`)
  return (
    <div className="dash">
      <section className="card">
        <h2>Novo fornecedor</h2>
        <form onSubmit={(e) => { e.preventDefault(); void save() }} noValidate>
          <div className="pair">
            <Fld id={c.id('name')} missing={c.falta('name')} label="Nome" info={AJUDA.nomeFornecedor} mode="text" value={f.name} onChange={(v) => setF({ ...f, name: v })} placeholder="Ex.: Masterprint" />
            <Fld id={c.id('contact')} missing={c.falta('contact')} label="Contato (opcional)" info={AJUDA.contato} mode="text" value={f.contact} onChange={(v) => setF({ ...f, contact: v })} placeholder="WhatsApp, e-mail ou telefone" />
            <Fld id={c.id('site')} missing={c.falta('site')} label="Site (opcional)" info={AJUDA.site} mode="text" value={f.site} onChange={(v) => setF({ ...f, site: v })} placeholder="exemplo.com.br" />
            <Fld id={c.id('notes')} missing={c.falta('notes')} label="Observações (opcional)" info={AJUDA.obs} mode="text" value={f.notes} onChange={(v) => setF({ ...f, notes: v })} placeholder="Prazo, frete, condições" />
          </div>
          <ListaFaltas faltas={c.mostrar} prefixo="forn" />
          <p><button type="submit" className="primary">Salvar fornecedor</button></p>
          <Aviso info={note} />
        </form>
      </section>
      <ListaItens titulo="Meus fornecedores" msg={msg} onRemove={onRemove} vazio="Nenhum fornecedor cadastrado. Eles aparecem como sugestão ao cadastrar filamentos e itens de estoque."
        itens={list.map((s) => ({ id: s.id, nome: s.name, detalhe: <>{[s.contact, s.notes].filter(Boolean).join(' · ') || 'sem detalhes'}{s.site && <> · <a href={link(s.site)} target="_blank" rel="noopener noreferrer">site</a></>}</> }))} />
    </div>
  )
}
