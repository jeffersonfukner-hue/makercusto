import { Aviso } from './Aviso'
import { ListaPronta, copiarParaCampo } from './ListaItens'
import { AJUDA } from './ajuda'
import { Fld } from './Campos'
import { AcoesFicha, Ficha, FormComLista, ListaLateral, TituloLista, useFormLista } from './FormLista'
import { COLORS } from './domain/catalogo'
import { faltasColor, faltasMaterial, type Color, type ColorDraft, type Material, type MaterialDraft } from './domain/marca'
import type { Falta } from './domain/faltas'
import { MATERIALS } from './domain/filament'
import { ListaFaltas } from './Pendencias'

/** Cadastro só com nome (cores, tipos de filamento): formulário + lista, ficha com Excluir, e a lista pronta do app para copiar. */
function CadastroNome<T extends { id: string; name: string }>({ list, onAdd, onRemove, msg, prefixo, t, faltas, pronta }: {
  list: T[]; onAdd: (d: { name: string }) => Promise<void>; onRemove: (id: string) => void; msg: string; prefixo: string; faltas: (d: { name: string }) => Falta[]
  t: { novo: string; label: string; info: string; ex: string; max: number; salvar: string; lista: string; vazio: string; pronta: string }
  pronta: readonly string[]
}) {
  const fl = useFormLista<{ name: string }, T>({ itens: list, vazio: () => ({ name: '' }), paraForm: (x) => ({ name: x.name }), faltas, prefixo, gravar: (f) => onAdd(f) })
  const { f, setF, c } = fl
  return (
    <>
      <FormComLista janela={fl.troca.janela} form={fl.aberto ? (
        <Ficha id={fl.fichaId} titulo={fl.aberto.name} linhas={[{ rotulo: 'Onde aparece', valor: 'Em todo campo da lista, junto com a lista do app.' }]}
          acoes={<AcoesFicha nome={fl.aberto.name} onExcluir={() => { onRemove(fl.aberto!.id); fl.fechar() }} onNovo={fl.novo} novoLabel={t.novo} />} />
      ) : (
        <section className="card2" id={fl.formId} tabIndex={-1}>
          <h2>{t.novo}</h2>
          <form onSubmit={(e) => { e.preventDefault(); void fl.salvar() }} noValidate>
            <Fld id={c.id('name')} missing={c.falta('name')} label={t.label} info={t.info} mode="text" value={f.name} onChange={(v) => setF({ name: v })} placeholder={t.ex} maxLength={t.max} />
            <ListaFaltas faltas={c.mostrar} prefixo={prefixo} />
            <p><button type="submit" className="primary">{t.salvar}</button></p>
            <Aviso info={fl.nota} />
          </form>
        </section>
      )} lista={
        <section className="card2">
          <TituloLista titulo={t.lista} n={list.length} />
          <Aviso erro={msg} />
          {!list.length ? <p className="note">{t.vazio}</p> : (
            <ListaLateral ativo={fl.modo.tipo === 'novo' ? null : fl.modo.id} destaque={fl.dest.destaque} onAbrir={fl.abrir} rotulo={(x) => `Abrir ${list.find((k) => k.id === x.id)?.name}`}
              itens={list.map((x) => ({ id: x.id, titulo: x.name }))} />
          )}
        </section>
      } />
      <ListaPronta titulo={t.pronta} itens={pronta} info={AJUDA.listaPronta} onCopiar={(n) => { fl.preencher({ name: n }); c.limpar(); copiarParaCampo(c.id('name')) }} />
    </>
  )
}

export function Cores({ list, onAdd, onRemove, msg }: { list: Color[]; onAdd: (d: ColorDraft) => Promise<void>; onRemove: (id: string) => void; msg: string }) {
  return <CadastroNome list={list} onAdd={onAdd} onRemove={onRemove} msg={msg} prefixo="cor" faltas={faltasColor} pronta={COLORS}
    t={{ novo: 'Nova cor', label: 'Nome', info: AJUDA.nomeCor, ex: 'Ex.: Azul Bebê', max: 30, salvar: 'Salvar cor', lista: 'Minhas cores', pronta: 'Cores do app',
      vazio: `Nenhuma cor sua ainda. A lista de sugestões tem ${COLORS.length} cores e acabamentos, incluindo dual color e silk. Cadastre aqui só as que não estão nela.` }} />
}

/** Tipos de filamento da pessoa (além da lista pronta: PLA, PETG, ABS...). Mesma tela das cores. */
export function TiposFilamento({ list, onAdd, onRemove, msg }: { list: Material[]; onAdd: (d: MaterialDraft) => Promise<void>; onRemove: (id: string) => void; msg: string }) {
  const app = MATERIALS.filter((m) => m !== 'Outro')
  return <CadastroNome list={list} onAdd={onAdd} onRemove={onRemove} msg={msg} prefixo="material" faltas={faltasMaterial} pronta={app}
    t={{ novo: 'Novo tipo de filamento', label: 'Tipo', info: AJUDA.material, ex: 'Ex.: PETG-CF', max: 20, salvar: 'Salvar tipo', lista: 'Meus tipos de filamento', pronta: 'Tipos do app',
      vazio: `Nenhum tipo seu ainda. A lista pronta tem ${app.length} tipos (${app.join(', ')}). Cadastre aqui só os que não estão nela.` }} />
}
