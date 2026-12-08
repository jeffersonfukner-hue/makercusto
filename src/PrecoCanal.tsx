// Aba Preço dos Canais de venda (08/12/2026): formar o preço no canal escolhido nos botões do topo.
// Ordem da tela: produto → taxas do canal → resultado (cascata) → faixas de preço. Trocar o canal só troca os números.
import { useMemo, useState } from 'react'
import { Aviso } from './Aviso'
import { Fld } from './Campos'
import { AJUDA } from './ajuda'
import { faixaDo, naZonaMorta, pctImposto, taxaVelha, zonasMortas, type Canal, type Imposto } from './domain/canais'
import { cascata, faixasDoCanal, precoCheio } from './domain/precoCanal'
import type { Linha } from './domain/trabalhos'
import { groupVersions } from './domain/versions'
import { diaBR, money, numero } from './format'

const t = (c: number) => (c / 100).toFixed(2).replace('.', ',')
const n = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')))
const cents = (s: string) => Math.round(n(s) * 100)
const pc = (x: number) => `${numero(x, x % 1 ? 1 : 0)}%`

/** O que a pessoa digitou. Fica na tela Canais para não se perder ao trocar de canal. */
export interface FormPreco { ref: string; custo: string; kit: string; margem: string; desconto: string; mercado: string }
export const formPrecoVazio = (): FormPreco => ({ ref: '', custo: '', kit: '1', margem: '', desconto: '0', mercado: '' })

export function PrecoCanal({ canal, produtos, imposto, form, onForm, onEditarTaxas }: {
  canal: Canal; produtos: Linha[]; imposto: Imposto; form: FormPreco; onForm: (f: FormPreco) => void; onEditarTaxas?: () => void
}) {
  const ultimos = useMemo(() => groupVersions(produtos).map((g) => g.latest), [produtos])
  const [nota, setNota] = useState('')
  const set = (p: Partial<FormPreco>) => { onForm({ ...form, ...p }); setNota('') }
  const l = ultimos.find((x) => x.id === form.ref)
  const base = l ? (l.priceIsSuggested ? l.suggested : l.price) : 0
  const kit = Math.max(1, Math.min(999, Math.floor(n(form.kit) || 1)))
  const unidade = form.custo.trim() ? cents(form.custo) : l?.unit ?? NaN
  const custo = Number.isFinite(unidade) ? unidade * kit : NaN
  const margem = form.margem.trim() ? n(form.margem) : l && base > 0 ? Math.max(0, Math.round(((base - l.unit) / base) * 100)) : 30
  const desconto = n(form.desconto || '0')
  const mercado = form.mercado.trim() ? cents(form.mercado) : NaN
  const ok = Number.isFinite(custo) && custo > 0 && Number.isFinite(margem) && margem >= 0 && margem < 100
  const { piso, alvo } = ok ? faixasDoCanal(canal, custo, margem, imposto) : { piso: null, alvo: null }
  const k = alvo !== null ? cascata(canal, alvo, custo, imposto) : null
  const de = alvo !== null && Number.isFinite(desconto) ? precoCheio(alvo, desconto) : null
  const km = ok && Number.isFinite(mercado) && mercado > 0 ? cascata(canal, mercado, custo, imposto) : null
  const ativa = faixaDo(canal, alvo ?? 0)
  const zonas = zonasMortas(canal, imposto)
  const zonaMercado = km ? naZonaMorta(canal, mercado, imposto) : undefined
  const imp = pctImposto(imposto)
  const temFrete = canal.faixas.some((x) => x.freteCents > 0)

  const linhasCascata = k ? [
    { rotulo: 'Custo do produto', valor: k.custo, chip: kit > 1 ? `${kit} peças` : '' },
    { rotulo: 'Comissão', valor: k.comissao, chip: pc(ativa.pct) },
    { rotulo: 'Tarifa por item', valor: k.fixa },
    { rotulo: 'Frete que você paga', valor: k.frete },
    { rotulo: 'Programa de frete', valor: k.programa, chip: canal.programaPct ? pc(canal.programaPct) : '' },
    { rotulo: 'Taxa do pagamento', valor: k.pagamento, chip: canal.pagamentoPct ? pc(canal.pagamentoPct) : '' },
    { rotulo: 'Imposto', valor: k.imposto, chip: imp ? pc(imp) : '' },
  ].filter((x) => x.valor > 0 || x.rotulo === 'Custo do produto') : []

  const copiar = () => {
    if (!k) return
    const txt = [`${l?.name ?? 'Produto'} · ${canal.nome}${kit > 1 ? ` · kit com ${kit}` : ''}`,
      `Preço alvo: ${money(k.preco)}${de ? ` (anunciar "de" ${money(de)} com ${pc(desconto)} de desconto)` : ''}`,
      ...linhasCascata.map((x) => `${x.rotulo}: -${money(x.valor)}`), `Lucro: ${money(k.lucro)} (${pc(Math.round(k.margem * 1000) / 10)})`,
      piso !== null ? `Piso (lucro zero): ${money(piso)}` : ''].filter(Boolean).join('\n')
    void navigator.clipboard?.writeText(txt).then(() => setNota('Resumo copiado.'), () => setNota('Não deu para copiar neste navegador.'))
  }

  return (
    <div className="precocanal">
      <div className="hero resumo3" aria-live="polite">
        <div><small>Custo</small><strong>{ok ? money(custo) : '—'}</strong></div>
        <div><small>{canal.nome}</small><strong>{alvo !== null ? money(alvo) : '—'}</strong></div>
        <div className={k && k.lucro < 0 ? 'ruim' : 'bom'}><small>Lucro</small><strong>{k ? money(k.lucro) : '—'}</strong></div>
      </div>

      <section className="card2">
        <h2>Produto</h2>
        <div className="quad">
          <Fld label="Produto salvo" info={AJUDA.produtoPedido}>
            <select value={form.ref} onChange={(e) => set({ ref: e.target.value, custo: '', margem: '' })}>
              <option value="">Digitar o custo</option>
              {ultimos.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </Fld>
          <Fld label="Custo de uma peça" info={AJUDA.custoPedido} unit="R$" value={form.custo || (l ? t(l.unit) : '')} onChange={(v) => set({ custo: v })} />
          <Fld label="Peças no anúncio (kit)" info={AJUDA.kitAnuncio} unit="un." value={form.kit} onChange={(v) => set({ kit: v })} />
          <Fld label="Margem desejada" info={AJUDA.marginPct} unit="%" value={form.margem || String(margem)} onChange={(v) => set({ margem: v })} />
        </div>
        <div className="pair">
          <Fld label='Promoção ("preço de")' info={AJUDA.promocaoPct} unit="%" value={form.desconto} onChange={(v) => set({ desconto: v })} />
          <Fld label="Preço de mercado (opcional)" info={AJUDA.precoMercado} unit="R$" value={form.mercado} onChange={(v) => set({ mercado: v })} placeholder="preço do concorrente" />
        </div>
      </section>

      <section className="card2">
        <div className="row analise-topo">
          <h2>Taxas: {canal.nome}</h2>
          {onEditarTaxas && <button type="button" className="linkish" onClick={onEditarTaxas}>Editar taxas</button>}
        </div>
        <div className="scroll"><table className="faixastab">
          <thead><tr><th>Valor do item</th><th>Comissão</th><th>Tarifa</th>{temFrete && <th>Frete</th>}</tr></thead>
          <tbody>{canal.faixas.map((x, i) => (
            <tr key={i} className={alvo !== null && x === ativa ? 'on' : undefined} aria-current={alvo !== null && x === ativa ? 'true' : undefined}>
              <td>{canal.faixas.length === 1 ? 'Qualquer preço' : x.ateCents === null ? `Acima de ${money(canal.faixas[i - 1].ateCents!)}` : i === 0 ? `Até ${money(x.ateCents)}` : `${money(canal.faixas[i - 1].ateCents! + 1)} a ${money(x.ateCents)}`}</td>
              <td>{pc(x.pct)}</td><td>{x.fixaCents ? money(x.fixaCents) : '—'}</td>{temFrete && <td>{x.freteCents ? money(x.freteCents) : '—'}</td>}
            </tr>
          ))}</tbody>
        </table></div>
        <p className="note">
          {[canal.programaPct ? `Programa de frete: ${pc(canal.programaPct)}${canal.programaTetoCents ? ` (até ${money(canal.programaTetoCents)})` : ''}` : '',
            canal.pagamentoPct ? `Pagamento: ${pc(canal.pagamentoPct)}` : '',
            zonas.length ? `Evite: ${zonas.map(([a, b]) => `${money(a)} a ${money(b)}`).join(', ')}` : ''].filter(Boolean).join(' · ')}
          {' '}<span className={taxaVelha(canal) ? 'loss' : undefined}>Taxas conferidas em {diaBR(canal.conferidoEm)}{taxaVelha(canal) ? ': confira de novo' : ''}.</span>
        </p>
      </section>

      {!ok ? <Aviso info="Escolha um produto salvo ou digite o custo de uma peça." /> : !k ? (
        <p className="errors" role="alert">Não dá para ter {pc(margem)} de margem em {canal.nome}: as taxas e a margem passam de 100%. Diminua a margem ou venda em kit.</p>
      ) : (
        <section className="card2">
          <div className="precos2">
            {de && <div><small>Anunciar "de"</small><strong>{money(de)}</strong><span className="note">com {pc(desconto)} de desconto, sai a {money(k.preco)}</span></div>}
            <div><small>Preço alvo ({pc(margem)} de margem)</small><strong>{money(k.preco)}</strong><span className="note">{kit > 1 ? `${money(Math.round(k.preco / kit))} por peça` : `faixa ${pc(ativa.pct)}${ativa.fixaCents ? ` + ${money(ativa.fixaCents)}` : ''}`}</span></div>
          </div>
          <ul className="cascata">
            <li className="topo"><span>Preço de venda</span><strong>{money(k.preco)}</strong></li>
            {linhasCascata.map((x) => <li key={x.rotulo}><span>{x.rotulo}{x.chip && <span className="tag">{x.chip}</span>}</span><span>- {money(x.valor)}</span></li>)}
            <li className={k.lucro < 0 ? 'fim ruim' : 'fim'}><span>Lucro líquido</span><strong>{money(k.lucro)}</strong></li>
          </ul>
          {kit === 1 && k.fixa > 0 && k.fixa >= k.lucro && <Aviso info={`A tarifa por item (${money(k.fixa)}) pesa mais que o seu lucro. Vender em kit divide essa tarifa entre as peças.`} />}
          <p className="rowacts"><button type="button" className="primary" onClick={copiar}>Copiar resumo</button></p>
          <Aviso info={nota} />
        </section>
      )}

      {k && (
        <section className="card2">
          <h2>Faixas de preço deste anúncio</h2>
          <ul className="faixaspreco">
            {piso !== null && <li><div><strong>Piso</strong><span className="note">Paga o custo, as taxas e o imposto. Abaixo disso, cada venda dá prejuízo.</span></div><strong>{money(piso)}</strong></li>}
            <li><div><strong>Alvo</strong><span className="note">Com a margem desejada de {pc(margem)}.</span></div><strong>{money(k.preco)}</strong></li>
            {km && <li className={km.lucro < 0 ? 'ruim' : km.margem * 100 < margem ? 'atencao' : 'bom'}><div><strong>Mercado</strong><span className="note">
              {km.lucro < 0 ? `A esse preço você perde ${money(-km.lucro)} por anúncio.` : `Sobra ${money(km.lucro)} (${pc(Math.round(km.margem * 1000) / 10)})${km.margem * 100 < margem ? ', abaixo da sua margem' : ''}.`}
              {zonaMercado ? ` Está numa faixa ruim: cobrando ${money(zonaMercado[0] - 1)} você recebe mais.` : ''}</span></div><strong>{money(mercado)}</strong></li>}
          </ul>
        </section>
      )}
    </div>
  )
}
