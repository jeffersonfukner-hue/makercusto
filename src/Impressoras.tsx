import { Acao } from './Icones'
import { Aviso } from './Aviso'
import { Tabela } from './Tabela'
import { ListaItens } from './ListaItens'
import { AJUDA } from './ajuda'
import { Fld } from './Campos'
import { useState } from 'react'
import { CATALOG, cloneFromCatalog, faltasPrinter, type CatalogPrinter, type UserPrinter, type UserPrinterDraft } from './domain/printers'
import { money } from './format'
import { ListaFaltas, useConferir } from './Pendencias'

const empty = () => ({ name: '', watts: '150', price: '', life: '3000' })
const toCents = (s: string) => Math.round(Number(s.replace(',', '.')) * 100)

export function Impressoras({ list, onAdd, onRemove, msg }: {
  list: UserPrinter[]; onAdd: (d: UserPrinterDraft) => Promise<void>; onRemove: (id: string) => void; msg: string
}) {
  const [f, setF] = useState(empty)
  const [note, setNote] = useState('')
  const set = (k: keyof ReturnType<typeof empty>) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const num = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')))
  const draft = (): UserPrinterDraft => ({ name: f.name, watts: num(f.watts), priceCents: f.price.trim() === '' ? 0 : toCents(f.price), lifetimeHours: num(f.life) })
  const c = useConferir(faltasPrinter(draft()), 'impr')
  const save = async () => {
    if (!c.conferir()) { setNote(''); return }
    try {
      await onAdd(draft())
      setF(empty()); setNote('Salvo.')
    } catch (e) { setNote((e as Error).message) }
  }
  const clone = (c: CatalogPrinter) => {
    const d = cloneFromCatalog(c, { watts: Number(f.watts.replace(',', '.')) || 150, lifetimeHours: Number(f.life.replace(',', '.')) || 3000 })
    setF({ name: d.name, watts: String(d.watts), price: '', life: String(d.lifetimeHours) })
    setNote('Copiado para o formulário. Informe o preço que você pagou e o consumo que você mediu, e salve.')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  return (
    <div className="dash">
      <section className="card">
        <h2>Minha impressora</h2>
        <form onSubmit={(e) => { e.preventDefault(); void save() }} noValidate>
          <Fld id={c.id('name')} missing={c.falta('name')} label="Nome" info={AJUDA.nomeImpressora} mode="text" value={f.name} onChange={(v) => setF({ ...f, name: v })} placeholder="Ex.: Kobra X da oficina" />
          <div className="trio">
            <Fld id={c.id('watts')} missing={c.falta('watts')} label="Consumo médio" info={AJUDA.wattsImpressora} unit="W" value={f.watts} onChange={(v) => setF({ ...f, watts: v })} />
            <Fld id={c.id('price')} missing={c.falta('price')} label="Preço pago" info={AJUDA.precoImpressora} unit="R$" value={f.price} onChange={(v) => setF({ ...f, price: v })} />
            <Fld id={c.id('life')} missing={c.falta('life')} label="Vida útil" info={AJUDA.vidaImpressora} mode="numeric" unit="h" value={f.life} onChange={(v) => setF({ ...f, life: v })} />
          </div>
          <ListaFaltas faltas={c.mostrar} prefixo="impr" />
          <p><button type="submit" className="primary">Salvar impressora</button></p>
          <Aviso info={note} />
        </form>
      </section>
      <ListaItens titulo="Minhas impressoras" msg={msg} onRemove={onRemove} vazio="Nenhuma cadastrada. Ela aparece na calculadora e no produto para preencher consumo, preço e vida útil."
        itens={list.map((p) => ({ id: p.id, nome: p.name, detalhe: `${p.watts} W · ${money(p.priceCents)} · ${p.lifetimeHours} h` }))} />
      <section className="card wide">
        <h2>Catálogo</h2>
        <p className="note">Modelos com dados do fabricante. A potência nominal é o máximo da fonte, não o consumo médio. Preço, consumo e vida útil são seus: clone e preencha.</p>
        <Tabela chave={(c) => c.id} linhas={CATALOG} colunas={[
          { titulo: 'Modelo', cel: (c) => <strong>{c.brand} {c.model}</strong> }, { titulo: 'Área de impressão (mm)', cel: (c) => c.volume ?? 'não consta na fonte' },
          { titulo: 'Potência nominal', cel: (c) => c.ratedW ?? 'não consta na fonte' },
          { titulo: 'Fonte', cel: (c) => <a href={c.source} target="_blank" rel="noopener noreferrer">ver</a> }]}
          acoes={(c) => <Acao icone="duplicar" label={`Clonar ${c.brand} ${c.model} para as minhas`} onClick={() => clone(c)} />} />
        <p className="note">Não achou o seu modelo? Cadastre acima mesmo assim. Novos modelos entram no catálogo com o tempo.</p>
      </section>
    </div>
  )
}
