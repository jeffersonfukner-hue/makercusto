import { useState } from 'react'
import { CampoDocumento, CamposContato, CamposEndereco } from './CamposCadastro'
import { linkMapa, resumoEndereco } from './domain/endereco'
import { Aviso } from './Aviso'
import { Fld } from './Campos'
import { AcoesFicha, Ficha, FormComLista, ListaLateral, TituloLista, useFormLista } from './FormLista'
import { ListaFaltas } from './Pendencias'
import { AJUDA } from './ajuda'
import { clienteVazio, faltasCliente, linkWhatsApp, type Cliente, type ClienteDraft } from './domain/clientes'
import { historicoCliente, pedidosDoCliente, rotuloStatus, totais, type Pedido } from './domain/pedidos'
import { ABRIR_PEDIDO } from './domain/avisos'
import { BlocoFicha, PainelEspiar } from './FichaBase'
import { diaBR, money } from './format'
import { fornecedorDe, fornecedorDoCliente } from './domain/contatos'
import type { Supplier, SupplierDraft } from './domain/supplier'
import { BotaoTambem, linhaTambem, useAbrirCadastro } from './TambemE'

/** Clientes: cadastro completo (contato, CPF ou CNPJ e endereço) com o histórico de pedidos de cada um. */
export function Clientes({ list, pedidos, fornecedores = [], onAddFornecedor, onAdd, onUpdate, onRemove, msg }: {
  list: Cliente[]; pedidos: Pedido[]; fornecedores?: Supplier[]; onAddFornecedor?: (d: SupplierDraft) => Promise<void>; onAdd: (d: ClienteDraft) => Promise<void>; onUpdate: (c: Cliente) => Promise<void>; onRemove: (id: string) => void; msg: string
}) {
  const fl = useFormLista<ClienteDraft, Cliente>({ itens: list, vazio: clienteVazio, paraForm: ({ id: _id, ...d }) => d, faltas: faltasCliente, prefixo: 'cli',
    gravar: (f, id) => (id ? onUpdate({ id, ...f }) : onAdd(f)) })
  const { f, setF, c } = fl
  const [espiar, setEspiar] = useState('')
  useAbrirCadastro('cliente', list, (x) => x.nome, fl.abrir)
  const criarFornecedor = async (x: Cliente) => { if (!onAddFornecedor) return; try { await onAddFornecedor(fornecedorDe(x)); fl.setNota(`${x.nome} também está em Fornecedores, com os mesmos dados.`) } catch (e) { fl.setNota((e as Error).message) } }
  const fld = (k: 'nome' | 'obs', label: string, info: string, placeholder?: string) => (
    <Fld caixa={k === 'obs'} id={c.id(k)} missing={c.falta(k)} label={label} info={info} mode="text" value={f[k]} onChange={(v) => setF({ ...f, [k]: v })} placeholder={placeholder} />
  )
  const ficha = (x: Cliente) => {
    const h = historicoCliente(pedidos, x.id, x.nome); const par = fornecedorDoCliente(x, fornecedores); const wa = linkWhatsApp(x.telefone); const mapa = linkMapa(x.endereco)
    const meus = pedidosDoCliente(pedidos, x.id, x.nome)
    const linhaPedido = (p: Pedido) => (
      <li key={p.id}><a href="#/pedidos" onClick={() => { try { sessionStorage.setItem(ABRIR_PEDIDO, p.id) } catch { /* sem armazenamento */ } }}>
        <span>#{p.numero} · {p.itens.map((i) => i.nome).join(', ') || 'sem itens'}<small>{rotuloStatus(p.status)} · {diaBR(p.data)}</small></span><strong>{money(totais(p).total)}</strong></a></li>
    )
    return (
      <Ficha id={fl.fichaId} titulo={x.nome} sub={[x.telefone, x.endereco.cidade].filter(Boolean).join(' · ') || undefined} selo={par ? 'Também fornecedor' : 'Cliente'}
        resumo={[
          { rotulo: 'Pedidos', valor: h.pedidos, sub: h.ultimo ? `último em ${diaBR(h.ultimo)}` : 'nenhum ainda' },
          { rotulo: 'Já comprou', valor: money(h.comprado), sub: 'sem os cancelados' },
          { rotulo: 'Falta receber', valor: money(h.aReceber), sub: h.aReceber > 0 ? 'de pedidos em aberto' : 'tudo pago', sinal: h.aReceber > 0 ? 'atencao' : 'bom' },
        ]}
        linhas={[
          { rotulo: 'Telefone', valor: x.telefone && <>{x.telefone}{wa && <> · <a href={wa} target="_blank" rel="noopener noreferrer">WhatsApp</a></>}</> },
          { rotulo: 'E-mail', valor: x.email }, { rotulo: 'CPF ou CNPJ', valor: x.documento },
          { rotulo: 'Endereço', valor: resumoEndereco(x.endereco) && <>{resumoEndereco(x.endereco)}{mapa && <> · <a href={mapa} target="_blank" rel="noopener noreferrer">mapa</a></>}</> },
          { rotulo: 'Observações', valor: x.obs },
          linhaTambem('fornecedor', par && { nome: par.name }),
        ]} acoes={<>{!par && onAddFornecedor && <BotaoTambem papel="fornecedor" onCriar={() => void criarFornecedor(x)} />}<AcoesFicha nome={x.nome} onEditar={() => fl.editar(x)} onExcluir={() => { onRemove(x.id); fl.fechar() }} onNovo={fl.novo} novoLabel="Novo cliente" /></>}>
        {meus.length > 0 && (
          <BlocoFicha titulo="Pedidos deste cliente" nota={meus.length > 5 ? `Os 5 mais recentes de ${meus.length}` : undefined}>
            <ul className="espiar-lista">{meus.slice(0, 5).map(linhaPedido)}</ul>
            {meus.length > 5 && <button type="button" className="fp-espiar" onClick={() => setEspiar(x.id)}>Espiar todos os pedidos</button>}
          </BlocoFicha>
        )}
        {espiar === x.id && <PainelEspiar titulo="Pedidos deste cliente" sub={x.nome} onFechar={() => setEspiar('')}><ul className="espiar-lista">{meus.map(linhaPedido)}</ul></PainelEspiar>}
      </Ficha>
    )
  }
  return (
    <FormComLista janela={fl.troca.janela} form={fl.aberto ? ficha(fl.aberto) : (
      <section className="card2" id={fl.formId} tabIndex={-1}>
        <h2>{fl.editando ? 'Editar cliente' : 'Novo cliente'}</h2>
        <form onSubmit={(e) => { e.preventDefault(); void fl.salvar() }} noValidate>
          <div className="pair">
            {fld('nome', 'Nome', AJUDA.nomeCliente, 'Ex.: Ana Souza')}
            <CampoDocumento valor={f.documento} onChange={(v) => setF({ ...f, documento: v })} conf={c} />
          </div>
          <CamposContato telefone={f.telefone} email={f.email} onChange={(k, v) => setF({ ...f, [k]: v })} conf={c} />
          {fld('obs', 'Observações (opcional)', AJUDA.obsCliente, 'Ex.: retira na loja')}
          <CamposEndereco valor={f.endereco} onChange={(e) => setF({ ...f, endereco: e })} conf={c} />
          <ListaFaltas faltas={c.mostrar} prefixo="cli" />
          <p className="rowacts">
            <button type="submit" className="primary">{fl.editando ? 'Salvar alterações' : 'Salvar cliente'}</button>
            {fl.editando && <button type="button" onClick={fl.cancelar}>Cancelar edição</button>}
          </p>
          <Aviso info={fl.nota} />
        </form>
      </section>
    )} lista={
      <section className="card2">
        <TituloLista titulo="Meus clientes" n={list.length} />
        <Aviso erro={msg} info={fl.aberto ? fl.nota : ''} />
        {!list.length ? <p className="note">Nenhum cliente ainda. Cadastre aqui ou direto no pedido, pelo +.</p> : (
          <ListaLateral ativo={fl.modo.tipo === 'novo' ? null : fl.modo.id} destaque={fl.dest.destaque} onAbrir={fl.abrir} rotulo={(x) => `Abrir cliente ${list.find((k) => k.id === x.id)?.nome}`}
            itens={list.map((x) => {
              const h = historicoCliente(pedidos, x.id, x.nome)
              return { id: x.id, titulo: x.nome, sub: [x.telefone, x.endereco.cidade].filter(Boolean).join(' · ') || undefined,
                valor: h.pedidos ? money(h.comprado) : undefined, nota: h.pedidos ? `${h.pedidos} ${h.pedidos === 1 ? 'pedido' : 'pedidos'}` : undefined }
            })} />
        )}
      </section>
    } />
  )
}
