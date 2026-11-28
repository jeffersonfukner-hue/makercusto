import { ListaItens } from './ListaItens'
import { AJUDA } from './ajuda'
import { Fld } from './Campos'
import { useState } from 'react'
import { BRANDS } from './domain/catalogo'
import type { Brand, BrandDraft } from './domain/marca'

const empty = () => ({ name: '', site: '', nozzle: '', bed: '' })
const link = (s: string) => (/^https?:\/\//i.test(s) ? s : `https://${s}`)

export function Marcas({ list, onAdd, onRemove, msg }: { list: Brand[]; onAdd: (d: BrandDraft) => Promise<void>; onRemove: (id: string) => void; msg: string }) {
  const [f, setF] = useState(empty)
  const [note, setNote] = useState('')
  const set = (k: keyof ReturnType<typeof empty>) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const save = async () => {
    try {
      await onAdd({ name: f.name, site: f.site, nozzleC: f.nozzle.trim() === '' ? undefined : Number(f.nozzle), bedC: f.bed.trim() === '' ? undefined : Number(f.bed) })
      setF(empty()); setNote('Salvo.')
    } catch (e) { setNote((e as Error).message) }
  }
  return (
    <div className="dash">
      <section className="card">
        <h2>Nova marca</h2>
        <form onSubmit={(e) => { e.preventDefault(); void save() }} noValidate>
          <div className="pair">
            <Fld label="Nome" info={AJUDA.nomeMarca} mode="text" value={f.name} onChange={(v) => setF({ ...f, name: v })} placeholder="Ex.: Voolt3D" maxLength={30} />
            <Fld label="Site (opcional)" info={AJUDA.site} mode="text" value={f.site} onChange={(v) => setF({ ...f, site: v })} placeholder="exemplo.com.br" />
            <Fld label="Temp. do bico (opcional)" info={AJUDA.tempBico} mode="numeric" unit="°C" value={f.nozzle} onChange={(v) => setF({ ...f, nozzle: v })} />
            <Fld label="Temp. da mesa (opcional)" info={AJUDA.tempMesa} mode="numeric" unit="°C" value={f.bed} onChange={(v) => setF({ ...f, bed: v })} />
          </div>
          <p><button type="submit" className="primary">Salvar marca</button></p>
          {note && <p className="note" role="status">{note}</p>}
        </form>
      </section>
      <ListaItens titulo="Minhas marcas" msg={msg} onRemove={onRemove}
        vazio={`Nenhuma marca sua ainda. Você pode escolher as ${BRANDS.length} marcas da lista de sugestões direto no cadastro de filamentos. Cadastre aqui só as que não estão nela, ou para guardar site e temperaturas.`}
        itens={list.map((b) => ({ id: b.id, nome: b.name, detalhe: <>{b.nozzleC === undefined && b.bedC === undefined ? 'sem temperaturas' : `${b.nozzleC ?? '?'} / ${b.bedC ?? '?'} °C`}{b.site && <> · <a href={link(b.site)} target="_blank" rel="noopener noreferrer">site</a></>}</> }))} />
    </div>
  )
}
