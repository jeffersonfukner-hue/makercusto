import { Aviso } from './Aviso'
import { AJUDA } from './ajuda'
import { Fld } from './Campos'
import { CamposEmpresa } from './CamposCadastro'
import { comprasDoFornecedor, totalCompra, type Compra } from './domain/compras'
import { diaBR, money } from './format'
import { AcoesFicha, Ficha, FormComLista, ListaLateral, TituloLista, useFormLista } from './FormLista'
import { faltasSupplier, supplierVazio, type Supplier, type SupplierDraft } from './domain/supplier'
import { linkWhatsApp } from './domain/clientes'
import { linkMapa, resumoEndereco } from './domain/endereco'
import { ListaFaltas } from './Pendencias'
import { clienteDe, clienteDoFornecedor } from './domain/contatos'
import type { Cliente, ClienteDraft } from './domain/clientes'
import { BotaoTambem, linhaTambem, useAbrirCadastro } from './TambemE'

const link = (s: string) => (/^https?:\/\//i.test(s) ? s : `https://${s}`)

/** Fornecedores: cadastro completo (CPF ou CNPJ, responsável, contato e endereço). No "+" das outras telas, só o nome. */
export function Fornecedores({ list, clientes = [], onAddCliente, onAdd, onUpdate, onRemove, msg, compras = [] }: {
  compras?: Compra[]
  list: Supplier[]; clientes?: Cliente[]; onAddCliente?: (d: ClienteDraft) => Promise<void>; onAdd: (d: SupplierDraft) => Promise<void>; onUpdate: (s: Supplier) => Promise<void>; onRemove: (id: string) => void; msg: string
}) {
  const fl = useFormLista<SupplierDraft, Supplier>({ itens: list, vazio: supplierVazio, paraForm: ({ id: _id, ...d }) => d, faltas: faltasSupplier, prefixo: 'forn',
    gravar: (f, id) => (id ? onUpdate({ id, ...f }) : onAdd(f)) })
  const { f, setF, c } = fl
  useAbrirCadastro('fornecedor', list, (x) => x.name, fl.abrir)
  const criarCliente = async (x: Supplier) => { if (!onAddCliente) return; try { await onAddCliente(clienteDe(x)); fl.setNota(`${x.name} também está em Clientes, com os mesmos dados.`) } catch (e) { fl.setNota((e as Error).message) } }
  const ficha = (x: Supplier) => {
    const par = clienteDoFornecedor(x, clientes)
    const d = x.dados; const wa = linkWhatsApp(d.telefone); const mapa = linkMapa(d.endereco)
    return (
      <Ficha id={fl.fichaId} titulo={x.name} sub={[d.responsavel, d.telefone, d.endereco.cidade].filter(Boolean).join(' · ') || undefined} selo={par ? 'Também cliente' : 'Fornecedor'}
        resumo={(() => { const cs = comprasDoFornecedor(compras, x.name); return cs.length ? [
          { rotulo: 'Compras', valor: cs.length, sub: `última em ${diaBR(cs[0].data)}` },
          { rotulo: 'Total comprado', valor: money(cs.reduce((t, k) => t + totalCompra(k), 0)), sub: 'itens e frete' },
        ] : [{ rotulo: 'Compras', valor: 0, sub: 'nenhuma compra com este nome ainda', info: 'Conta as compras do Financeiro em que a loja ou o local tem o mesmo nome deste fornecedor.' }] })()}
        linhas={[
        { rotulo: 'CPF ou CNPJ', valor: d.documento }, { rotulo: 'Responsável', valor: d.responsavel },
        { rotulo: 'Telefone', valor: d.telefone && <>{d.telefone}{wa && <> · <a href={wa} target="_blank" rel="noopener noreferrer">WhatsApp</a></>}</> },
        { rotulo: 'E-mail', valor: d.email }, { rotulo: 'Endereço', valor: resumoEndereco(d.endereco) && <>{resumoEndereco(d.endereco)}{mapa && <> · <a href={mapa} target="_blank" rel="noopener noreferrer">mapa</a></>}</> },
        { rotulo: 'Site', valor: x.site && <a href={link(x.site)} target="_blank" rel="noopener noreferrer">{x.site}</a> }, { rotulo: 'Observações', valor: x.notes },
        linhaTambem('cliente', par && { nome: par.nome }),
      ]} acoes={<>{!par && onAddCliente && <BotaoTambem papel="cliente" onCriar={() => void criarCliente(x)} />}<AcoesFicha nome={x.name} onEditar={() => fl.editar(x)} onExcluir={() => { onRemove(x.id); fl.fechar() }} onNovo={fl.novo} novoLabel="Novo fornecedor" /></>} />
    )
  }
  return (
    <FormComLista janela={fl.troca.janela} form={fl.aberto ? ficha(fl.aberto) : (
      <section className="card2" id={fl.formId} tabIndex={-1}>
        <h2>{fl.editando ? 'Editar fornecedor' : 'Novo fornecedor'}</h2>
        <form onSubmit={(e) => { e.preventDefault(); void fl.salvar() }} noValidate>
          <div className="pair">
            <Fld id={c.id('name')} missing={c.falta('name')} label="Nome" info={AJUDA.nomeFornecedor} mode="text" value={f.name} onChange={(v) => setF({ ...f, name: v })} placeholder="Ex.: Masterprint" />
            <Fld id={c.id('site')} missing={c.falta('site')} label="Site (opcional)" info={AJUDA.site} mode="text" value={f.site} onChange={(v) => setF({ ...f, site: v })} placeholder="exemplo.com.br" />
          </div>
          <Fld caixa id={c.id('notes')} missing={c.falta('notes')} label="Observações (opcional)" info={AJUDA.obs} mode="text" value={f.notes} onChange={(v) => setF({ ...f, notes: v })} placeholder="Prazo, frete, condições" />
          <CamposEmpresa valor={f.dados} onChange={(d) => setF({ ...f, dados: d })} conf={c} />
          <ListaFaltas faltas={c.mostrar} prefixo="forn" />
          <p className="rowacts">
            <button type="submit" className="primary">{fl.editando ? 'Salvar alterações' : 'Salvar fornecedor'}</button>
            {fl.editando && <button type="button" onClick={fl.cancelar}>Cancelar edição</button>}
          </p>
          <Aviso info={fl.nota} />
        </form>
      </section>
    )} lista={
      <section className="card2">
        <TituloLista titulo="Meus fornecedores" n={list.length} />
        <Aviso erro={msg} info={fl.aberto ? fl.nota : ''} />
        {!list.length ? <p className="note">Nenhum fornecedor cadastrado. Eles aparecem como sugestão ao cadastrar filamentos e itens de estoque.</p> : (
          <ListaLateral ativo={fl.modo.tipo === 'novo' ? null : fl.modo.id} destaque={fl.dest.destaque} onAbrir={fl.abrir} rotulo={(x) => `Abrir fornecedor ${list.find((s) => s.id === x.id)?.name}`}
            itens={list.map((s) => ({ id: s.id, titulo: s.name, sub: [s.dados.telefone, resumoEndereco(s.dados.endereco)].filter(Boolean).join(' · ') || undefined }))} />
        )}
      </section>
    } />
  )
}
