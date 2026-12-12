import { Acao } from './Icones'
import { Aviso } from './Aviso'
import { Tabela } from './Tabela'
import { AJUDA } from './ajuda'
import { Fld } from './Campos'
import { AcoesFicha, Ficha, FormComLista, irParaTopo, ListaLateral, TituloLista, useFormLista } from './FormLista'
import { CATALOG, cloneFromCatalog, faltasPrinter, type CatalogPrinter, type UserPrinter, type UserPrinterDraft } from './domain/printers'
import { money } from './format'
import { ListaFaltas } from './Pendencias'

type Form = { name: string; watts: string; price: string; life: string }
const empty = (): Form => ({ name: '', watts: '150', price: '', life: '3000' })
const toCents = (s: string) => Math.round(Number(s.replace(',', '.')) * 100)
const num = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')))
const draft = (f: Form): UserPrinterDraft => ({ name: f.name, watts: num(f.watts), priceCents: f.price.trim() === '' ? 0 : toCents(f.price), lifetimeHours: num(f.life) })
const paraForm = (p: UserPrinter): Form => ({ name: p.name, watts: String(p.watts), price: p.priceCents ? (p.priceCents / 100).toFixed(2).replace('.', ',') : '', life: String(p.lifetimeHours) })

export function Impressoras({ list, onAdd, onUpdate, onRemove, msg }: {
  list: UserPrinter[]; onAdd: (d: UserPrinterDraft) => Promise<void>; onUpdate?: (p: UserPrinter) => Promise<void>; onRemove: (id: string) => void; msg: string
}) {
  const fl = useFormLista<Form, UserPrinter>({ itens: list, vazio: empty, paraForm, faltas: (f) => faltasPrinter(draft(f)), prefixo: 'impr',
    gravar: (f, id) => (id && onUpdate ? onUpdate({ id, ...draft(f) }) : onAdd(draft(f))) })
  const { f, setF, c } = fl
  const clone = (k: CatalogPrinter) => {
    const d = cloneFromCatalog(k, { watts: Number(f.watts.replace(',', '.')) || 150, lifetimeHours: Number(f.life.replace(',', '.')) || 3000 })
    fl.preencher({ name: d.name, watts: String(d.watts), price: '', life: String(d.lifetimeHours) })
    fl.setNota('Copiado para o formulário. Informe o preço que você pagou e o consumo que você mediu, e salve.')
    irParaTopo(fl.formId)
  }
  const ficha = (p: UserPrinter) => (
    <Ficha id={fl.fichaId} titulo={p.name} sub={`Paga ${money(p.priceCents)} · vida útil de ${p.lifetimeHours} h`} selo="Impressora"
      resumo={[
        { rotulo: 'Consumo médio', valor: `${p.watts} W` },
        { rotulo: 'Desgaste por hora', valor: p.lifetimeHours > 0 ? money(Math.round(p.priceCents / p.lifetimeHours)) : 'falta a vida útil', sub: 'preço ÷ vida útil', info: 'Quanto da impressora se gasta em cada hora imprimindo. Entra no custo de toda peça.' },
      ]}
      linhas={[]} acoes={<AcoesFicha nome={p.name} onEditar={onUpdate ? () => fl.editar(p) : undefined} onExcluir={() => { onRemove(p.id); fl.fechar() }} onNovo={fl.novo} novoLabel="Nova impressora" />} />
  )
  return (
    <>
      <FormComLista janela={fl.troca.janela} form={fl.aberto ? ficha(fl.aberto) : (
        <section className="card2" id={fl.formId} tabIndex={-1}>
          <h2>{fl.editando ? 'Editar impressora' : 'Minha impressora'}</h2>
          <form onSubmit={(e) => { e.preventDefault(); void fl.salvar() }} noValidate>
            <Fld id={c.id('name')} missing={c.falta('name')} label="Nome" info={AJUDA.nomeImpressora} mode="text" value={f.name} onChange={(v) => setF({ ...f, name: v })} placeholder="Ex.: Kobra X da oficina" />
            <div className="trio">
              <Fld id={c.id('watts')} missing={c.falta('watts')} label="Consumo médio" info={AJUDA.wattsImpressora} unit="W" value={f.watts} onChange={(v) => setF({ ...f, watts: v })} />
              <Fld id={c.id('price')} missing={c.falta('price')} label="Preço pago" info={AJUDA.precoImpressora} unit="R$" value={f.price} onChange={(v) => setF({ ...f, price: v })} />
              <Fld id={c.id('life')} missing={c.falta('life')} label="Vida útil" info={AJUDA.vidaImpressora} mode="numeric" unit="h" value={f.life} onChange={(v) => setF({ ...f, life: v })} />
            </div>
            <ListaFaltas faltas={c.mostrar} prefixo="impr" />
            <p className="rowacts">
              <button type="submit" className="primary">{fl.editando ? 'Salvar alterações' : 'Salvar impressora'}</button>
              {fl.editando && <button type="button" onClick={fl.cancelar}>Cancelar edição</button>}
            </p>
            <Aviso info={fl.nota} />
          </form>
        </section>
      )} lista={
        <section className="card2">
          <TituloLista titulo="Minhas impressoras" n={list.length} />
          <Aviso erro={msg} info={fl.aberto ? fl.nota : ''} />
          {!list.length ? <p className="note">Nenhuma cadastrada. Ela aparece na calculadora e no produto para preencher consumo, preço e vida útil.</p> : (
            <ListaLateral ativo={fl.modo.tipo === 'novo' ? null : fl.modo.id} destaque={fl.dest.destaque} onAbrir={fl.abrir} rotulo={(x) => `Abrir impressora ${list.find((p) => p.id === x.id)?.name}`}
              itens={list.map((p) => ({ id: p.id, titulo: p.name, sub: `${p.watts} W · ${p.lifetimeHours} h`, valor: money(p.priceCents) }))} />
          )}
        </section>
      } />
      <section className="card2">
        <h2>Catálogo</h2>
        <p className="note">Modelos com dados do fabricante. A potência nominal é o máximo da fonte, não o consumo médio. Preço, consumo e vida útil são seus: clone e preencha.</p>
        <Tabela chave={(k) => k.id} linhas={CATALOG} colunas={[
          { titulo: 'Modelo', cel: (k) => <strong>{k.brand} {k.model}</strong> }, { titulo: 'Área de impressão (mm)', cel: (k) => k.volume ?? 'não consta na fonte' },
          { titulo: 'Potência nominal', cel: (k) => k.ratedW ?? 'não consta na fonte' },
          { titulo: 'Fonte', cel: (k) => <a href={k.source} target="_blank" rel="noopener noreferrer">ver</a> }]}
          acoes={(k) => <Acao icone="duplicar" label={`Clonar ${k.brand} ${k.model} para as minhas`} onClick={() => clone(k)} />} />
        <p className="note">Não achou o seu modelo? Cadastre acima mesmo assim. Novos modelos entram no catálogo com o tempo.</p>
      </section>
    </>
  )
}
