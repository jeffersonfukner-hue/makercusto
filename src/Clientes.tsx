import { Acao, AcaoLink } from './Icones'
import { useState } from 'react'
import { Aviso } from './Aviso'
import { Fld } from './Campos'
import { ListaItens } from './ListaItens'
import { ListaFaltas, useConferir } from './Pendencias'
import { AJUDA } from './ajuda'
import { clienteVazio, faltasCliente, linkWhatsApp, type Cliente, type ClienteDraft } from './domain/clientes'
import { historicoCliente, type Pedido } from './domain/pedidos'
import { diaBR, money } from './format'

/** Clientes: cadastro simples (nome e contato) com o histórico de pedidos de cada um. Editar troca os dados no lugar. */
export function Clientes({ list, pedidos, onAdd, onUpdate, onRemove, msg }: {
  list: Cliente[]; pedidos: Pedido[]; onAdd: (d: ClienteDraft) => Promise<void>; onUpdate: (c: Cliente) => Promise<void>; onRemove: (id: string) => void; msg: string
}) {
  const [f, setF] = useState<ClienteDraft>(clienteVazio)
  const [editando, setEditando] = useState<string | null>(null)
  const [nota, setNota] = useState('')
  const c = useConferir(faltasCliente(f), 'cli')
  const salvar = async () => {
    if (!c.conferir()) { setNota(''); return }
    try {
      if (editando) await onUpdate({ id: editando, ...f }); else await onAdd(f)
      setF(clienteVazio()); setEditando(null); setNota('Salvo.')
    } catch (e) { setNota((e as Error).message) }
  }
  const editar = (x: Cliente) => {
    const { id, ...d } = x
    setF(d); setEditando(id); setNota(''); c.limpar()
    window.setTimeout(() => document.getElementById(c.id('nome'))?.focus(), 50)
  }
  const fld = (k: keyof ClienteDraft, label: string, info: string, placeholder?: string) => (
    <Fld id={c.id(k)} missing={c.falta(k)} label={label} info={info} mode="text" value={f[k]} onChange={(v) => setF({ ...f, [k]: v })} placeholder={placeholder} />
  )
  return (
    <div className="dash">
      <section className="card">
        <h2>{editando ? 'Editar cliente' : 'Novo cliente'}</h2>
        <form onSubmit={(e) => { e.preventDefault(); void salvar() }} noValidate>
          {fld('nome', 'Nome', AJUDA.nomeCliente, 'Ex.: Ana Souza')}
          <div className="pair">
            {fld('telefone', 'WhatsApp ou telefone (opcional)', AJUDA.telefoneCliente, '(43) 99999-0000')}
            {fld('email', 'E-mail (opcional)', AJUDA.emailCliente, 'ana@exemplo.com')}
          </div>
          <div className="pair">
            {fld('cidade', 'Cidade (opcional)', AJUDA.cidadeCliente, 'Ex.: Jacarezinho')}
            {fld('obs', 'Observações (opcional)', AJUDA.obsCliente, 'Ex.: retira na loja')}
          </div>
          <ListaFaltas faltas={c.mostrar} prefixo="cli" />
          <p className="rowacts">
            <button type="submit" className="primary">{editando ? 'Salvar alterações' : 'Salvar cliente'}</button>
            {editando && <button type="button" onClick={() => { setF(clienteVazio()); setEditando(null); c.limpar() }}>Cancelar edição</button>}
          </p>
          <Aviso info={nota} />
        </form>
      </section>
      <ListaItens titulo={`Meus clientes (${list.length})`} msg={msg} onRemove={onRemove}
        vazio="Nenhum cliente ainda. Cadastre aqui ou direto no pedido, pelo +."
        acoes={(id) => {
          const x = list.find((y) => y.id === id)!
          const wa = linkWhatsApp(x.telefone)
          return <>{wa && <AcaoLink icone="mensagem" label={`WhatsApp de ${x.nome}`} href={wa} />}<Acao icone="editar" label={`Editar ${x.nome}`} onClick={() => editar(x)} /></>
        }}
        itens={list.map((x) => {
          const h = historicoCliente(pedidos, x.id, x.nome)
          const contato = [x.telefone, x.email, x.cidade].filter(Boolean).join(' · ')
          return { id: x.id, nome: x.nome, detalhe: <>{contato || 'sem contato'}{h.pedidos > 0 ? ` · ${h.pedidos} ${h.pedidos === 1 ? 'pedido' : 'pedidos'}, ${money(h.comprado)} comprados, último em ${diaBR(h.ultimo)}` : ' · sem pedidos'}</> }
        })} />
    </div>
  )
}
