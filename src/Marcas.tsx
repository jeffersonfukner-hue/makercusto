import { Aviso } from './Aviso'
import { ListaItens, ListaPronta, copiarParaCampo } from './ListaItens'
import { AJUDA } from './ajuda'
import { Fld } from './Campos'
import { useState } from 'react'
import { BRANDS } from './domain/catalogo'
import { faltasBrand, type Brand, type BrandDraft } from './domain/marca'
import { ListaFaltas, useConferir } from './Pendencias'

const empty = () => ({ name: '', site: '', nozzle: '', bed: '' })
const link = (s: string) => (/^https?:\/\//i.test(s) ? s : `https://${s}`)

export function Marcas({ list, onAdd, onRemove, msg }: { list: Brand[]; onAdd: (d: BrandDraft) => Promise<void>; onRemove: (id: string) => void; msg: string }) {
  const [f, setF] = useState(empty)
  const [note, setNote] = useState('')
  const set = (k: keyof ReturnType<typeof empty>) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const draft = (): BrandDraft => ({ name: f.name, site: f.site, nozzleC: f.nozzle.trim() === '' ? undefined : Number(f.nozzle), bedC: f.bed.trim() === '' ? undefined : Number(f.bed) })
  const c = useConferir(faltasBrand(draft()), 'marca')
  const save = async () => {
    if (!c.conferir()) { setNote(''); return }
    try {
      await onAdd(draft())
      setF(empty()); setNote('Salvo.')
    } catch (e) { setNote((e as Error).message) }
  }
  return (
    <div className="dash">
      <section className="card">
        <h2>Nova marca</h2>
        <form onSubmit={(e) => { e.preventDefault(); void save() }} noValidate>
          <div className="pair">
            <Fld id={c.id('name')} missing={c.falta('name')} label="Nome" info={AJUDA.nomeMarca} mode="text" value={f.name} onChange={(v) => setF({ ...f, name: v })} placeholder="Ex.: Voolt3D" maxLength={30} />
            <Fld id={c.id('site')} missing={c.falta('site')} label="Site (opcional)" info={AJUDA.site} mode="text" value={f.site} onChange={(v) => setF({ ...f, site: v })} placeholder="exemplo.com.br" />
            <Fld id={c.id('nozzle')} missing={c.falta('nozzle')} label="Temp. do bico (opcional)" info={AJUDA.tempBico} mode="numeric" unit="°C" value={f.nozzle} onChange={(v) => setF({ ...f, nozzle: v })} />
            <Fld id={c.id('bed')} missing={c.falta('bed')} label="Temp. da mesa (opcional)" info={AJUDA.tempMesa} mode="numeric" unit="°C" value={f.bed} onChange={(v) => setF({ ...f, bed: v })} />
          </div>
          <ListaFaltas faltas={c.mostrar} prefixo="marca" />
          <p><button type="submit" className="primary">Salvar marca</button></p>
          <Aviso info={note} />
        </form>
      </section>
      <ListaItens titulo="Minhas marcas" msg={msg} onRemove={onRemove}
        vazio={`Nenhuma marca sua ainda. Você pode escolher as ${BRANDS.length} marcas da lista de sugestões direto no cadastro de filamentos. Cadastre aqui só as que não estão nela, ou para guardar site e temperaturas.`}
        itens={list.map((b) => ({ id: b.id, nome: b.name, detalhe: <>{b.nozzleC === undefined && b.bedC === undefined ? 'sem temperaturas' : `${b.nozzleC ?? '?'} / ${b.bedC ?? '?'} °C`}{b.site && <> · <a href={link(b.site)} target="_blank" rel="noopener noreferrer">site</a></>}</> }))} />
      <ListaPronta titulo="Marcas do app" itens={BRANDS} info={AJUDA.listaPronta} onCopiar={(n) => { setF({ ...empty(), name: n }); c.limpar(); copiarParaCampo(c.id('name')) }} />
    </div>
  )
}
