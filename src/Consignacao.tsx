import { useState } from 'react'
import { Abas } from './Abas'
import { Aviso } from './Aviso'
import { Fld, Label, QuickForm } from './Campos'
import { BotaoConfirmar, Modal } from './Janela'
import { Numeros } from './Numeros'
import { ListaFaltas, useConferir } from './Pendencias'
import { Tabela } from './Tabela'
import { AJUDA } from './ajuda'
import type { Canal, CanalDraft, Imposto } from './domain/canais'
import {
  DIAS_ACERTO, acertoVencido, aplicarAcerto, diasNaLoja, faltasConsig, naLoja, parada, pedidoDoAcerto, previaAcerto, proximoNumeroConsig, situacao, somaDias,
  type Consignacao, type ConsignacaoDraft, type Lancamento,
} from './domain/consignacao'
import { hojeISO, proximoNumero, type Pedido, type PedidoDraft } from './domain/pedidos'
import { acharPronto, comQtd, type Pronto, type ProntoDraft } from './domain/prontos'
import { diaBR, money } from './format'

const t = (c: number) => (c / 100).toFixed(2).replace('.', ',')
const cents = (s: string) => (s.trim() === '' ? NaN : Math.round(Number(s.replace(',', '.')) * 100))
const int = (s: string) => (s.trim() === '' ? 0 : Number(s))
const pecas = (n: number) => `${n} ${n === 1 ? 'peça' : 'peças'}`
type ItemF = { pronto: string; qtd: string; preco: string }
type Form = { canalId: string; data: string; acertoEm: string; itens: ItemF[]; obs: string }
const vazio = (canalId = ''): Form => ({ canalId, data: hojeISO(), acertoEm: somaDias(hojeISO(), DIAS_ACERTO), itens: [{ pronto: '', qtd: '', preco: '' }], obs: '' })

/** Loja física em consignação: deixar peças, acompanhar o que está em cada loja e fazer o acerto. */
export function ConsignacaoTela({ list, lojas, prontos, pedidos, imposto, onAdd, onUpdate, onRemove, onProntos, onAddPronto, onAddPedido, onAddLoja, msg }: {
  list: Consignacao[]; lojas: Canal[]; prontos: Pronto[]; pedidos: Pedido[]; imposto: Imposto
  onAdd: (d: ConsignacaoDraft) => Promise<void>; onUpdate: (c: Consignacao) => Promise<void>; onRemove: (id: string) => void
  onProntos: (alterados: Pronto[]) => Promise<void>; onAddPronto: (d: ProntoDraft) => Promise<void>; onAddPedido: (d: PedidoDraft) => Promise<void>
  onAddLoja?: (d: CanalDraft) => Promise<void>; msg: string
}) {
  const hoje = hojeISO()
  const [aba, setAba] = useState<'loja' | 'nova' | 'encerradas'>('loja')
  const [f, setF] = useState<Form>(() => vazio(lojas[0]?.id))
  const [nota, setNota] = useState('')
  const [acerto, setAcerto] = useState<Consignacao | null>(null)
  const [novaLoja, setNovaLoja] = useState(false)
  const loja = lojas.find((l) => l.id === f.canalId)
  const disp = prontos.filter((p) => p.qtd > 0)
  const draft: ConsignacaoDraft = {
    numero: proximoNumeroConsig(list), canalId: loja?.id ?? '', canalNome: loja?.nome ?? '', data: f.data, acertoEm: f.acertoEm, status: 'aberta', acertos: [], obs: f.obs,
    itens: f.itens.map((i) => { const p = prontos.find((x) => x.id === i.pronto); return { nome: p?.nome ?? '', qtd: i.qtd.trim() === '' ? NaN : Number(i.qtd), precoCents: cents(i.preco), custoCents: p?.custoCents ?? 0, vendidas: 0, devolvidas: 0 } }),
  }
  // Não deixa sair mais peças do que há no estoque de produtos prontos.
  const excesso = f.itens.flatMap((i, n) => { const p = prontos.find((x) => x.id === i.pronto); const q = Number(i.qtd); return p && q > p.qtd ? [{ campo: `item-${n}-qtd`, msg: `${p.nome}: só há ${p.qtd} prontos.` }] : [] })
  const c = useConferir([...faltasConsig(draft), ...excesso], 'cons')
  const setItem = (n: number, p: Partial<ItemF>) => setF({ ...f, itens: f.itens.map((x, i) => (i === n ? { ...x, ...p } : x)) })

  const salvar = async () => {
    if (!c.conferir()) { setNota(''); return }
    try {
      await onAdd(draft)
      await onProntos(draft.itens.flatMap((i, n) => { const p = prontos.find((x) => x.id === f.itens[n].pronto); return p ? [comQtd(p, p.qtd - i.qtd)] : [] }))
      setNota(`Remessa #${draft.numero} salva: ${pecas(draft.itens.reduce((s, i) => s + i.qtd, 0))} em ${draft.canalNome}.`)
      setF(vazio(f.canalId)); c.limpar(); setAba('loja')
    } catch (e) { setNota((e as Error).message) }
  }
  // Devolve ao estoque de produtos prontos (cria o item se ele foi apagado no meio do caminho).
  const devolver = async (itens: { nome: string; qtd: number; custoCents?: number; precoCents?: number }[]) => {
    const mudam: Pronto[] = []
    for (const i of itens) {
      if (i.qtd <= 0) continue
      const p = acharPronto([...mudam, ...prontos], i.nome)
      if (p) mudam.push(comQtd(p, p.qtd + i.qtd))
      else await onAddPronto({ nome: i.nome, qtd: i.qtd, minimo: 0, custoCents: i.custoCents ?? 0, precoCents: i.precoCents ?? 0 })
    }
    if (mudam.length) await onProntos(mudam)
  }
  const excluir = async (x: Consignacao) => {
    await devolver(x.itens.map((i) => ({ nome: i.nome, qtd: naLoja(i), custoCents: i.custoCents, precoCents: i.precoCents })))
    onRemove(x.id)
  }

  const abertas = list.filter((x) => x.status === 'aberta')
  const encerradas = list.filter((x) => x.status === 'encerrada')
  const sit = abertas.map(situacao)
  const vencidas = abertas.filter((x) => acertoVencido(x, hoje))
  const cartao = (x: Consignacao) => {
    const s = situacao(x)
    return (
      <li key={x.id} className={`pedido${acertoVencido(x, hoje) ? ' atrasado' : ''}`}>
        <div className="pedtopo"><strong>#{x.numero} · {x.canalNome}</strong><span className="chip">{x.status === 'aberta' ? `${s.pecasNaLoja} na loja` : 'Encerrada'}</span>
          <small className={acertoVencido(x, hoje) ? 'loss' : ''}>Deixado em {diaBR(x.data)} · {x.status === 'aberta' ? `acerto ${acertoVencido(x, hoje) ? 'vencido em' : 'em'} ${diaBR(x.acertoEm)}` : `encerrada em ${diaBR(x.acertoEm)}`}</small></div>
        <Tabela chave={(i) => i.nome} linhas={x.itens} colunas={[
          { titulo: 'Peça', cel: (i) => i.nome }, { titulo: 'Preço na loja', cel: (i) => money(i.precoCents) }, { titulo: 'Deixadas', cel: (i) => i.qtd },
          { titulo: 'Vendidas', cel: (i) => i.vendidas }, { titulo: 'Devolvidas', cel: (i) => i.devolvidas }, { titulo: 'Na loja', cel: (i) => <strong>{naLoja(i)}</strong> }]} />
        <p className="note">Na loja: {money(s.valorNaLoja)} a preço de venda. Recebido até agora: {money(s.recebido)}.{parada(x, hoje) ? ` Há ${diasNaLoja(x, hoje)} dias na loja: vale trocar as peças ou levar para outra loja.` : ''}</p>
        {x.status === 'aberta' && (
          <div className="rowacts pedacoes">
            <button type="button" className="primary" onClick={() => setAcerto(x)}>Fazer acerto</button>
            <BotaoConfirmar label={`Excluir a remessa ${x.numero}`} icone="excluir" titulo={`Excluir a remessa #${x.numero}?`} texto="As peças que ainda estão na loja voltam para Produtos prontos. Os acertos já feitos continuam nos pedidos." acao="Excluir" onConfirm={() => void excluir(x)} />
          </div>
        )}
      </li>
    )
  }

  return (
    <>
      <Numeros itens={[
        { valor: new Set(abertas.filter((_, i) => sit[i].pecasNaLoja > 0).map((x) => x.canalNome)).size, rotulo: 'lojas com peças' },
        { valor: sit.reduce((t, s) => t + s.pecasNaLoja, 0), rotulo: 'peças nas lojas' },
        { valor: money(sit.reduce((t, s) => t + s.valorNaLoja, 0)), rotulo: 'a preço de venda' },
        { valor: vencidas.length, rotulo: 'acertos vencidos', ruim: vencidas.length > 0 },
      ]} />
      <Abas rotulo="Consignação" ativa={aba} onChange={setAba} abas={[{ chave: 'loja', titulo: 'Nas lojas', contagem: abertas.length }, { chave: 'nova', titulo: 'Nova remessa', pendente: aba === 'nova' && c.mostrar.length > 0 }, { chave: 'encerradas', titulo: 'Encerradas', contagem: encerradas.length }]} />
      <Aviso erro={msg} />
      <Aviso info={nota} />
      <div role="tabpanel" id="painel-loja" aria-labelledby="tab-loja" hidden={aba !== 'loja'}>
        {!abertas.length ? <section className="card2"><p className="note">Nenhuma peça em loja agora.</p><p><button type="button" className="primary" onClick={() => setAba('nova')}>Nova remessa</button></p></section>
          : <ul className="pedidos">{abertas.map(cartao)}</ul>}
      </div>
      <div role="tabpanel" id="painel-encerradas" aria-labelledby="tab-encerradas" hidden={aba !== 'encerradas'}>
        {!encerradas.length ? <p className="note">Nenhuma remessa encerrada.</p> : <ul className="pedidos">{encerradas.map(cartao)}</ul>}
      </div>
      <div role="tabpanel" id="painel-nova" aria-labelledby="tab-nova" hidden={aba !== 'nova'} data-tab="nova">
        <form className="card2" onSubmit={(e) => { e.preventDefault(); void salvar() }} noValidate>
          <h2>Nova remessa #{draft.numero}</h2>
          <div className="trio">
            <div className="field">
              <Label htmlFor={c.id('loja')} info={AJUDA.lojaConsig} plus={onAddLoja ? { label: 'Cadastrar nova loja', onClick: () => setNovaLoja(true) } : undefined}>Loja</Label>
              <span className={c.falta('loja') ? 'input missing' : 'input'}><select id={c.id('loja')} value={f.canalId} onChange={(e) => setF({ ...f, canalId: e.target.value })}>
                <option value="">Escolher a loja</option>
                {lojas.map((l) => <option key={l.id} value={l.id}>{l.nome} ({l.faixas[0]?.pct ?? 0}% para a loja)</option>)}
              </select></span>
            </div>
            <Fld id={c.id('data')} missing={c.falta('data')} label="Deixado em" info={AJUDA.dataConsig}><input type="date" value={f.data} onChange={(e) => setF({ ...f, data: e.target.value, acertoEm: somaDias(e.target.value || hoje, DIAS_ACERTO) })} /></Fld>
            <Fld id={c.id('acerto')} missing={c.falta('acerto')} label="Acerto em" info={AJUDA.acertoConsig}><input type="date" min={f.data} value={f.acertoEm} onChange={(e) => setF({ ...f, acertoEm: e.target.value })} /></Fld>
          </div>
          {!disp.length && <Aviso info="Não há produtos prontos no estoque. As peças da remessa saem de Produtos prontos: cadastre lá ou registre uma produção no Painel." />}
          {c.falta('itens') && <p className="loss" id={c.id('itens')} tabIndex={-1}>Inclua pelo menos uma peça.</p>}
          {f.itens.map((it, n) => (
            <div className="line" key={n}>
              <div className="trio">
                <Fld id={c.id(`item-${n}-nome`)} missing={c.falta(`item-${n}-nome`)} label="Produto pronto" info={AJUDA.prontoConsig}>
                  <select value={it.pronto} onChange={(e) => { const p = prontos.find((x) => x.id === e.target.value); setItem(n, { pronto: e.target.value, preco: p ? t(p.precoCents) : it.preco }) }}>
                    <option value="">Escolher</option>
                    {disp.map((p) => <option key={p.id} value={p.id}>{p.nome} ({p.qtd} prontos)</option>)}
                  </select>
                </Fld>
                <Fld id={c.id(`item-${n}-qtd`)} missing={c.falta(`item-${n}-qtd`)} label="Quantidade" info={AJUDA.qtdConsig} mode="numeric" unit="un" value={it.qtd} onChange={(v) => setItem(n, { qtd: v })} />
                <Fld id={c.id(`item-${n}-preco`)} missing={c.falta(`item-${n}-preco`)} label="Preço na loja" info={AJUDA.precoConsig} unit="R$" value={it.preco} onChange={(v) => setItem(n, { preco: v })} />
              </div>
              {f.itens.length > 1 && <p><button type="button" onClick={() => setF({ ...f, itens: f.itens.filter((_, i) => i !== n) })}>Remover peça</button></p>}
            </div>
          ))}
          <p><button type="button" onClick={() => setF({ ...f, itens: [...f.itens, { pronto: '', qtd: '', preco: '' }] })}>Adicionar peça</button></p>
          <Fld label="Observações (opcional)" info={AJUDA.obsConsig} mode="text" value={f.obs} onChange={(v) => setF({ ...f, obs: v })} maxLength={300} placeholder="Ex.: expositor no balcão; a loja paga por Pix" />
          {loja && draft.itens.some((i) => i.qtd > 0 && i.precoCents >= 0) && (
            <p className="note">Se vender tudo: {money(draft.itens.reduce((s, i) => s + (i.qtd || 0) * (i.precoCents || 0), 0))} em vendas, você recebe cerca de {money(draft.itens.reduce((s, i) => s + (i.qtd || 0) * Math.round((i.precoCents || 0) * (1 - (loja.faixas[0]?.pct ?? 0) / 100)), 0))}.</p>
          )}
          <ListaFaltas faltas={c.mostrar} prefixo="cons" />
          <p><button type="submit" className="primary">Salvar remessa</button></p>
        </form>
      </div>

      {acerto && <AcertoJanela c={acerto} canal={lojas.find((l) => l.id === acerto.canalId) ?? lojas.find((l) => l.nome === acerto.canalNome)} imposto={imposto} onClose={() => setAcerto(null)}
        onConfirm={async (lanc, data, proximo) => {
          const canal = lojas.find((l) => l.id === acerto.canalId) ?? lojas.find((l) => l.nome === acerto.canalNome)
          const p = previaAcerto(acerto, canal, lanc, imposto)
          try {
            await onUpdate(aplicarAcerto(acerto, lanc, data, p.recebe, proximo))
            await devolver(acerto.itens.map((i, n) => ({ nome: i.nome, qtd: lanc[n]?.devolvidas ?? 0, custoCents: i.custoCents, precoCents: i.precoCents })))
            const ped = pedidoDoAcerto(acerto, canal, lanc, proximoNumero(pedidos), data, imposto)
            if (ped) await onAddPedido(ped)
            setNota(`Acerto da remessa #${acerto.numero}: ${money(p.recebe)} a receber da loja${ped ? ` (pedido #${ped.numero} entregue)` : ''}${p.devolve.length ? `, ${pecas(p.devolve.reduce((s, d) => s + d.qtd, 0))} de volta ao estoque` : ''}.`)
          } catch (e) { setNota((e as Error).message) }
          setAcerto(null)
        }} />}
      {novaLoja && onAddLoja && (
        <QuickForm title="Nova loja" onClose={() => setNovaLoja(false)} note="A loja vira um canal de venda do tipo Loja física. Contato e outras regras você completa em Canais de venda."
          validar={(v) => [...(v.nome.trim() ? [] : [{ campo: 'nome', msg: 'Dê o nome da loja.' }]), ...(Number(v.pct.replace(',', '.')) >= 0 && Number(v.pct.replace(',', '.')) < 100 ? [] : [{ campo: 'pct', msg: 'Comissão entre 0 e 99%.' }])]}
          fields={[{ key: 'nome', label: 'Nome da loja', info: AJUDA.lojaConsig }, { key: 'pct', label: 'Comissão da loja', info: AJUDA.pctFaixa, kind: 'number', unit: '%', initial: '40' }]}
          onSave={async (v) => onAddLoja({ nome: v.nome, tipo: 'loja', faixas: [{ ateCents: null, pct: Number(v.pct.replace(',', '.')), fixaCents: 0, freteCents: 0 }], programaPct: 0, programaTetoCents: 0, pagamentoPct: 0, conferidoEm: hoje, obs: '' })} />
      )}
    </>
  )
}

function AcertoJanela({ c, canal, imposto, onClose, onConfirm }: {
  c: Consignacao; canal: Canal | undefined; imposto: Imposto; onClose: () => void; onConfirm: (lanc: Lancamento[], data: string, proximo: string) => Promise<void>
}) {
  const [v, setV] = useState(() => c.itens.map(() => ({ vendidas: '', devolvidas: '' })))
  const [data, setData] = useState(hojeISO())
  const [proximo, setProximo] = useState(somaDias(hojeISO(), DIAS_ACERTO))
  const [busy, setBusy] = useState(false)
  const lanc = v.map((x) => ({ vendidas: int(x.vendidas), devolvidas: int(x.devolvidas) }))
  const p = previaAcerto(c, canal, lanc, imposto)
  return (
    <Modal titulo={`Acerto da remessa #${c.numero} · ${c.canalNome}`} onClose={onClose}>
      <p className="note">Para cada peça, quantas a loja vendeu e quantas devolve. O que não for informado continua na loja.</p>
      {c.itens.map((i, n) => naLoja(i) > 0 && (
        <div className="line" key={n}>
          <h3>{i.nome} <small className="note">({naLoja(i)} na loja, {money(i.precoCents)} cada)</small></h3>
          <div className="pair">
            <Fld label="Vendidas" info={AJUDA.vendidasConsig} mode="numeric" unit="un" value={v[n].vendidas} onChange={(x) => setV(v.map((y, k) => (k === n ? { ...y, vendidas: x } : y)))} />
            <Fld label="Devolvidas" info={AJUDA.devolvidasConsig} mode="numeric" unit="un" value={v[n].devolvidas} onChange={(x) => setV(v.map((y, k) => (k === n ? { ...y, devolvidas: x } : y)))} />
          </div>
        </div>
      ))}
      <div className="pair">
        <Fld label="Data do acerto" info={AJUDA.dataAcerto}><input type="date" value={data} onChange={(e) => { setData(e.target.value); setProximo(somaDias(e.target.value || hojeISO(), DIAS_ACERTO)) }} /></Fld>
        {p.fica > 0 ? <Fld label="Próximo acerto" info={AJUDA.acertoConsig}><input type="date" min={data} value={proximo} onChange={(e) => setProximo(e.target.value)} /></Fld> : <div />}
      </div>
      {p.erros.length > 0 ? <Aviso erro={p.erros.join(' ')} /> : (
        <ul className="sum">
          <li><span>Vendas da loja</span><strong>{money(p.vendas)}</strong></li>
          <li><span>Fica com a loja (comissão)</span><strong>-{money(p.comissao)}</strong></li>
          <li><span>Você recebe</span><strong>{money(p.recebe)}</strong></li>
          <li><span>Voltam para o estoque</span><strong>{pecas(p.devolve.reduce((s, d) => s + d.qtd, 0))}</strong></li>
          <li><span>Continuam na loja</span><strong>{pecas(p.fica)}</strong></li>
        </ul>
      )}
      <p className="rowacts modalacts">
        <button type="button" onClick={onClose}>Cancelar</button>
        <button type="button" className="primary" disabled={busy || p.erros.length > 0 || p.nada} onClick={async () => { setBusy(true); await onConfirm(lanc, data, proximo) }}>Confirmar acerto</button>
      </p>
    </Modal>
  )
}
