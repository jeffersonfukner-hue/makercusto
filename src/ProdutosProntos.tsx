import { Acao } from './Icones'
import { useState } from 'react'
import { Aviso } from './Aviso'
import { Fld } from './Campos'
import { BotaoExcluir } from './Janela'
import { Numeros } from './Numeros'
import { ListaFaltas, useConferir } from './Pendencias'
import { Tabela } from './Tabela'
import { AJUDA } from './ajuda'
import { baixo, comQtd, faltasPronto, valorCusto, valorVenda, type Pronto, type ProntoDraft } from './domain/prontos'
import type { Linha } from './domain/trabalhos'
import { groupVersions } from './domain/versions'
import { money } from './format'

const t = (c: number) => (c / 100).toFixed(2).replace('.', ',')
const cents = (s: string) => (s.trim() === '' ? NaN : Math.round(Number(s.replace(',', '.')) * 100))
const int = (s: string) => (s.trim() === '' ? NaN : Number(s))
const vazio = () => ({ ref: '', nome: '', qtd: '0', minimo: '0', custo: '', preco: '' })

/** Estoque de produtos prontos: peças impressas esperando venda. Separado do estoque de insumos. */
export function ProdutosProntos({ list, produtos, onAdd, onUpdate, onRemove, msg }: {
  list: Pronto[]; produtos: Linha[]; onAdd: (d: ProntoDraft) => Promise<void>; onUpdate: (p: Pronto) => Promise<void>; onRemove: (id: string) => void; msg: string
}) {
  const [f, setF] = useState(vazio)
  const [nota, setNota] = useState('')
  const ultimos = groupVersions(produtos).map((g) => g.latest).filter((l) => l.kind === 'produto')
  const draft = (): ProntoDraft => ({ nome: f.nome, qtd: int(f.qtd), minimo: int(f.minimo), custoCents: cents(f.custo), precoCents: cents(f.preco) })
  const c = useConferir(faltasPronto(draft()), 'pronto')
  const escolher = (id: string) => {
    const l = ultimos.find((x) => x.id === id)
    setF(l ? { ...f, ref: id, nome: l.name, custo: t(l.unit), preco: t(l.priceIsSuggested ? l.suggested : l.price) } : { ...f, ref: '' })
  }
  const salvar = async () => {
    if (!c.conferir()) { setNota(''); return }
    try { await onAdd(draft()); setF(vazio()); setNota('Salvo.') } catch (e) { setNota((e as Error).message) }
  }
  const baixos = list.filter(baixo)
  return (
    <>
      <Numeros itens={[
        { valor: list.reduce((s, p) => s + p.qtd, 0), rotulo: 'peças prontas' }, { valor: money(valorCusto(list)), rotulo: 'parado (custo)' },
        { valor: money(valorVenda(list)), rotulo: 'se vender tudo' }, { valor: baixos.length, rotulo: 'com estoque baixo', ruim: baixos.length > 0 },
      ]} />
      <div className="dash">
        <section className="card">
          <h2>Novo produto pronto</h2>
          <form onSubmit={(e) => { e.preventDefault(); void salvar() }} noValidate>
            {ultimos.length > 0 && (
              <Fld label="Produto salvo" info={AJUDA.produtoPedido}>
                <select value={f.ref} onChange={(e) => escolher(e.target.value)}>
                  <option value="">Digitar abaixo</option>
                  {ultimos.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </Fld>
            )}
            <Fld id={c.id('nome')} missing={c.falta('nome')} label="Nome" info={AJUDA.nomePronto} mode="text" value={f.nome} onChange={(v) => setF({ ...f, nome: v, ref: '' })} placeholder="Ex.: Chaveiro Nossa Senhora" />
            <div className="pair">
              <Fld id={c.id('qtd')} missing={c.falta('qtd')} label="Quantidade agora" info={AJUDA.qtdPronto} mode="numeric" unit="un" value={f.qtd} onChange={(v) => setF({ ...f, qtd: v })} />
              <Fld id={c.id('minimo')} missing={c.falta('minimo')} label="Avisar em" info={AJUDA.minimoPronto} mode="numeric" unit="un" value={f.minimo} onChange={(v) => setF({ ...f, minimo: v })} />
            </div>
            <div className="pair">
              <Fld id={c.id('custo')} missing={c.falta('custo')} label="Custo de cada" info={AJUDA.custoPronto} unit="R$" value={f.custo} onChange={(v) => setF({ ...f, custo: v })} />
              <Fld id={c.id('preco')} missing={c.falta('preco')} label="Preço de venda" info={AJUDA.precoPronto} unit="R$" value={f.preco} onChange={(v) => setF({ ...f, preco: v })} />
            </div>
            <ListaFaltas faltas={c.mostrar} prefixo="pronto" />
            <p><button type="submit" className="primary">Salvar produto pronto</button></p>
            <Aviso info={nota} />
          </form>
        </section>
        <section className="card wide">
          <h2>Meus produtos prontos</h2>
          <Aviso erro={msg} />
          {baixos.length > 0 && <p className="loss" role="status"><strong>Estoque baixo:</strong> {baixos.map((p) => `${p.nome} (${p.qtd})`).join(', ')}</p>}
          {!list.length ? <p className="note">Nenhum produto pronto. Eles entram aqui ao registrar uma produção no Painel, ou cadastrados à mão.</p> : (
            <Tabela chave={(p) => p.id} linhas={list} colunas={[
              { titulo: 'Produto', cel: (p) => p.nome }, { titulo: 'Custo', cel: (p) => money(p.custoCents) }, { titulo: 'Preço', cel: (p) => money(p.precoCents) },
              { titulo: 'Em estoque', cel: (p) => <><strong>{p.qtd}</strong>{baixo(p) ? ' (baixo)' : ''}</>, cls: (p) => (baixo(p) ? 'loss' : undefined) }]}
              acoes={(p) => <>
                <Acao icone="menos" label={`Tirar 1 de ${p.nome}`} disabled={p.qtd <= 0} onClick={() => void onUpdate(comQtd(p, p.qtd - 1))} />
                <Acao icone="mais" label={`Colocar 1 em ${p.nome}`} onClick={() => void onUpdate(comQtd(p, p.qtd + 1))} />
                <button type="button" className="acao txt" aria-label={`Colocar 10 em ${p.nome}`} title="Colocar 10" onClick={() => void onUpdate(comQtd(p, p.qtd + 10))}>+10</button>
                <BotaoExcluir nome={p.nome} onConfirm={() => onRemove(p.id)} />
              </>} />
          )}
          <p className="note">Entram pelo Painel (Registrei esta produção) e saem pelo pedido (Tirar do estoque de prontos). Os botões acertam à mão.</p>
        </section>
      </div>
    </>
  )
}
