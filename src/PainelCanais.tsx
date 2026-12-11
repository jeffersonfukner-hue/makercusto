// Aba Painel dos Canais de venda (fase 1 do docs/PLANO_MARKETPLACE.md): um botão por canal e "Todos" para comparar.
// As contas são as das Análises (domain/analises.ts); aqui só muda o recorte por canal.
import { useState } from 'react'
import { SEM_CANAL, inicioPeriodo, lucroPorCanal, lucroPorProduto, pedidosDoCanal, PERIODOS, resumoCanal, ultimosMeses, type Periodo } from './domain/analises'
import type { Canal } from './domain/canais'
import { hojeISO, type Pedido } from './domain/pedidos'
import { foldText } from './domain/texto'
import type { Linha } from './domain/trabalhos'
import { money, pct } from './format'
import { Barra, GraficoMeses } from './Grafico'
import { Numeros } from './Numeros'
import { Tabela } from './Tabela'

export const TODOS = '__todos'
/** Marca do canal para a cor do selo (as logos oficiais entram depois em public/marca/). */
export const marcaDoCanal = (nome: string) => {
  const k = foldText(nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return ['mercado-livre', 'shopee', 'tiktok-shop', 'amazon', 'magalu', 'elo7', 'venda-direta'].find((m) => k.startsWith(m)) ?? 'outro'
}
const iniciais = (nome: string) => nome.replace(/\(.*?\)/g, '').split(/\s+/).map((p) => p.replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('')

export function SeloCanal({ nome }: { nome: string }) {
  return <span className="canal-selo" data-marca={marcaDoCanal(nome)} aria-hidden="true">{nome === SEM_CANAL ? '?' : iniciais(nome)}</span>
}

/** Botões de canal no topo da tela Canais de venda: um por canal e "Todos". A escolha vale para todas as abas. */
/** `primeiro`: o botão antes dos canais (padrão "Todos"; nos Anúncios é a "Ficha" do produto). */
export function BotoesCanal({ nomes, sel, onSel, primeiro = { rotulo: 'Todos', selo: '∑' } }: { nomes: string[]; sel: string; onSel: (n: string) => void; primeiro?: { rotulo: string; selo: string } }) {
  return (
    <div className="canal-botoes" role="group" aria-label="Escolher canal">
      <button type="button" aria-pressed={sel === TODOS} onClick={() => onSel(TODOS)}><span className="canal-selo" data-marca="todos" aria-hidden="true">{primeiro.selo}</span><span>{primeiro.rotulo}</span></button>
      {nomes.map((n) => <button type="button" key={n} aria-pressed={foldText(sel) === foldText(n)} onClick={() => onSel(n)}><SeloCanal nome={n} /><span>{n}</span></button>)}
    </div>
  )
}

export function PainelCanais({ canais, pedidos, linhas, onCanais, sel, onSel, hoje = hojeISO() }: { canais: Canal[]; pedidos: Pedido[]; linhas: Linha[]; onCanais: () => void; sel: string; onSel: (n: string) => void; hoje?: string }) {
  const setSel = onSel
  const [periodo, setPeriodo] = useState<Periodo>('3m')
  const de = inicioPeriodo(periodo, hoje)
  const ped = sel === TODOS ? pedidos : pedidosDoCanal(pedidos, sel)
  const r = resumoCanal(ped, de)
  const porCanal = lucroPorCanal(pedidos, de)
  const maxVend = Math.max(0, ...porCanal.map((c) => c.vendido)), maxLuc = Math.max(0, ...porCanal.map((c) => c.lucro))
  const melhor = porCanal.filter((c) => c.pedidos >= 2).sort((a, b) => b.margem - a.margem)[0]
  const top = lucroPorProduto(ped, de, linhas).slice(0, 5)
  const maxTop = Math.max(0, ...top.map((p) => p.lucro))
  const meses = ultimosMeses(ped, hoje, 6)
  const cadastro = canais.find((c) => foldText(c.nome) === foldText(sel))
  return (
    <div className="painelcanais">
      <div className="row analise-topo">
        <h2>{sel === TODOS ? 'Todos os canais' : sel}</h2>
        <div className="modes qafiltro" role="group" aria-label="Período">
          {PERIODOS.map((p) => <button type="button" key={p.value} aria-pressed={periodo === p.value} onClick={() => setPeriodo(p.value)}>{p.label}</button>)}
        </div>
      </div>
      {!pedidos.length ? <p className="note">Ainda sem pedidos. Quando os pedidos tiverem o canal marcado, aqui aparecem vendas, lucro e margem de cada um.</p> : <>
        <Numeros itens={[{ valor: money(r.vendido), rotulo: 'vendido' }, { valor: money(r.lucro), rotulo: 'lucro', ruim: r.lucro < 0 },
          { valor: r.vendido ? pct(r.margem) : '—', rotulo: 'margem', ruim: r.margem < 0 }, { valor: r.pedidos, rotulo: r.pedidos === 1 ? 'pedido' : 'pedidos' }]} />
        <p className="note painel-sub">{r.pedidos ? <>Taxas e imposto: <strong>{money(r.taxas)}</strong> · Por pedido (média): <strong>{money(r.ticket)}</strong></> : 'Nenhum pedido fechado neste canal no período.'}</p>
        {meses.some((m) => m.pedidos) && <GraficoMeses titulo="Últimos 6 meses" meses={meses} formato={money} />}
        {sel === TODOS ? <>
          <h3>Comparação entre canais</h3>
          {!porCanal.length ? <p className="note">Nenhum pedido fechado no período.</p> : <>
            {melhor && porCanal.length > 1 && <ul className="frases"><li>Melhor margem: <strong>{melhor.canal}</strong> ({pct(melhor.margem)} do que vendeu fica com você).</li></ul>}
            <Tabela chave={(c) => c.canal} linhas={porCanal} colunas={[
              { titulo: 'Canal', cel: (c) => <button type="button" className="linkish" onClick={() => setSel(c.canal)}><SeloCanal nome={c.canal} /> {c.canal}</button> },
              { titulo: 'Vendido', cel: (c) => <span className="mgcel"><Barra v={c.vendido} max={maxVend} /><strong className="valor">{money(c.vendido)}</strong></span>, cls: () => 'mg' },
              { titulo: 'Lucro', cel: (c) => <span className="mgcel"><Barra v={c.lucro} max={maxLuc} ruim={c.lucro < 0} /><strong className={c.lucro < 0 ? 'valor loss' : 'valor'}>{money(c.lucro)}</strong></span>, cls: () => 'mg' },
              { titulo: 'Margem', cel: (c) => pct(c.margem), cls: (c) => (c.margem < 0 ? 'loss' : undefined) }, { titulo: 'Pedidos', cel: (c) => c.pedidos }]} />
          </>}
        </> : <>
          <h3>Produtos que mais dão lucro aqui</h3>
          {!top.length ? <p className="note">Nenhum pedido fechado neste canal no período.</p> : (
            <Tabela chave={(p) => p.nome} linhas={top} colunas={[
              { titulo: 'Produto', cel: (p) => p.nome }, { titulo: 'Peças', cel: (p) => p.pecas },
              { titulo: 'Lucro', cel: (p) => <span className="mgcel"><Barra v={p.lucro} max={maxTop} ruim={p.lucro < 0} /><strong className={p.lucro < 0 ? 'valor loss' : 'valor'}>{money(p.lucro)}</strong></span>, cls: () => 'mg' },
              { titulo: 'Margem', cel: (p) => pct(p.margem), cls: (p) => (p.margem < 0 ? 'loss' : undefined) }]} />
          )}
          {sel !== SEM_CANAL && !cadastro && <p className="note">Este canal aparece nos pedidos mas não está cadastrado. <button type="button" className="linkish" onClick={onCanais}>Cadastrar em Meus canais</button> para o app calcular as taxas.</p>}
        </>}
        <p className="note">Pedidos fechados (sem orçamentos e cancelados), pela data do pedido. Vendido sem o frete; lucro já sem taxas, imposto e frete grátis.</p>
      </>}
    </div>
  )
}
