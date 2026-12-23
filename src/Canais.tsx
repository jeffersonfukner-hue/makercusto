import type { Sinal as SinalFicha } from './FichaBase'
import { AcoesFicha, Ficha, FormComLista, ListaLateral, TituloLista, useFormLista } from './FormLista'
import { Adicionar, Bloco } from './Repetir'
import { useEffect, useMemo, useState } from 'react'
import { Abas } from './Abas'
import { Aviso } from './Aviso'
import { DateParts, Fld, Label } from './Campos'
import { ListaFaltas } from './Pendencias'
import { Tabela } from './Tabela'
import { AJUDA } from './ajuda'
import {
  CANAIS_SUGERIDOS, TIPOS_CANAL, batemMeta, matrizProdutos, type Sinal, faltasCanal, naZonaMorta, precoMinimo, precoParaMargem, recebeItem, taxaItem, taxaVelha, zonasMortas,
  type Canal, type CanalDraft, type Faixa, type Imposto, type TipoCanal,
} from './domain/canais'
import { foldText } from './domain/texto'
import type { Linha } from './domain/trabalhos'
import { CamposEmpresa } from './CamposCadastro'
import { dadosVazios, temDados, type DadosEmpresa } from './domain/cadastro'
import { linkMapa, resumoEndereco } from './domain/endereco'
import { linkWhatsApp } from './domain/clientes'
import { groupVersions } from './domain/versions'
import { diaBR, money, numero } from './format'
import { BotoesCanal, PainelCanais, SeloCanal, TODOS } from './PainelCanais'
import { PrecoCanal, formPrecoVazio } from './PrecoCanal'
import { canaisDoPainel } from './domain/analises'
import { TelaBloqueada } from './SemConta'
import { readMetaCanais, writeMetaCanais } from './storage'
import type { Pedido } from './domain/pedidos'

const t = (c: number) => (c / 100).toFixed(2).replace('.', ',')
const n = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')))
const cents = (s: string) => (s.trim() === '' ? 0 : Math.round(n(s) * 100))
type FaixaF = { ate: string; pct: string; fixa: string; frete: string }
type Form = { nome: string; tipo: TipoCanal; faixas: FaixaF[]; programaPct: string; programaTeto: string; pagamentoPct: string; conferidoEm: string; obs: string; dados: DadosEmpresa }
const hoje = () => new Date().toISOString().slice(0, 10)
const vazio = (): Form => ({ nome: '', tipo: 'marketplace', faixas: [{ ate: '', pct: '', fixa: '', frete: '' }], programaPct: '0', programaTeto: '0', pagamentoPct: '0', conferidoEm: hoje(), obs: '', dados: dadosVazios() })
const doCanal = (c: Canal): Form => ({
  nome: c.nome, tipo: c.tipo, conferidoEm: c.conferidoEm, obs: c.obs, dados: c.dados ?? dadosVazios(), programaPct: String(c.programaPct).replace('.', ','), programaTeto: t(c.programaTetoCents), pagamentoPct: String(c.pagamentoPct).replace('.', ','),
  faixas: c.faixas.map((x) => ({ ate: x.ateCents === null ? '' : t(x.ateCents), pct: String(x.pct).replace('.', ','), fixa: t(x.fixaCents), frete: t(x.freteCents) })),
})
// Os dados de cadastro (documento, contato, endereço) só valem para loja física.
const paraDraft = (f: Form): CanalDraft => ({
  ...(f.tipo === 'loja' && temDados(f.dados) ? { dados: f.dados } : {}),
  nome: f.nome, tipo: f.tipo, conferidoEm: f.conferidoEm, obs: f.obs, programaPct: n(f.programaPct || '0'), programaTetoCents: cents(f.programaTeto), pagamentoPct: n(f.pagamentoPct || '0'),
  faixas: f.faixas.map((x, i): Faixa => ({ ateCents: i === f.faixas.length - 1 ? null : x.ate.trim() === '' ? NaN : cents(x.ate), pct: n(x.pct || '0'), fixaCents: cents(x.fixa), freteCents: cents(x.frete) })),
})
/** Texto curto da regra: "até R$ 79,99: 20% + R$ 4,50 · acima: 14% + R$ 16". */
export function resumoRegra(c: Canal): string {
  const parte = (x: Faixa) => [`${numero(x.pct, 1)}%`, x.fixaCents ? money(x.fixaCents) : '', x.freteCents ? `frete ${money(x.freteCents)}` : ''].filter(Boolean).join(' + ')
  const faixas = c.faixas.map((x, i) => (c.faixas.length === 1 ? parte(x) : `${x.ateCents === null ? `acima de ${money(c.faixas[i - 1].ateCents!)}` : `até ${money(x.ateCents)}`}: ${parte(x)}`))
  return [...faixas, c.programaPct ? `programa de frete ${numero(c.programaPct, 1)}%${c.programaTetoCents ? ` (até ${money(c.programaTetoCents)})` : ''}` : '', c.pagamentoPct ? `pagamento ${numero(c.pagamentoPct, 2)}%` : ''].filter(Boolean).join(' · ')
}

export function Canais({ list, sugeridos, produtos, imposto, onImposto, onAdd, onAddSugerido, onUpdate, onRemove, msg, pedidos }: {
  list: Canal[]; sugeridos: Canal[]; produtos: Linha[]; imposto: Imposto; onImposto: (i: Imposto) => void; pedidos: Pedido[] | null
  onAdd: (d: CanalDraft) => Promise<void>; onAddSugerido: (d: CanalDraft) => Promise<void>; onUpdate: (c: Canal) => Promise<void>; onRemove: (id: string) => void; msg: string
}) {
  const [aba, setAba] = useState<'painel' | 'onde' | 'canais' | 'imposto'>('painel')
  // Canal escolhido nos botões do topo: vale para todas as abas (trocar o canal só troca as informações).
  const [sel, setSel] = useState(TODOS)
  const [formPreco, setFormPreco] = useState(formPrecoVazio)
  const base = list.length ? list : sugeridos
  const nomes = canaisDoPainel(base.map((x) => x.nome), pedidos ?? [])
  const canalSel = sel === TODOS ? undefined : base.find((x) => foldText(x.nome) === foldText(sel))
  const salvoSel = sel === TODOS ? undefined : list.find((x) => foldText(x.nome) === foldText(sel))
  const fl = useFormLista<Form, Canal>({ itens: list, vazio, paraForm: doCanal, faltas: (x) => faltasCanal(paraDraft(x)), prefixo: 'canal',
    gravar: (x, id) => (id ? onUpdate({ id, ...paraDraft(x) }) : onAdd(paraDraft(x))) })
  const { f, setF, c, editando, nota, setNota } = fl
  // Na aba Taxas, o canal escolhido no topo abre sozinho.
  useEffect(() => { if (aba === 'canais' && salvoSel && fl.modo.tipo !== 'editar' && (fl.modo.tipo !== 'ver' || fl.modo.id !== salvoSel.id)) fl.abrir(salvoSel.id) }, [aba, salvoSel?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const faltamSugeridos = CANAIS_SUGERIDOS.filter((s) => !list.some((x) => foldText(x.nome) === foldText(s.nome)))
  const setFx = (i: number, p: Partial<FaixaF>) => setF({ ...f, faixas: f.faixas.map((x, k) => (k === i ? { ...x, ...p } : x)) })
  const ficha = (x: Canal) => (
    <Ficha id={fl.fichaId} titulo={x.nome} sub={resumoRegra(x)} selo={TIPOS_CANAL.find((y) => y.value === x.tipo)?.label}
      resumo={[
        { rotulo: 'Taxas conferidas', valor: diaBR(x.conferidoEm), sub: taxaVelha(x) ? 'confira de novo' : 'em dia', sinal: (taxaVelha(x) ? 'atencao' : 'bom') as SinalFicha },
        { rotulo: 'Preços a evitar', valor: zonasMortas(x, imposto).length, sub: zonasMortas(x, imposto).length ? zonasMortas(x, imposto).map(([a, b]) => `${money(a)} a ${money(b)}`).join(', ') : 'nenhuma zona morta',
          info: 'Zona morta: faixa de preço em que você recebe menos do que cobrando um pouco abaixo.', sinal: (zonasMortas(x, imposto).length ? 'atencao' : '') as SinalFicha },
      ]}
      linhas={[
      { rotulo: 'Contato', valor: x.dados && temDados(x.dados) ? <>{[x.dados.documento, x.dados.responsavel, x.dados.telefone, x.dados.email, resumoEndereco(x.dados.endereco)].filter(Boolean).join(' · ')}
        {linkWhatsApp(x.dados.telefone) && <> · <a href={linkWhatsApp(x.dados.telefone)!} target="_blank" rel="noopener noreferrer">WhatsApp</a></>}
        {linkMapa(x.dados.endereco) && <> · <a href={linkMapa(x.dados.endereco)!} target="_blank" rel="noopener noreferrer">mapa</a></>}</> : '' },
      { rotulo: 'Observações', valor: x.obs },
    ]} acoes={<AcoesFicha nome={x.nome} onEditar={() => fl.editar(x)} onExcluir={() => { onRemove(x.id); fl.fechar() }} onNovo={fl.novo} novoLabel="Novo canal" />}>
    </Ficha>
  )

  return (
    <>
      <BotoesCanal nomes={nomes} sel={sel} onSel={setSel} />
      <Abas rolar rotulo="Canais de venda" ativa={aba} onChange={setAba} abas={[{ chave: 'painel', titulo: 'Painel' }, { chave: 'onde', titulo: 'Preço' }, { chave: 'canais', titulo: 'Taxas', contagem: list.length }, { chave: 'imposto', titulo: 'Imposto' }]} />
      <div role="tabpanel" id="painel-painel" aria-labelledby="tab-painel" hidden={aba !== 'painel'}>
        {aba === 'painel' && (pedidos ? <PainelCanais canais={list} pedidos={pedidos} linhas={produtos} onCanais={() => setAba('canais')} sel={sel} onSel={setSel} />
          : <TelaBloqueada rota="pedidos" plano="Pro" />)}
      </div>
      <div role="tabpanel" id="painel-onde" aria-labelledby="tab-onde" hidden={aba !== 'onde'}>
        {sel === TODOS ? <OndeVender canais={base} produtos={produtos} imposto={imposto} />
          : canalSel ? <PrecoCanal canal={canalSel} produtos={produtos} imposto={imposto} form={formPreco} onForm={setFormPreco} onEditarTaxas={() => setAba('canais')} />
          : <p className="note">{sel} aparece nos pedidos, mas não tem taxas cadastradas. <button type="button" className="linkish" onClick={() => { setAba('canais'); fl.novo() }}>Cadastrar em Taxas</button></p>}
      </div>

      <div role="tabpanel" id="painel-canais" aria-labelledby="tab-canais" hidden={aba !== 'canais'} data-tab="pagina">
        <Aviso erro={msg} />
        {faltamSugeridos.length > 0 && (
          <p className="rowacts"><button type="button" onClick={async () => { for (const s of faltamSugeridos) await onAddSugerido(s); setNota('Canais sugeridos adicionados.') }}>Adicionar os sugeridos ({faltamSugeridos.map((s) => s.nome).join(', ')})</button></p>
        )}
        <FormComLista janela={fl.troca.janela} form={fl.aberto ? ficha(fl.aberto) : (
          <section className="card2" id={fl.formId} tabIndex={-1}>
            <h2>{editando ? `Editar ${list.find((x) => x.id === editando)?.nome ?? f.nome}` : 'Novo canal'}</h2>
            <form className="canalform" onSubmit={(e) => { e.preventDefault(); void fl.salvar() }} noValidate>
            <div className="pair">
              <Fld id={c.id('nome')} missing={c.falta('nome')} label="Nome" info={AJUDA.nomeCanal} mode="text" value={f.nome} onChange={(v) => setF({ ...f, nome: v })} placeholder="Ex.: Shopee" maxLength={40} />
              <Fld label="Tipo" info={AJUDA.tipoCanal}>
                <select value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value as TipoCanal })}>{TIPOS_CANAL.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}</select>
              </Fld>
            </div>
            <h3>Taxa por faixa de preço do item <span className="note">(a última faixa vale para qualquer preço acima)</span></h3>
            {f.faixas.map((x, i) => {
              const ultima = i === f.faixas.length - 1
              return (
                <Bloco key={i} titulo={`Faixa ${i + 1}`} rotuloRemover={`Remover faixa ${i + 1}`} onRemover={f.faixas.length > 1 ? () => setF({ ...f, faixas: f.faixas.filter((_, k) => k !== i) }) : undefined}>
                  <div className="quad">
                    {ultima ? <div className="field"><Label info={AJUDA.ateFaixa}>Até</Label><span className="input"><input value={f.faixas.length > 1 ? 'qualquer preço acima' : 'qualquer preço'} readOnly aria-readonly /></span></div>
                      : <Fld id={c.id(`faixa-${i}-ate`)} missing={c.falta(`faixa-${i}-ate`)} label="Até" info={AJUDA.ateFaixa} unit="R$" value={x.ate} onChange={(v) => setFx(i, { ate: v })} />}
                    <Fld id={c.id(`faixa-${i}-pct`)} missing={c.falta(`faixa-${i}-pct`)} label="Comissão" info={AJUDA.pctFaixa} unit="%" value={x.pct} onChange={(v) => setFx(i, { pct: v })} />
                    <Fld id={c.id(`faixa-${i}-fixa`)} missing={c.falta(`faixa-${i}-fixa`)} label="Tarifa por item" info={AJUDA.fixaFaixa} unit="R$" value={x.fixa} onChange={(v) => setFx(i, { fixa: v })} />
                    <Fld id={c.id(`faixa-${i}-frete`)} missing={c.falta(`faixa-${i}-frete`)} label="Frete que você paga" info={AJUDA.freteFaixa} unit="R$" value={x.frete} onChange={(v) => setFx(i, { frete: v })} />
                  </div>
                </Bloco>
              )
            })}
            {f.faixas.length < 8 && <Adicionar onClick={() => setF({ ...f, faixas: [...f.faixas.slice(0, -1), { ate: '', pct: f.faixas.at(-1)!.pct, fixa: '', frete: '' }, f.faixas.at(-1)!] })}>Adicionar faixa</Adicionar>}
            <div className="trio">
              <Fld id={c.id('programaPct')} missing={c.falta('programaPct')} label="Programa de frete" info={AJUDA.programaFrete} unit="%" value={f.programaPct} onChange={(v) => setF({ ...f, programaPct: v })} />
              <Fld id={c.id('programaTeto')} missing={c.falta('programaTeto')} label="Teto do programa" info={AJUDA.programaTeto} unit="R$" value={f.programaTeto} onChange={(v) => setF({ ...f, programaTeto: v })} />
              <Fld id={c.id('pagamentoPct')} missing={c.falta('pagamentoPct')} label="Taxa do pagamento" info={AJUDA.pagamentoCanal} unit="%" value={f.pagamentoPct} onChange={(v) => setF({ ...f, pagamentoPct: v })} />
            </div>
            <div className="pair">
              <DateParts legend="Taxas conferidas em" info={AJUDA.conferidoCanal} value={f.conferidoEm} onChange={(v) => setF({ ...f, conferidoEm: v })} />
              <Fld caixa id={c.id('obs')} missing={c.falta('obs')} label="Observações (opcional)" info={AJUDA.obsCanal} mode="text" value={f.obs} onChange={(v) => setF({ ...f, obs: v })} maxLength={400} />
            </div>
            {f.tipo === 'loja' && <CamposEmpresa valor={f.dados} onChange={(d) => setF({ ...f, dados: d })} conf={c} />}
            <ListaFaltas faltas={c.mostrar} prefixo="canal" />
            <p className="rowacts"><button type="submit" className="primary">{editando ? 'Salvar alterações' : 'Salvar canal'}</button>{editando && <button type="button" onClick={fl.cancelar}>Cancelar edição</button>}</p>
            <Aviso info={nota} />
          </form></section>
        )} lista={
          <section className="card2">
            <TituloLista titulo="Meus canais" n={list.length} />
            {fl.aberto && <Aviso info={nota} />}
            {!list.length ? <p className="note">Você ainda não tem canais salvos. Enquanto isso, os pedidos usam os sugeridos (Venda direta, Mercado Livre, Shopee, TikTok Shop e Loja em consignação). Adicione os sugeridos para editar as taxas.</p> : (
              <ListaLateral ativo={fl.modo.tipo === 'novo' ? null : fl.modo.id} destaque={fl.dest.destaque} onAbrir={fl.abrir} rotulo={(k) => `Abrir canal ${list.find((x) => x.id === k.id)?.nome}`}
                itens={list.map((x) => ({ id: x.id, titulo: x.nome, sub: resumoRegra(x), nota: taxaVelha(x) ? 'conferir taxas' : TIPOS_CANAL.find((y) => y.value === x.tipo)?.label }))} />
            )}
          </section>
        } />
        <p className="note">As taxas mudam várias vezes por ano. Os valores sugeridos foram conferidos em 29/11/2026 (fontes em docs/PLANO_CANAIS.md); confira os seus no painel de vendedor de cada plataforma.</p>
      </div>

      <div role="tabpanel" id="painel-imposto" aria-labelledby="tab-imposto" hidden={aba !== 'imposto'}>
        <section className="card2">
          <h2>Imposto sobre as vendas</h2>
          <fieldset className="startpref"><legend>Como você paga imposto</legend>
            <label><input type="radio" name="regime" checked={imposto.regime === 'mei'} onChange={() => onImposto({ ...imposto, regime: 'mei' })} /> MEI: valor fixo por mês (DAS). Nada é descontado de cada venda.</label>
            <label><input type="radio" name="regime" checked={imposto.regime === 'simples'} onChange={() => onImposto({ regime: 'simples', pct: imposto.pct || 6 })} /> ME no Simples Nacional: um percentual sobre cada venda.</label>
          </fieldset>
          {imposto.regime === 'simples' && (
            <Fld label="Percentual sobre a venda" info={AJUDA.impostoPct} unit="%" value={String(imposto.pct).replace('.', ',')} onChange={(v) => { const p = n(v); if (Number.isFinite(p) && p >= 0 && p < 100) onImposto({ regime: 'simples', pct: p }) }} />
          )}
          <p className="note">O imposto entra no lucro dos pedidos novos e no preço por canal. O DAS do MEI é custo fixo do mês, não de cada peça. Na dúvida sobre o percentual, pergunte ao seu contador.</p>
        </section>
      </div>
    </>
  )
}

const pctN = (x: number) => `${numero(Math.round(x * 100) || 0, 0)}%` // sem "-0%"

/** Fase 2: onde vender. Para um produto, o preço de cada canal para a mesma margem, quanto você recebe e as zonas mortas. */
function OndeVender({ canais, produtos, imposto }: { canais: Canal[]; produtos: Linha[]; imposto: Imposto }) {
  const ultimos = useMemo(() => groupVersions(produtos).map((g) => g.latest), [produtos])
  const [ref, setRef] = useState(ultimos[0]?.id ?? '')
  const l = ultimos.find((x) => x.id === ref)
  const base = l ? (l.priceIsSuggested ? l.suggested : l.price) : 0
  const [custo, setCusto] = useState('')
  const [margem, setMargem] = useState('')
  const [teste, setTeste] = useState('')
  const [meta, setMeta] = useState(readMetaCanais)
  const metaP = Number.isFinite(n(meta)) && n(meta) >= 0 && n(meta) < 100 ? n(meta) : 30
  const matriz = useMemo(() => matrizProdutos(ultimos.map((x) => ({ id: x.id, nome: x.name, custo: x.unit, preco: x.priceIsSuggested ? x.suggested : x.price })), canais, metaP, imposto), [ultimos, canais, metaP, imposto])
  const abrirProduto = (id: string) => { setRef(id); setCusto(''); setMargem(''); setTeste(''); document.getElementById('onde-topo')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }
  const custoC = custo.trim() ? cents(custo) : l?.unit ?? NaN
  const margemP = margem.trim() ? n(margem) : l && base > 0 ? Math.max(0, Math.round(((base - l.unit) / base) * 100)) : 30
  const testeC = teste.trim() ? cents(teste) : NaN
  const ok = Number.isFinite(custoC) && custoC > 0 && Number.isFinite(margemP) && margemP >= 0 && margemP < 100
  const linhas = ok ? canais.map((c) => {
    const p = precoParaMargem(c, custoC, margemP, imposto)
    const min = precoMinimo(c, custoC, imposto)
    const pt = Number.isFinite(testeC) && testeC > 0 ? testeC : null
    return { c, p, min, rec: p !== null ? recebeItem(c, p, imposto) : null, taxa: p !== null ? taxaItem(c, p) : null,
      lucroTeste: pt !== null ? recebeItem(c, pt, imposto) - custoC : null, zonaTeste: pt !== null ? naZonaMorta(c, pt, imposto) : undefined }
  }) : []
  const melhorTeste = linhas.filter((x) => x.lucroTeste !== null).sort((a, b) => b.lucroTeste! - a.lucroTeste!)[0]
  const maisBarato = linhas.filter((x) => x.p !== null).sort((a, b) => a.p! - b.p!)[0]
  return (
    <>
      <section className="card2" id="onde-topo">
        <h2>Produto</h2>
        <p className="note">O preço de cada canal para você ter a mesma margem, já com as taxas do canal{imposto.regime === 'simples' ? ' e o imposto' : ''}. E, se você digitar um preço, quanto sobra em cada canal.</p>
        <div className="quad">
          <Fld label="Produto salvo" info={AJUDA.produtoPedido}>
            <select value={ref} onChange={(e) => { setRef(e.target.value); setCusto(''); setMargem('') }}>
              <option value="">Digitar o custo</option>
              {ultimos.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </Fld>
          <Fld label="Custo de uma peça" info={AJUDA.custoPedido} unit="R$" value={custo || (l ? t(l.unit) : '')} onChange={setCusto} />
          <Fld label="Margem desejada" info={AJUDA.marginPct} unit="%" value={margem || String(margemP)} onChange={setMargem} />
          <Fld label="Testar um preço (opcional)" info={AJUDA.testarPreco} unit="R$" value={teste} onChange={setTeste} placeholder={base ? t(base) : ''} />
        </div>
      </section>
      {!ok ? <Aviso info="Escolha um produto salvo ou digite o custo de uma peça." /> : (
        <>
          {maisBarato && <Aviso info={`Para ${numero(margemP, 0)}% de margem, o menor preço é em ${maisBarato.c.nome}: ${money(maisBarato.p!)}.${melhorTeste ? ` A ${money(testeC)}, sobra mais em ${melhorTeste.c.nome} (${money(melhorTeste.lucroTeste!)} de lucro por peça).` : ''}`} />}
          <Tabela chave={(x) => x.c.id} linhas={linhas} colunas={[
            { titulo: 'Canal', cel: (x) => <strong>{x.c.nome}</strong> },
            { titulo: `Preço para ${numero(margemP, 0)}% de margem`, cel: (x) => (x.p === null ? 'Não dá: as taxas e a margem passam de 100%' : <strong>{money(x.p)}</strong>) },
            { titulo: 'Taxas nesse preço', cel: (x) => (x.taxa === null ? '-' : money(x.taxa)) },
            { titulo: 'Você recebe', cel: (x) => (x.rec === null ? '-' : money(x.rec)) },
            { titulo: 'Mínimo sem prejuízo', cel: (x) => (x.min === null ? '-' : money(x.min)) },
            ...(Number.isFinite(testeC) && testeC > 0 ? [{ titulo: `Lucro a ${money(testeC)}`, cel: (x: (typeof linhas)[number]) => <span className={x.lucroTeste! < 0 ? 'loss' : ''}>{money(x.lucroTeste!)}{x.zonaTeste ? ` (zona morta até ${money(x.zonaTeste[1])})` : ''}</span> }] : []),
          ]} />
          <p className="note">Zona morta: faixa de preço em que você recebe menos do que cobrando um pouco abaixo (ex.: Shopee de R$ 80 a R$ 87,77 rende menos que R$ 79,99). O preço sugerido já pula essas faixas.</p>
        </>
      )}
      {matriz.length > 0 && (
        <section className="card2 matriz">
          <div className="row analise-topo">
            <h2>Todos os produtos em cada canal</h2>
            <div className="metafld"><Fld label="Meta de margem" info={AJUDA.metaCanais} unit="%" value={meta} onChange={(v) => { setMeta(v); writeMetaCanais(v) }} /></div>
          </div>
          <p className="note">Vendendo cada produto pelo preço dele, quanto sobra em cada canal. <span className="sinal bom">verde</span> bate a meta, <span className="sinal atencao">amarelo</span> lucra abaixo da meta, <span className="sinal ruim">vermelho</span> dá prejuízo. Toque no produto para ver o preço certo de cada canal.</p>
          <ul className="frases">{canais.map((c) => <li key={c.id}><SeloCanal nome={c.nome} /> {c.nome}: <strong>{batemMeta(matriz, c.id)} de {matriz.length}</strong> produtos batem {numero(metaP, 0)}%</li>)}</ul>
          <Tabela chave={(x) => x.id} linhas={matriz} colunas={[
            { titulo: 'Produto', cel: (x) => <button type="button" className="linkish" onClick={() => abrirProduto(x.id)}>{x.nome}</button> },
            { titulo: 'Preço', cel: (x) => money(x.preco) },
            ...canais.map((c) => ({ titulo: c.nome, cel: (x: (typeof matriz)[number]) => {
              const k = x.canais.find((y) => y.canalId === c.id)!
              return <span className={`sinal ${k.sinal}${x.melhor === c.id ? ' melhor' : ''}`} title={k.precoMeta !== null && k.sinal !== 'bom' ? `Para ${numero(metaP, 0)}%: ${money(k.precoMeta)}` : undefined}>
                <strong>{money(k.lucro)}</strong> <small>{pctN(k.margem)}</small>{k.sinal !== 'bom' && k.precoMeta !== null && <small className="meta"> meta a {money(k.precoMeta)}</small>}
              </span>
            } })),
          ]} />
          <p className="note">Lucro por peça já sem as taxas do canal{imposto.regime === 'simples' ? ' e o imposto' : ''}. O preço é o salvo no cálculo do produto; o contorno marca o canal onde sobra mais.</p>
        </section>
      )}
    </>
  )
}
