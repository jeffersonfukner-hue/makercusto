import { Aviso } from './Aviso'
import { ListaPronta, copiarParaCampo } from './ListaItens'
import { AJUDA } from './ajuda'
import { Fld } from './Campos'
import { AcoesFicha, Ficha, FormComLista, ListaLateral, TituloLista, useFormLista } from './FormLista'
import { BRANDS } from './domain/catalogo'
import { faltasBrand, type Brand, type BrandDraft } from './domain/marca'
import { ListaFaltas } from './Pendencias'

type Form = { name: string; site: string; nozzle: string; bed: string }
const empty = (): Form => ({ name: '', site: '', nozzle: '', bed: '' })
const link = (s: string) => (/^https?:\/\//i.test(s) ? s : `https://${s}`)
const draft = (f: Form): BrandDraft => ({ name: f.name, site: f.site, nozzleC: f.nozzle.trim() === '' ? undefined : Number(f.nozzle), bedC: f.bed.trim() === '' ? undefined : Number(f.bed) })
const paraForm = (b: Brand): Form => ({ name: b.name, site: b.site, nozzle: b.nozzleC === undefined ? '' : String(b.nozzleC), bed: b.bedC === undefined ? '' : String(b.bedC) })

export function Marcas({ list, onAdd, onUpdate, onRemove, msg }: { list: Brand[]; onAdd: (d: BrandDraft) => Promise<void>; onUpdate?: (b: Brand) => Promise<void>; onRemove: (id: string) => void; msg: string }) {
  const fl = useFormLista<Form, Brand>({ itens: list, vazio: empty, paraForm, faltas: (f) => faltasBrand(draft(f)), prefixo: 'marca',
    gravar: (f, id) => (id && onUpdate ? onUpdate({ id, ...draft(f) }) : onAdd(draft(f))) })
  const { f, setF, c } = fl
  const temps = (b: Brand) => (b.nozzleC === undefined && b.bedC === undefined ? '' : `${b.nozzleC ?? '?'} / ${b.bedC ?? '?'} °C`)
  const ficha = (b: Brand) => (
    <Ficha id={fl.fichaId} titulo={b.name} linhas={[
      { rotulo: 'Bico / mesa', valor: temps(b) }, { rotulo: 'Site', valor: b.site && <a href={link(b.site)} target="_blank" rel="noopener noreferrer">{b.site}</a> },
    ]} acoes={<AcoesFicha nome={b.name} onEditar={onUpdate ? () => fl.editar(b) : undefined} onExcluir={() => { onRemove(b.id); fl.fechar() }} onNovo={fl.novo} novoLabel="Nova marca" />} />
  )
  return (
    <>
      <FormComLista janela={fl.troca.janela} form={fl.aberto ? ficha(fl.aberto) : (
        <section className="card2" id={fl.formId} tabIndex={-1}>
          <h2>{fl.editando ? 'Editar marca' : 'Nova marca'}</h2>
          <form onSubmit={(e) => { e.preventDefault(); void fl.salvar() }} noValidate>
            <div className="pair">
              <Fld id={c.id('name')} missing={c.falta('name')} label="Nome" info={AJUDA.nomeMarca} mode="text" value={f.name} onChange={(v) => setF({ ...f, name: v })} placeholder="Ex.: Voolt3D" maxLength={30} />
              <Fld id={c.id('site')} missing={c.falta('site')} label="Site (opcional)" info={AJUDA.site} mode="text" value={f.site} onChange={(v) => setF({ ...f, site: v })} placeholder="exemplo.com.br" />
              <Fld id={c.id('nozzle')} missing={c.falta('nozzle')} label="Temp. do bico (opcional)" info={AJUDA.tempBico} mode="numeric" unit="°C" value={f.nozzle} onChange={(v) => setF({ ...f, nozzle: v })} />
              <Fld id={c.id('bed')} missing={c.falta('bed')} label="Temp. da mesa (opcional)" info={AJUDA.tempMesa} mode="numeric" unit="°C" value={f.bed} onChange={(v) => setF({ ...f, bed: v })} />
            </div>
            <ListaFaltas faltas={c.mostrar} prefixo="marca" />
            <p className="rowacts">
              <button type="submit" className="primary">{fl.editando ? 'Salvar alterações' : 'Salvar marca'}</button>
              {fl.editando && <button type="button" onClick={fl.cancelar}>Cancelar edição</button>}
            </p>
            <Aviso info={fl.nota} />
          </form>
        </section>
      )} lista={
        <section className="card2">
          <TituloLista titulo="Minhas marcas" n={list.length} />
          <Aviso erro={msg} info={fl.aberto ? fl.nota : ''} />
          {!list.length ? <p className="note">Nenhuma marca sua ainda. Você pode escolher as {BRANDS.length} marcas da lista de sugestões direto no cadastro de filamentos. Cadastre aqui só as que não estão nela, ou para guardar site e temperaturas.</p> : (
            <ListaLateral ativo={fl.modo.tipo === 'novo' ? null : fl.modo.id} destaque={fl.dest.destaque} onAbrir={fl.abrir} rotulo={(x) => `Abrir marca ${list.find((b) => b.id === x.id)?.name}`}
              itens={list.map((b) => ({ id: b.id, titulo: b.name, sub: temps(b) || 'sem temperaturas' }))} />
          )}
        </section>
      } />
      <ListaPronta titulo="Marcas do app" itens={BRANDS} info={AJUDA.listaPronta} onCopiar={(n) => { fl.preencher({ ...empty(), name: n }); c.limpar(); copiarParaCampo(c.id('name')) }} />
    </>
  )
}
