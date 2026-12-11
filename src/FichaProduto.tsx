// Ficha do produto (10/12/2026, lote 3 do quadro "navegação simplificada", aprovado pelo dono).
// Custo, preço e lucro em destaque; quanto sobra em cada canal; para onde vai o custo; como está vendendo.
// "Espiar" abre um painel por cima (ao lado no computador, de baixo no celular): ao fechar, a pessoa continua na ficha.
import { useState, type ReactNode } from 'react'
import { Info } from './Campos'
import { Composition } from './Composition'
import { Modal } from './Janela'
import { SobraCanais } from './SobraCanais'
import type { Canal, Imposto } from './domain/canais'
import { ABRIR_PEDIDO } from './domain/avisos'
import type { Pedido } from './domain/pedidos'
import { foldText } from './domain/texto'
import type { Linha } from './domain/trabalhos'
import { dataBR, money, numero, pct } from './format'

export interface ParteFicha { nome: string; sub: string; custo: number | null }
interface VendaProduto { id: string; numero: number; cliente: string; canal: string; data: string; qtd: number; valor: number; sobra: number }

const DIAS = 30
/** Vendas do produto nos últimos 30 dias (pedidos não cancelados, item com o mesmo nome). */
export function vendasDoProduto(nome: string, pedidos: Pedido[], hoje = new Date()): VendaProduto[] {
  const alvo = foldText(nome.trim()); const desde = new Date(hoje.getTime() - DIAS * 86_400_000).toISOString().slice(0, 10)
  return pedidos.filter((p) => p.status !== 'cancelado' && p.status !== 'orcamento' && p.data >= desde).flatMap((p) => {
    const itens = p.itens.filter((i) => foldText(i.nome.trim()) === alvo)
    if (!itens.length) return []
    const qtd = itens.reduce((s, i) => s + i.qtd, 0)
    return [{ id: p.id, numero: p.numero, cliente: p.clienteNome || 'Sem cliente', canal: p.canalNome || 'Venda direta', data: p.data, qtd,
      valor: itens.reduce((s, i) => s + i.qtd * i.precoCents, 0), sobra: itens.reduce((s, i) => s + i.qtd * (i.precoCents - i.custoCents), 0) }]
  }).sort((a, b) => b.data.localeCompare(a.data))
}

const tempo = (h: number) => { const m = Math.round(h * 60); return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min` }

export function FichaProduto({ l, tipo, partes, canais, imposto, meta, pedidos, acoes, children }: {
  l: Linha; tipo: string; partes: ParteFicha[]; canais: Canal[]; imposto?: Imposto; meta: number; pedidos: Pedido[] | null; acoes: ReactNode; children?: ReactNode
}) {
  const [espiar, setEspiar] = useState<'' | 'partes' | 'vendas'>('')
  const porPeca = l.pieces > 1 ? 'por peça' : l.kind === 'parte' ? 'da parte' : 'por produto'
  const lucro = l.price - l.unit; const margem = l.price > 0 ? lucro / l.price : 0
  const sinal = margem >= meta / 100 ? 'bom' : lucro >= 0 ? 'atencao' : 'ruim'
  const vendas = pedidos ? vendasDoProduto(l.name, pedidos) : null
  const totais = vendas?.reduce((s, v) => ({ qtd: s.qtd + v.qtd, valor: s.valor + v.valor, sobra: s.sobra + v.sobra }), { qtd: 0, valor: 0, sobra: 0 })
  const canalTop = vendas && vendas.length ? [...vendas.reduce((m, v) => m.set(v.canal, (m.get(v.canal) ?? 0) + v.qtd), new Map<string, number>())].sort((a, b) => b[1] - a[1])[0][0] : ''
  const detalhe = [l.grams > 0 ? `${numero(l.grams, 1)} g` : '', l.hours > 0 ? `${tempo(l.hours / Math.max(1, l.pieces))} ${porPeca}` : ''].filter(Boolean).join(' · ')
  return (
    <section className="card2 ficha fichaprod" id="prod-ficha" tabIndex={-1}>
      <header className="fp-topo">
        <div><h2>{l.name}</h2><p>{[tipo, detalhe].filter(Boolean).join(' · ')}</p></div>
        <span className="fp-selo">{l.kind === 'parte' ? 'Parte' : 'Produto'}</span>
      </header>
      <div className="fp-resumo">
        <div><span>Custo {porPeca}<Info label="Custo" text="Tudo o que uma peça gasta, somado: material, energia, desgaste da impressora, seu tempo, falhas e itens comprados." /></span><strong>{money(l.unit)}</strong><small>{l.faltam.length ? 'incompleto: falta calcular parte' : 'material, máquina, tempo e falhas'}</small></div>
        <div><span>{l.priceIsSuggested ? 'Preço sugerido' : 'Preço que você cobra'}<Info label="Preço" text="Venda direta, sem taxa de canal. Os outros canais aparecem logo abaixo." /></span><strong>{money(l.price)}</strong><small>{l.priceIsSuggested ? 'pela margem desejada' : 'venda direta'}</small></div>
        <div className={`fp-lucro ${sinal}`}><span>Lucro {porPeca}<Info label="Lucro" text="Preço menos custo: o que sobra em cada venda direta." /></span><strong>{money(lucro)}</strong><small>{pct(margem)} do preço · {sinal === 'bom' ? 'margem boa' : sinal === 'atencao' ? 'abaixo da meta' : 'prejuízo'}</small></div>
      </div>
      {l.faltam.length > 0 && <p className="fp-alerta"><strong>Atenção:</strong> falta calcular {l.faltam.join(', ')}. O custo ainda não está completo.</p>}
      {children}
      {imposto && l.price > 0 && <SobraCanais custo={l.unit} preco={l.price} canais={canais} imposto={imposto} meta={meta} />}
      <div className="fp-colunas">
        <section className="fp-bloco">
          <h3>Para onde vai o custo</h3>
          <Composition r={{ parts: l.comp, total: l.total }} totalLabel={l.pieces > 1 ? `Total do lote (${l.pieces} peças)` : 'Total'} />
          {partes.length > 1 && <button type="button" className="fp-espiar" onClick={() => setEspiar('partes')}>Espiar as partes</button>}
        </section>
        {vendas && totais && (
          <section className="fp-bloco">
            <h3>Como está vendendo</h3>
            <p className="note">Últimos {DIAS} dias</p>
            <dl className="extrato">
              <div><dt>Peças vendidas</dt><dd>{totais.qtd}</dd></div>
              <div><dt>Faturou</dt><dd>{money(totais.valor)}</dd></div>
              <div><dt>Sobrou</dt><dd className={totais.sobra < 0 ? 'loss' : 'gain'}>{money(totais.sobra)}</dd></div>
              <div><dt>Melhor canal</dt><dd>{canalTop || 'nenhuma venda'}</dd></div>
            </dl>
            {vendas.length > 0 && <button type="button" className="fp-espiar" onClick={() => setEspiar('vendas')}>Espiar os pedidos</button>}
          </section>
        )}
      </div>
      {acoes && <p className="rowacts">{acoes}</p>}
      {espiar === 'partes' && (
        <Modal titulo="Partes do produto" onClose={() => setEspiar('')} className="espiar" foco="button">
          <p className="note">{l.name}</p>
          <ul className="espiar-lista">{partes.map((p, i) => <li key={i}><span>{p.nome}<small>{p.sub}</small></span><strong>{p.custo === null ? 'falta calcular' : money(p.custo)}</strong></li>)}</ul>
          {(() => { const resto = l.unit - partes.reduce((s, p) => s + (p.custo ?? 0), 0); return resto > 0 && partes.every((p) => p.custo !== null)
            ? <ul className="espiar-lista"><li><span>Itens, montagem e falhas<small>o que não é impressão</small></span><strong>{money(resto)}</strong></li></ul> : null })()}
          <p className="espiar-total"><span>Total {porPeca}</span><strong>{money(l.unit)}</strong></p>
          <button type="button" onClick={() => setEspiar('')}>Fechar e voltar à ficha</button>
        </Modal>
      )}
      {espiar === 'vendas' && vendas && (
        <Modal titulo="Pedidos com este produto" onClose={() => setEspiar('')} className="espiar" foco="button">
          <p className="note">{l.name} · últimos {DIAS} dias</p>
          <ul className="espiar-lista">{vendas.map((v) => (
            <li key={v.id}><a href="#/pedidos" onClick={() => { try { sessionStorage.setItem(ABRIR_PEDIDO, v.id) } catch { /* sem armazenamento */ } }}>
              <span>#{v.numero} · {v.cliente}<small>{v.canal} · {v.qtd} {v.qtd === 1 ? 'peça' : 'peças'} · {dataBR(`${v.data}T12:00:00`)}</small></span><strong>{money(v.valor)}</strong></a></li>
          ))}</ul>
          <p className="espiar-total"><span>Total</span><strong>{money(totais?.valor ?? 0)}</strong></p>
          <button type="button" onClick={() => setEspiar('')}>Fechar e voltar à ficha</button>
        </Modal>
      )}
    </section>
  )
}
