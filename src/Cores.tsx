import { Aviso } from './Aviso'
import { ListaItens } from './ListaItens'
import { AJUDA } from './ajuda'
import { Fld } from './Campos'
import { useState } from 'react'
import { COLORS } from './domain/catalogo'
import { faltasColor, type Color, type ColorDraft } from './domain/marca'
import { ListaFaltas, useConferir } from './Pendencias'

export function Cores({ list, onAdd, onRemove, msg }: { list: Color[]; onAdd: (d: ColorDraft) => Promise<void>; onRemove: (id: string) => void; msg: string }) {
  const [name, setName] = useState('')
  const [note, setNote] = useState('')
  const c = useConferir(faltasColor({ name }), 'cor')
  const save = async () => {
    if (!c.conferir()) { setNote(''); return }
    try { await onAdd({ name }); setName(''); setNote('Salvo.') } catch (e) { setNote((e as Error).message) }
  }
  return (
    <div className="dash">
      <section className="card">
        <h2>Nova cor</h2>
        <form onSubmit={(e) => { e.preventDefault(); void save() }} noValidate>
          <Fld id={c.id('name')} missing={c.falta('name')} label="Nome" info={AJUDA.nomeCor} mode="text" value={name} onChange={setName} placeholder="Ex.: Azul Bebê" maxLength={30} />
          <ListaFaltas faltas={c.mostrar} prefixo="cor" />
          <p><button type="submit" className="primary">Salvar cor</button></p>
          <Aviso info={note} />
        </form>
      </section>
      <ListaItens titulo="Minhas cores" msg={msg} onRemove={onRemove} itens={list.map((c) => ({ id: c.id, nome: c.name }))}
        vazio={`Nenhuma cor sua ainda. A lista de sugestões tem ${COLORS.length} cores e acabamentos, incluindo dual color e silk. Cadastre aqui só as que não estão nela.`} />
    </div>
  )
}
