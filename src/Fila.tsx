// Produção por impressora (docs/PLANO_PRODUTO.md, fase 5): o que falta imprimir para os pedidos, a fila de cada máquina,
// o aviso quando duas impressoras disputam a mesma cor e o "Imprimi" que desconta os rolos.
import { useState } from 'react'
import { Aviso } from './Aviso'
import { DateParts, Fld } from './Campos'
import { AcoesFicha, Ficha, FormComLista, irParaTopo, ListaLateral, TituloLista, useFormLista } from './FormLista'
import type { Sinal } from './FichaBase'
import { ICONES } from './Icones'
import { Numeros } from './Numeros'
import { ListaFaltas } from './Pendencias'
import { AJUDA } from './ajuda'
import { consumir, desfazer, type Registro } from './domain/consumo'
import { avisosDeCor, custoMaquina, faltaImprimir, faltasFila, horasDoItem, impressoesPara, partesDoProduto, produtosDaFila, STATUS_FILA, usosDoItem, type ItemFila, type ItemFilaDraft, type StatusFila } from './domain/fila'
import type { Filament } from './domain/filament'
import type { Pedido } from './domain/pedidos'
import type { UserPrinter } from './domain/printers'
import type { SavedProduct } from './domain/product'
import { hojeISO } from './domain/pedidos'
import type { Linha } from './domain/trabalhos'
import { diaBR, money, numero } from './format'
import { usePalco } from './Layout'
import { PalcoTopo, TrilhasImpressora } from './Palco'
import { trilhas } from './domain/palco'

type Form = { impressoraId: string; dia: string; produto: string; parte: string; impressoes: string; pedido: string }
const amanha = () => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10) }
const horasTexto = (h: number) => { const m = Math.round(h * 60); return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min` }
// Impressão única: a parte tem o nome do produto, então mostra uma vez só.
const nomeItem = (produto: string, parte: string) => (produto.trim().toLowerCase() === parte.trim().toLowerCase() ? produto : `${parte} · ${produto}`)
const ROTULO = Object.fromEntries(STATUS_FILA.map((s) => [s.value, s.label])) as Record<StatusFila, string>

export function Fila({ list, onAdd, onUpdate, onRemove, msg, printers, rolos, onRolos, pedidos, produtos, linhas, tarifa }: {
  list: ItemFila[]; onAdd: (d: ItemFilaDraft) => Promise<void>; onUpdate: (x: ItemFila) => Promise<void>; onRemove: (id: string) => void; msg: string
  printers: UserPrinter[]; rolos: Filament[]; onRolos: (alterados: Filament[]) => Promise<void>
  pedidos: Pedido[]; produtos: SavedProduct[]; linhas: Linha[]; tarifa: number
}) {
  const hoje = hojeISO()
  const [filtro, setFiltro] = useState<string>('proximos') // 'proximos' | 'feitos' | 'todos' | id da impressora
  const vazio = (): Form => ({ impressoraId: printers[0]?.id ?? '', dia: hoje, produto: '', parte: '', impressoes: '1', pedido: '0' })
  const partesDe = (nome: string) => (nome ? partesDoProduto(nome, produtos, linhas) : [])
  // Do formulário para o item: o gasto de uma impressão vem da parte do produto (versão mais nova).
  const paraDraft = (f: Form, base?: ItemFila): ItemFilaDraft => {
    const pt = partesDe(f.produto).find((p) => p.parte === f.parte)
    const prn = printers.find((p) => p.id === f.impressoraId)
    return {
      impressoraId: f.impressoraId, impressora: prn?.name ?? base?.impressora ?? '', dia: f.dia, produto: f.produto, parte: f.parte,
      impressoes: f.impressoes.trim() === '' ? NaN : Number(f.impressoes), pedido: Number(f.pedido) || 0,
      pecasPorImpressao: pt?.pecasPorImpressao ?? base?.pecasPorImpressao ?? 1, horas: pt?.horas ?? base?.horas ?? 0, cores: pt?.cores ?? base?.cores ?? [],
      status: base?.status ?? 'fila', descontos: base?.descontos ?? [],
    }
  }
  const fl = useFormLista<Form, ItemFila>({ itens: list, vazio, prefixo: 'fila', faltas: (f) => faltasFila(paraDraft(f)),
    paraForm: (x) => ({ impressoraId: x.impressoraId, dia: x.dia, produto: x.produto, parte: x.parte, impressoes: String(x.impressoes), pedido: String(x.pedido) }),
    gravar: (f, id) => { const base = id ? list.find((x) => x.id === id) : undefined; return id && base ? onUpdate({ ...paraDraft(f, base), id }) : onAdd(paraDraft(f)) },
    depoisDeNovo: (f) => ({ ...vazio(), impressoraId: f.impressoraId, dia: f.dia }) })
  const { f, setF, c } = fl
  const partes = partesDe(f.produto)
  const parte = partes.find((p) => p.parte === f.parte)
  const n = Number(f.impressoes) || 0
  const faltas = faltaImprimir(pedidos, list, produtos, linhas)
  const avisos = avisosDeCor(list.filter((x) => x.dia >= hoje), rolos)
  const abertos = pedidos.filter((p) => p.status === 'confirmado' || p.status === 'producao')

  const porNaFila = (x: (typeof faltas)[number]) => {
    fl.preencher({ ...vazio(), impressoraId: f.impressoraId || printers[0]?.id || '', dia: f.dia || hoje, produto: x.produto, parte: x.parte.parte,
      impressoes: String(impressoesPara(x.falta, x.parte.pecasPorImpressao)), pedido: String(x.pedido) })
    fl.setNota(`Pedido #${x.pedido}: faltam ${x.falta} ${x.falta === 1 ? 'peça' : 'peças'} de ${x.parte.parte}. Escolha a impressora e o dia, e salve.`)
    irParaTopo(fl.formId)
  }
  const palco = usePalco()
  // Palco: um toque na impressora põe na fila o que falta (hoje, com as placas necessárias).
  const porDireto = async (x: (typeof faltas)[number], impressoraId: string) => {
    const d = paraDraft({ impressoraId, dia: hoje, produto: x.produto, parte: x.parte.parte, impressoes: String(impressoesPara(x.falta, x.parte.pecasPorImpressao)), pedido: String(x.pedido) })
    try { await onAdd(d); fl.setNota(`${nomeItem(x.produto, x.parte.parte)} foi para a fila da ${d.impressora}, hoje. Para tirar ou mudar o dia, toque nela na fila.`) } catch (e) { fl.setNota((e as Error).message) }
  }
  const mudar = async (x: ItemFila, status: StatusFila) => { await onUpdate({ ...x, status }) }
  // Imprimi: desconta os rolos (purga e torre inclusas) e guarda o que saiu, para desfazer.
  const imprimi = async (x: ItemFila) => {
    const r = consumir(rolos, usosDoItem(x))
    const alterados = r.rolos.filter((y, i) => y !== rolos[i])
    if (alterados.length) await onRolos(alterados)
    await onUpdate({ ...x, status: 'feito', descontos: r.descontos })
    fl.setNota(`Feito: ${numero(r.descontos.reduce((t, d) => t + d.g, 0), 0)} g descontados dos rolos.${r.faltou.length ? ` Sem rolo para: ${r.faltou.map((u) => `${u.cor} (${Math.round(u.g)} g)`).join(', ')}.` : ''}`)
  }
  const desfazerFeito = async (x: ItemFila) => {
    const volta = desfazer(rolos, { descontos: x.descontos } as Registro)
    const alterados = volta.filter((y, i) => y !== rolos[i])
    if (alterados.length) await onRolos(alterados)
    await onUpdate({ ...x, status: 'fila', descontos: [] })
    fl.setNota('Voltou para a fila e os gramas voltaram aos rolos.')
  }

  const visiveis = list.filter((x) => filtro === 'todos' ? true : filtro === 'feitos' ? x.status === 'feito' : filtro === 'proximos' ? x.status !== 'feito' : x.impressoraId === filtro && x.status !== 'feito')
  const prn = (x: ItemFila) => printers.find((p) => p.id === x.impressoraId)
  const ficha = (x: ItemFila) => {
    const custo = custoMaquina(x, prn(x), tarifa)
    const g = x.cores.reduce((t, k) => t + k.g, 0) * x.impressoes
    const av = avisos.filter((a) => a.dia === x.dia && x.cores.some((k) => k.cor.toLowerCase() === a.cor.toLowerCase()))
    return (
      <Ficha id={fl.fichaId} titulo={nomeItem(x.produto, x.parte)} sub={`${x.impressora} · ${diaBR(x.dia)}`}
        selo={<span className={`pill st-${x.status === 'feito' ? 'entregue' : x.status === 'imprimindo' ? 'producao' : 'confirmado'}`}>{ROTULO[x.status]}</span>}
        resumo={[
          { rotulo: 'Peças', valor: x.impressoes * x.pecasPorImpressao, sub: `${x.impressoes} ${x.impressoes === 1 ? 'impressão' : 'impressões'} de ${x.pecasPorImpressao}` },
          { rotulo: 'Tempo de máquina', valor: horasTexto(horasDoItem(x)) },
          { rotulo: 'Filamento', valor: `${numero(g, 0)} g`, sub: 'com purga e torre' },
          ...(custo ? [{ rotulo: 'Energia e desgaste', valor: money(custo.energia + custo.desgaste), sub: `energia ${money(custo.energia)}` }] : []),
        ]}
        linhas={[
        { rotulo: 'Cores', valor: x.cores.length ? x.cores.map((k) => `${k.cor || 'sem cor'} ${numero(k.g * x.impressoes, 0)} g`).join(' · ') : 'parte sem peso' },
        { rotulo: 'Pedido', valor: x.pedido ? `#${x.pedido}${pedidos.find((p) => p.numero === x.pedido) ? ` · ${pedidos.find((p) => p.numero === x.pedido)!.clienteNome}` : ''}` : 'para estoque' },
        { rotulo: 'Saiu dos rolos', valor: x.descontos.length ? x.descontos.map((d) => `${d.nome} −${numero(d.g, 0)} g`).join(', ') : '' },
      ]} acoes={<>
        {x.status === 'fila' && <button type="button" onClick={() => void mudar(x, 'imprimindo')}>Comecei a imprimir</button>}
        {x.status !== 'feito' && <button type="button" className="primary" onClick={() => void imprimi(x)}>{ICONES.check}<span>Imprimi</span></button>}
        {x.status === 'feito' && <button type="button" onClick={() => void desfazerFeito(x)}>Desfazer (volta para a fila)</button>}
        <AcoesFicha nome={`${x.parte} na ${x.impressora}`} onEditar={x.status === 'feito' ? undefined : () => fl.editar(x)} onExcluir={() => { onRemove(x.id); fl.fechar() }} onNovo={fl.novo} novoLabel="Pôr outra na fila" />
      </>}>
        {av.map((a) => <p key={a.texto} className="loss">{a.texto}</p>)}
        {x.status !== 'feito' && x.cores.some((k) => !k.cor.trim()) && <p className="note">Este produto não tem a cor informada (veio da Calculadora): o "Imprimi" não desconta rolos dessa parte. Informe a cor no produto para descontar.</p>}
        {x.status !== 'feito' && <p className="note">"Imprimi" desconta os gramas do rolo em uso de cada cor. Imprimiu em outra máquina? Edite e troque a impressora: o custo acompanha.</p>}
      </Ficha>
    )
  }

  const fila = trilhas(printers, list)
  const faltam = faltas.reduce((t, x) => t + x.falta, 0)
  const gasto = [...list.filter((x) => x.status !== 'feito').reduce((m, x) => { for (const k of x.cores) m.set(k.cor || 'Sem cor', (m.get(k.cor || 'Sem cor') ?? 0) + k.g * x.impressoes); return m }, new Map<string, number>())].filter(([, g]) => g > 0).sort((a, b) => b[1] - a[1])
  const faltaPainel = palco && !fl.aberto && !fl.editando && faltas.length > 0 && (
    <section className="card2 faltap"><h2>Falta imprimir para os pedidos</h2>
      <ul>{faltas.map((x) => (
        <li key={`${x.pedido}-${x.produto}-${x.parte.parte}`}>
          <p><strong>{nomeItem(x.produto, x.parte.parte)}</strong><strong>{x.falta} un</strong></p>
          <small>#{x.pedido} {x.cliente}{x.entrega ? `, entrega ${diaBR(x.entrega)}` : ''}{x.parte.aCalcular ? '. Parte ainda sem custo' : `. ${impressoesPara(x.falta, x.parte.pecasPorImpressao)} × ${horasTexto(x.parte.horas)}`}</small>
          <div className="faltap-imp" role="group" aria-label={`Pôr ${x.parte.parte} na fila de`}>{printers.map((p) => <button type="button" key={p.id} onClick={() => void porDireto(x, p.id)}>{p.name}</button>)}</div>
        </li>))}</ul>
    </section>
  )
  return (
    <>
      {!palco && <Numeros itens={[
        { valor: list.filter((x) => x.dia === hoje && x.status !== 'feito').length, rotulo: 'na fila hoje' },
        { valor: list.filter((x) => x.status === 'imprimindo').length, rotulo: 'imprimindo' },
        { valor: faltas.reduce((t, x) => t + x.falta, 0), rotulo: 'peças faltando nos pedidos' },
        { valor: avisos.length, rotulo: 'avisos de cor', ruim: avisos.length > 0 },
      ]} />}
      {avisos.length > 0 && (
        <section className="card2 avisopartes ruim" role="status"><h2>Avisos de cor</h2>
          <ul>{avisos.map((a) => <li key={`${a.dia}-${a.texto}`}><strong>{diaBR(a.dia)}:</strong> {a.texto}</li>)}</ul></section>
      )}
      {!palco && faltas.length > 0 && (
        <section className="card2"><h2>Falta imprimir para os pedidos <span className="note">({faltas.length})</span></h2>
          <ListaLateral onAbrir={(id) => { const x = faltas[Number(id)]; if (x) porNaFila(x) }} rotulo={(k) => `Pôr na fila: ${faltas[Number(k.id)]?.parte.parte}`}
            itens={faltas.map((x, i) => ({ id: String(i), titulo: `#${x.pedido} ${x.cliente} · ${nomeItem(x.produto, x.parte.parte)}`,
              sub: `faltam ${x.falta} de ${x.precisa}${x.naFila ? ` (${x.naFila} já na fila)` : ''}${x.entrega ? ` · entrega ${diaBR(x.entrega)}` : ''}${x.parte.aCalcular ? ' · parte ainda sem custo' : ''}`,
              nota: 'pôr na fila' }))} />
        </section>
      )}
      <FormComLista janela={fl.troca.janela} form={fl.aberto ? ficha(fl.aberto) : <>{faltaPainel}
        <section className="card2" id={fl.formId} tabIndex={-1}>
          <h2>{fl.editando ? 'Mudar impressão' : 'Pôr na fila'}</h2>
          {!printers.length && <p className="loss">Cadastre suas impressoras em <a href="#/impressoras">Impressoras</a> (ex.: Kobra X A1, Kobra X A2).</p>}
          <form onSubmit={(e) => { e.preventDefault(); void fl.salvar() }} noValidate>
            <div className="pair">
              <Fld id={c.id('impressora')} missing={c.falta('impressora')} label="Impressora" info={AJUDA.impressoraFila}>
                <select value={f.impressoraId} onChange={(e) => setF({ ...f, impressoraId: e.target.value })}>
                  <option value="">Escolher</option>
                  {printers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </Fld>
              <DateParts id={c.id('dia')} missing={c.falta('dia')} legend="Dia" info={AJUDA.diaFila} value={f.dia} onChange={(v) => setF({ ...f, dia: v })} />
            </div>
            <p className="rowacts inline"><button type="button" className="linkish" onClick={() => setF({ ...f, dia: hoje })}>Hoje</button> <button type="button" className="linkish" onClick={() => setF({ ...f, dia: amanha() })}>Amanhã</button></p>
            <div className="pair">
              <Fld id={c.id('produto')} missing={c.falta('produto')} label="Produto" info={AJUDA.produtoFila}>
                <select value={f.produto} onChange={(e) => { const ps = partesDe(e.target.value); setF({ ...f, produto: e.target.value, parte: ps.length === 1 ? ps[0].parte : '' }) }}>
                  <option value="">Escolher</option>
                  {produtosDaFila(linhas).map((nome) => <option key={nome} value={nome}>{nome}</option>)}
                </select>
              </Fld>
              <Fld id={c.id('parte')} missing={c.falta('parte')} label="Parte" info={AJUDA.parteFila}>
                <select value={f.parte} onChange={(e) => setF({ ...f, parte: e.target.value })} disabled={!partes.length}>
                  <option value="">{f.produto ? 'Escolher' : 'Escolha o produto'}</option>
                  {partes.map((p) => <option key={p.parte} value={p.parte}>{p.parte}{p.aCalcular ? ' (sem custo)' : ''}</option>)}
                </select>
              </Fld>
            </div>
            <div className="pair">
              <Fld id={c.id('impressoes')} missing={c.falta('impressoes')} label="Impressões (placas)" info={AJUDA.impressoesFila} mode="numeric" unit="×" value={f.impressoes} onChange={(v) => setF({ ...f, impressoes: v })} />
              <Fld id={c.id('pedido')} label="Pedido" info={AJUDA.pedidoFila}>
                <select value={f.pedido} onChange={(e) => setF({ ...f, pedido: e.target.value })}>
                  <option value="0">Para estoque (sem pedido)</option>
                  {abertos.map((p) => <option key={p.id} value={String(p.numero)}>#{p.numero} · {p.clienteNome}</option>)}
                  {f.pedido !== '0' && !abertos.some((p) => String(p.numero) === f.pedido) && <option value={f.pedido}>#{f.pedido}</option>}
                </select>
              </Fld>
            </div>
            {parte && n > 0 && <p className="note">= {n * parte.pecasPorImpressao} {n * parte.pecasPorImpressao === 1 ? 'peça' : 'peças'} · {horasTexto(parte.horas * n)} de máquina · {parte.cores.map((k) => `${k.cor ? `${k.cor} ` : ''}${numero(k.g * n, 0)} g`).join(', ') || 'parte sem peso ainda'}</p>}
            {parte?.aCalcular && <p className="note">Esta parte ainda não tem tempo e peso. Calcule em <a href="#/produto">Produto</a> para a fila mostrar o filamento e o custo.</p>}
            <ListaFaltas faltas={c.mostrar} prefixo="fila" />
            <p className="rowacts">
              <button type="submit" className="primary">{fl.editando ? 'Salvar alterações' : 'Pôr na fila'}</button>
              {fl.editando && <button type="button" onClick={fl.cancelar}>Cancelar</button>}
            </p>
            <Aviso info={fl.nota} />
          </form>
        </section>
      </>} lista={<>
        {palco && <>
          <PalcoTopo rotulo="Peças dos pedidos sem lugar na fila" numero={`${faltam} ${faltam === 1 ? 'peça' : 'peças'}`} acao={<button type="button" className="primary" onClick={fl.novo}>{ICONES.mais}<span>Pôr na fila</span></button>}
            dados={[{ rotulo: 'Na fila hoje', valor: list.filter((x) => x.dia === hoje && x.status !== 'feito').length }, { rotulo: 'Imprimindo', valor: list.filter((x) => x.status === 'imprimindo').length }, { rotulo: 'Avisos de cor', valor: avisos.length, sinal: avisos.length ? 'ruim' : undefined }]} />
          {fila.trilhas.length > 0 && <TrilhasImpressora trilhas={fila.trilhas} regua={fila.regua} ativo={fl.modo.tipo === 'novo' ? null : fl.modo.id} nome={(x) => nomeItem(x.produto, x.parte)} horas={horasTexto} onAbrir={fl.abrir} />}
          {gasto.length > 0 && <section className="card2 gastofila"><h2>Filamento que esta fila vai usar</h2><dl className="extrato">{gasto.map(([cor, g]) => <div key={cor}><dt>{cor}</dt><dd>{numero(g, 0)} g</dd></div>)}</dl></section>}
        </>}
        <section className="card2">
          <TituloLista titulo={palco ? 'Lista da fila' : 'Fila'} n={visiveis.length} />
          <div className="modes qafiltro" role="group" aria-label="Mostrar na fila">
            {[['proximos', 'A fazer'], ...printers.map((p) => [p.id, p.name]), ['feitos', 'Feitos'], ['todos', 'Todos']].map(([v, l]) => (
              <button type="button" key={v} aria-pressed={filtro === v} onClick={() => setFiltro(v)}>{l}</button>
            ))}
          </div>
          <Aviso erro={msg} info={fl.aberto ? fl.nota : ''} />
          {!visiveis.length ? <p className="note">{list.length ? 'Nada aqui neste filtro.' : 'Fila vazia. Use "Falta imprimir para os pedidos" ou o formulário ao lado.'}</p> : (
            <ListaLateral ativo={fl.modo.tipo === 'novo' ? null : fl.modo.id} destaque={fl.dest.destaque} onAbrir={fl.abrir} rotulo={(k) => { const x = list.find((y) => y.id === k.id); return `Abrir ${x?.parte} na ${x?.impressora}` }}
              itens={visiveis.map((x) => {
                const disputa = avisos.some((a) => a.dia === x.dia && x.status !== 'feito' && x.cores.some((k) => k.cor.toLowerCase() === a.cor.toLowerCase()))
                return { id: x.id, titulo: nomeItem(x.produto, x.parte), sub: `${x.dia === hoje ? 'Hoje' : diaBR(x.dia)} · ${x.impressora} · ${x.impressoes * x.pecasPorImpressao} ${x.impressoes * x.pecasPorImpressao === 1 ? 'peça' : 'peças'} · ${horasTexto(horasDoItem(x))}${x.pedido ? ` · pedido #${x.pedido}` : ''}`,
                  valor: <span className={`pill st-${x.status === 'feito' ? 'entregue' : x.status === 'imprimindo' ? 'producao' : 'confirmado'}`}>{ROTULO[x.status]}</span>,
                  nota: disputa ? <span className="loss">aviso de cor</span> : x.cores.map((k) => k.cor).join(', ') || undefined }
              })} />
          )}
        </section>
      </>} />
    </>
  )
}
