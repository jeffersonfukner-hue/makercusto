import { Aviso } from './Aviso'
import { ListaItens } from './ListaItens'
import { AJUDA } from './ajuda'
import { Fld } from './Campos'
import { useState } from 'react'
import { Acao, AcaoLink } from './Icones'
import { CamposEmpresa } from './CamposCadastro'
import { faltasSupplier, supplierVazio, type Supplier, type SupplierDraft } from './domain/supplier'
import { linkWhatsApp } from './domain/clientes'
import { linkMapa, resumoEndereco } from './domain/endereco'
import { ListaFaltas, useConferir } from './Pendencias'

/** Fornecedores: cadastro completo (CPF ou CNPJ, responsável, contato e endereço). No "+" das outras telas, só o nome. */
export function Fornecedores({ list, onAdd, onUpdate, onRemove, msg }: {
  list: Supplier[]; onAdd: (d: SupplierDraft) => Promise<void>; onUpdate: (s: Supplier) => Promise<void>; onRemove: (id: string) => void; msg: string
}) {
  const [f, setF] = useState<SupplierDraft>(supplierVazio)
  const [editando, setEditando] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const c = useConferir(faltasSupplier(f), 'forn')
  const save = async () => {
    if (!c.conferir()) { setNote(''); return }
    try {
      if (editando) await onUpdate({ id: editando, ...f }); else await onAdd(f)
      setF(supplierVazio()); setEditando(null); setNote('Salvo.')
    } catch (e) { setNote((e as Error).message) }
  }
  const editar = (x: Supplier) => {
    const { id, ...d } = x
    setF(d); setEditando(id); setNote(''); c.limpar()
    window.setTimeout(() => document.getElementById(c.id('name'))?.focus(), 50)
  }
  const link = (s: string) => (/^https?:\/\//i.test(s) ? s : `https://${s}`)
  return (
    <div className="dash">
      <section className="card">
        <h2>{editando ? 'Editar fornecedor' : 'Novo fornecedor'}</h2>
        <form onSubmit={(e) => { e.preventDefault(); void save() }} noValidate>
          <div className="pair">
            <Fld id={c.id('name')} missing={c.falta('name')} label="Nome" info={AJUDA.nomeFornecedor} mode="text" value={f.name} onChange={(v) => setF({ ...f, name: v })} placeholder="Ex.: Masterprint" />
            <Fld id={c.id('site')} missing={c.falta('site')} label="Site (opcional)" info={AJUDA.site} mode="text" value={f.site} onChange={(v) => setF({ ...f, site: v })} placeholder="exemplo.com.br" />
          </div>
          <Fld id={c.id('notes')} missing={c.falta('notes')} label="Observações (opcional)" info={AJUDA.obs} mode="text" value={f.notes} onChange={(v) => setF({ ...f, notes: v })} placeholder="Prazo, frete, condições" />
          <CamposEmpresa valor={f.dados} onChange={(d) => setF({ ...f, dados: d })} conf={c} />
          <ListaFaltas faltas={c.mostrar} prefixo="forn" />
          <p className="rowacts">
            <button type="submit" className="primary">{editando ? 'Salvar alterações' : 'Salvar fornecedor'}</button>
            {editando && <button type="button" onClick={() => { setF(supplierVazio()); setEditando(null); c.limpar() }}>Cancelar edição</button>}
          </p>
          <Aviso info={note} />
        </form>
      </section>
      <ListaItens titulo={`Meus fornecedores (${list.length})`} msg={msg} onRemove={onRemove} vazio="Nenhum fornecedor cadastrado. Eles aparecem como sugestão ao cadastrar filamentos e itens de estoque."
        acoes={(id) => {
          const x = list.find((y) => y.id === id)!
          const wa = linkWhatsApp(x.dados.telefone)
          const mapa = linkMapa(x.dados.endereco)
          return <>{wa && <AcaoLink icone="mensagem" label={`WhatsApp de ${x.name}`} href={wa} />}{mapa && <AcaoLink icone="mapa" label={`Endereço de ${x.name} no mapa`} href={mapa} />}<Acao icone="editar" label={`Editar ${x.name}`} onClick={() => editar(x)} /></>
        }}
        itens={list.map((s) => {
          const d = s.dados
          const linha = [d.documento, d.responsavel, d.telefone, d.email, resumoEndereco(d.endereco), s.notes].filter(Boolean).join(' · ')
          return { id: s.id, nome: s.name, detalhe: <>{linha || 'sem detalhes'}{s.site && <> · <a href={link(s.site)} target="_blank" rel="noopener noreferrer">site</a></>}</> }
        })} />
    </div>
  )
}
