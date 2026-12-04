import { Aviso } from './Aviso'
import { ListaItens, ListaPronta, copiarParaCampo } from './ListaItens'
import { AJUDA } from './ajuda'
import { Fld } from './Campos'
import { useState } from 'react'
import { COLORS } from './domain/catalogo'
import { faltasColor, faltasMaterial, type Color, type ColorDraft, type Material, type MaterialDraft } from './domain/marca'
import { MATERIALS } from './domain/filament'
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
      <ListaPronta titulo="Cores do app" itens={COLORS} info={AJUDA.listaPronta} onCopiar={(n) => { setName(n); c.limpar(); copiarParaCampo(c.id('name')) }} />
    </div>
  )
}

/** Tipos de filamento da pessoa (além da lista pronta: PLA, PETG, ABS...). Mesma tela das cores. */
export function TiposFilamento({ list, onAdd, onRemove, msg }: { list: Material[]; onAdd: (d: MaterialDraft) => Promise<void>; onRemove: (id: string) => void; msg: string }) {
  const [name, setName] = useState('')
  const [note, setNote] = useState('')
  const c = useConferir(faltasMaterial({ name }), 'material')
  const save = async () => {
    if (!c.conferir()) { setNote(''); return }
    try { await onAdd({ name }); setName(''); setNote('Salvo.') } catch (e) { setNote((e as Error).message) }
  }
  return (
    <div className="dash">
      <section className="card">
        <h2>Novo tipo de filamento</h2>
        <form onSubmit={(e) => { e.preventDefault(); void save() }} noValidate>
          <Fld id={c.id('name')} missing={c.falta('name')} label="Tipo" info={AJUDA.material} mode="text" value={name} onChange={setName} placeholder="Ex.: PETG-CF" maxLength={20} />
          <ListaFaltas faltas={c.mostrar} prefixo="material" />
          <p><button type="submit" className="primary">Salvar tipo</button></p>
          <Aviso info={note} />
        </form>
      </section>
      <ListaItens titulo="Meus tipos de filamento" msg={msg} onRemove={onRemove} itens={list.map((c) => ({ id: c.id, nome: c.name }))}
        vazio={`Nenhum tipo seu ainda. A lista pronta tem ${MATERIALS.length - 1} tipos (${MATERIALS.filter((m) => m !== 'Outro').join(', ')}). Cadastre aqui só os que não estão nela.`} />
      <ListaPronta titulo="Tipos do app" itens={MATERIALS.filter((m) => m !== 'Outro')} info={AJUDA.listaPronta} onCopiar={(n) => { setName(n); c.limpar(); copiarParaCampo(c.id('name')) }} />
    </div>
  )
}
