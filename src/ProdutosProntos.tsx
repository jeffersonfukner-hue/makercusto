import { Acao } from './Icones'
import { Aviso } from './Aviso'
import { Fld } from './Campos'
import { AcoesFicha, Ficha, FormComLista, ListaLateral, TituloLista, useFormLista } from './FormLista'
import { Numeros } from './Numeros'
import { ListaFaltas } from './Pendencias'
import { AJUDA } from './ajuda'
import { baixo, comQtd, faltasPronto, valorCusto, valorVenda, type Pronto, type ProntoDraft } from './domain/prontos'
import type { Linha } from './domain/trabalhos'
import { groupVersions } from './domain/versions'
import { money } from './format'

const t = (c: number) => (c / 100).toFixed(2).replace('.', ',')
const cents = (s: string) => (s.trim() === '' ? NaN : Math.round(Number(s.replace(',', '.')) * 100))
const int = (s: string) => (s.trim() === '' ? NaN : Number(s))
type Form = { ref: string; nome: string; qtd: string; minimo: string; custo: string; preco: string }
const vazio = (): Form => ({ ref: '', nome: '', qtd: '0', minimo: '0', custo: '', preco: '' })

/** Estoque de produtos prontos: peças impressas esperando venda. Separado do estoque de insumos. */
export function ProdutosProntos({ list, produtos, onAdd, onUpdate, onRemove, msg }: {
  list: Pronto[]; produtos: Linha[]; onAdd: (d: ProntoDraft) => Promise<void>; onUpdate: (p: Pronto) => Promise<void>; onRemove: (id: string) => void; msg: string
}) {
  const ultimos = groupVersions(produtos).map((g) => g.latest).filter((l) => l.kind === 'produto')
  const draft = (f: Form): ProntoDraft => ({ nome: f.nome, qtd: int(f.qtd), minimo: int(f.minimo), custoCents: cents(f.custo), precoCents: cents(f.preco) })
  const fl = useFormLista<Form, Pronto>({ itens: list, vazio, faltas: (f) => faltasPronto(draft(f)), prefixo: 'pronto',
    paraForm: (p) => ({ ref: '', nome: p.nome, qtd: String(p.qtd), minimo: String(p.minimo), custo: t(p.custoCents), preco: t(p.precoCents) }),
    gravar: (f, id) => (id ? onUpdate({ id, ...draft(f) }) : onAdd(draft(f))) })
  const { f, setF, c } = fl
  const escolher = (id: string) => {
    const l = ultimos.find((x) => x.id === id)
    setF(l ? { ...f, ref: id, nome: l.name, custo: t(l.unit), preco: t(l.priceIsSuggested ? l.suggested : l.price) } : { ...f, ref: '' })
  }
  const baixos = list.filter(baixo)
  const botoes = (p: Pronto) => <span className="rowacts inline">
    <Acao icone="menos" label={`Tirar 1 de ${p.nome}`} disabled={p.qtd <= 0} onClick={() => void onUpdate(comQtd(p, p.qtd - 1))} />
    <Acao icone="mais" label={`Colocar 1 em ${p.nome}`} onClick={() => void onUpdate(comQtd(p, p.qtd + 1))} />
    <button type="button" className="acao txt" aria-label={`Colocar 10 em ${p.nome}`} title="Colocar 10" onClick={() => void onUpdate(comQtd(p, p.qtd + 10))}>+10</button>
  </span>
  const ficha = (p: Pronto) => (
    <Ficha id={fl.fichaId} titulo={p.nome} linhas={[
      { rotulo: 'Em estoque', valor: <span className={baixo(p) ? 'loss' : undefined}><strong>{p.qtd}</strong>{baixo(p) ? ' (baixo)' : ''} {botoes(p)}</span> },
      { rotulo: 'Avisar em', valor: String(p.minimo) }, { rotulo: 'Custo de cada', valor: money(p.custoCents) }, { rotulo: 'Preço de venda', valor: money(p.precoCents) },
      { rotulo: 'Lucro por peça', valor: money(p.precoCents - p.custoCents) },
    ]} acoes={<AcoesFicha nome={p.nome} onEditar={() => fl.editar(p)} onExcluir={() => { onRemove(p.id); fl.fechar() }} onNovo={fl.novo} novoLabel="Novo produto pronto" />}>
      <p className="note">Entram pelo Painel (Registrei esta produção) e saem pelo pedido (Tirar do estoque de prontos). Os botões acertam à mão.</p>
    </Ficha>
  )
  return (
    <>
      <Numeros itens={[
        { valor: list.reduce((s, p) => s + p.qtd, 0), rotulo: 'peças prontas' }, { valor: money(valorCusto(list)), rotulo: 'parado (custo)' },
        { valor: money(valorVenda(list)), rotulo: 'se vender tudo' }, { valor: baixos.length, rotulo: 'com estoque baixo', ruim: baixos.length > 0 },
      ]} />
      {baixos.length > 0 && <p className="loss" role="status"><strong>Estoque baixo:</strong> {baixos.map((p) => `${p.nome} (${p.qtd})`).join(', ')}</p>}
      <FormComLista janela={fl.troca.janela} form={fl.aberto ? ficha(fl.aberto) : (
        <section className="card2" id={fl.formId} tabIndex={-1}>
          <h2>{fl.editando ? 'Editar produto pronto' : 'Novo produto pronto'}</h2>
          <form onSubmit={(e) => { e.preventDefault(); void fl.salvar() }} noValidate>
            {ultimos.length > 0 && !fl.editando && (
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
            <p className="rowacts">
              <button type="submit" className="primary">{fl.editando ? 'Salvar alterações' : 'Salvar produto pronto'}</button>
              {fl.editando && <button type="button" onClick={fl.cancelar}>Cancelar edição</button>}
            </p>
            <Aviso info={fl.nota} />
          </form>
        </section>
      )} lista={
        <section className="card2">
          <TituloLista titulo="Meus produtos prontos" n={list.length} />
          <Aviso erro={msg} info={fl.aberto ? fl.nota : ''} />
          {!list.length ? <p className="note">Nenhum produto pronto. Eles entram aqui ao registrar uma produção no Painel, ou cadastrados à mão.</p> : (
            <ListaLateral ativo={fl.modo.tipo === 'novo' ? null : fl.modo.id} destaque={fl.dest.destaque} onAbrir={fl.abrir} rotulo={(k) => `Abrir ${list.find((p) => p.id === k.id)?.nome}`}
              itens={list.map((p) => ({ id: p.id, titulo: p.nome, sub: `custo ${money(p.custoCents)} · preço ${money(p.precoCents)}`,
                valor: <span className={baixo(p) ? 'loss' : undefined}>{p.qtd} un</span>, nota: baixo(p) ? 'estoque baixo' : undefined }))} />
          )}
        </section>
      } />
    </>
  )
}
