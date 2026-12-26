import { CampoCor } from './CampoCor'
import { usePalco } from './Layout'
import { Adicionar, Bloco } from './Repetir'
import { Aviso } from './Aviso'
import { EscolherFilamento, EscolherImpressora } from './Escolher'
import { Tabela } from './Tabela'
import { BotaoExcluir, BotaoConfirmar } from './Janela'
import { AcoesFicha, Ficha, FormComLista, irParaTopo, ListaLateral, TituloLista } from './FormLista'
import { groupVersions } from './domain/versions'
import { armazem } from './armazem'
import { salvando } from './salvamento'
import { Cabecalho } from './BuscaCampo'
import { useEffect, useRef, useState } from 'react'
import { calculateProduct, lineGrams, validateProduct, type ProductInput, type ProductResult, type SavedProduct } from './domain/product'
import { filamentLabel, pricePerKg as kgPrice, type Filament } from './domain/filament'
import { roloVigente } from './domain/consumo'
import { fromHMS, toHMS } from './domain/time'
import type { UserPrinter } from './domain/printers'
import type { Supply } from './domain/supply'
import { dataBR, dataHoraBR, money, numero, pct } from './format'
import { FichaProduto } from './FichaProduto'
import type { Canal, Imposto } from './domain/canais'
import type { Pedido } from './domain/pedidos'
import { readDraft, writeDraft } from './storage'
import { AJUDA, type AjudaKey } from './ajuda'
import { Fld, Info, QuickAdd, Segmentos } from './Campos'
import { familiaDe, frasesComparacao, nomeVariacao, SEP, variacoesDe, type Comparacao } from './domain/variacoes'
import type { Kind } from './domain/saved'
import { QuickFilament, QuickPrinter } from './Rapido'
import { SecaoItens, type ItemF } from './Itens'
import { titleCase } from './domain/texto'
import type { Linha } from './domain/trabalhos'
import { Acao, ICONES } from './Icones'
import { irParaCampo, Pendencias, useAtalhoBusca, type FieldItem } from './Pendencias'
import type { FilamentDraft } from './domain/filament'
import type { UserPrinterDraft } from './domain/printers'
import type { SupplyDraft } from './domain/supply'
import { ImportGcode } from './ImportGcode'
import { FichaImpressaoView } from './FichaImpressaoView'
import type { FichaImpressao } from './domain/fichaImpressao'
import type { GcodeResult } from './domain/gcode'

type LineF = { color: string; fil: string; price: string; model: string; flushed: string; tower: string }
type PrnF = { name: string; watts: string; price: string; life: string }
type PartF = { name: string; h: string; m: string; s: string; pieces: string; per: string; finish?: string; printer?: PrnF; lines: LineF[]; ficha?: FichaImpressao }
type BoughtF = ItemF
type ShopF = { watts: string; tariff: string; printerPrice: string; life: string; laborMin: string; laborRate: string; fail: string; margin: string; sold: string }
type State = { parts: PartF[]; bought: BoughtF[]; shop: ShopF; printer: string }

const newLine = (): LineF => ({ color: '', fil: '', price: '', model: '', flushed: '', tower: '' })
const newPart = (): PartF => ({ name: '', h: '0', m: '0', s: '0', pieces: '1', per: '1', finish: '0', lines: [newLine()] })
const initial = (): State => ({
  parts: [newPart()], bought: [], printer: '',
  shop: { watts: '150', tariff: '1,03', printerPrice: '3500', life: '3000', laborMin: '10', laborRate: '20', fail: '10', margin: '50', sold: '' },
})
// Campos obrigatórios: quando vazios ou inválidos, ficam em laranja.
const REQUIRED = new Set(['Nome da parte', 'Peças por impressão', 'Peças por produto', 'Preço do filamento', 'Item', 'Preço de cada', 'Quantidade', 'Consumo médio', 'Tarifa de energia', 'Preço da impressora', 'Vida útil estimada', 'Montagem do produto', 'Acabamento por peça', 'Valor da sua hora', 'Impressões que falham', 'Margem desejada'])
const bad = (v: string) => v.trim() === '' || Number.isNaN(Number(v.replace(',', '.')))
// Seções do produto aberto (lista ao lado): resumo, cada parte, itens comprados e montagem/venda.
type Sec = string // 'resumo' | 'parte-N' | 'itens' | 'venda'
// Leva a pessoa ao campo, abrindo a seção onde ele está.
const goTo = (el: HTMLElement, abrir: (t: Sec) => void) => irParaCampo(el, (t) => abrir(t))
const num = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')))
const grams = (s: string) => (s.trim() === '' ? 0 : num(s))
const t = (n: number) => String(n).replace('.', ',')

export function toInput(s: State): ProductInput {
  return {
    parts: s.parts.map((p) => ({
      name: p.name, hours: fromHMS(p.h, p.m, p.s), piecesPerPrint: num(p.pieces), perProduct: num(p.per), finishMinutes: (p.finish ?? '').trim() === '' ? 0 : num(p.finish!),
      ...(p.printer ? { printer: { name: p.printer.name, watts: num(p.printer.watts), price: num(p.printer.price), lifetimeHours: num(p.printer.life) } } : {}),
      ...(p.ficha ? { ficha: p.ficha } : {}),
      lines: p.lines.map((l) => ({ color: l.color, pricePerKg: num(l.price), modelG: grams(l.model), flushedG: grams(l.flushed), towerG: grams(l.tower) })),
    })),
    bought: s.bought.map((b) => ({ name: b.name, price: num(b.price), qty: num(b.qty) })),
    watts: num(s.shop.watts), tariff: num(s.shop.tariff), printerPrice: num(s.shop.printerPrice), lifetimeHours: num(s.shop.life),
    laborMinutes: num(s.shop.laborMin), laborRate: num(s.shop.laborRate), failurePct: num(s.shop.fail), marginPct: num(s.shop.margin),
    soldPrice: s.shop.sold.trim() === '' ? undefined : num(s.shop.sold),
  }
}

export function fromInput(i: ProductInput): State {
  return {
    printer: '',
    parts: i.parts.map((p) => {
      const { h, m, s } = toHMS(p.hours)
      return { name: p.name, h: String(h), m: String(m), s: String(s), pieces: String(p.piecesPerPrint), per: String(p.perProduct), finish: t(p.finishMinutes ?? 0),
        printer: p.printer ? { name: p.printer.name, watts: t(p.printer.watts), price: t(p.printer.price), life: t(p.printer.lifetimeHours) } : undefined,
        ...(p.ficha ? { ficha: p.ficha } : {}),
        lines: p.lines.map((l) => ({ color: l.color, fil: '', price: t(l.pricePerKg), model: t(l.modelG), flushed: t(l.flushedG), tower: t(l.towerG) })) }
    }),
    bought: i.bought.map((b) => ({ name: b.name, price: t(b.price), qty: String(b.qty) })),
    shop: { watts: t(i.watts), tariff: t(i.tariff), printerPrice: t(i.printerPrice), life: t(i.lifetimeHours), laborMin: t(i.laborMinutes),
      laborRate: t(i.laborRate), fail: t(i.failurePct), margin: t(i.marginPct), sold: i.soldPrice === undefined ? '' : t(i.soldPrice) },
  }
}

const loadDraft = (): State => {
  const d = readDraft() as State | null
  return d && Array.isArray(d.parts) && Array.isArray(d.bought) && d.shop && d.parts.every((p) => Array.isArray(p.lines)) ? d : initial()
}

type Props = {
  filaments: Filament[]; printers: UserPrinter[]; supplies?: Supply[]
  linhas: Linha[]; onSave: (name: string, i: ProductInput, kind: Kind) => Promise<void>; onAbrir: (l: Linha) => void; onApagar: (ls: Linha[]) => void
  aberto?: SavedProduct | null; onAberto?: () => void; msg: string
  semCusto?: { nome: string; pedidos: number[] }[]
  onUnica?: (nome: string) => void // produto de impressão única: vai para a Calculadora com o nome
  produtos?: SavedProduct[] // produtos salvos (para comparar variações)
  savedParts?: Linha[]
  onAddFilament?: (d: FilamentDraft) => Promise<void>; onAddPrinter?: (d: UserPrinterDraft) => Promise<void>; onAddSupply?: (d: SupplyDraft) => Promise<void>
  semGcode?: boolean // plano sem importação de G-code: mostra onde liberar
  canais?: Canal[]; imposto?: Imposto; meta?: number; pedidos?: Pedido[] | null // ficha do produto: quanto sobra por canal e como está vendendo
}

// Produto aberto no editor (fica no rascunho, para voltar de onde parou).
type Editor = { nome: string; kind: Kind; original?: string } | null // original: nome salvo (para saber se renomeou)
type NovaParte = { nome: string; per: string }
const novaParte = (): NovaParte => ({ nome: '', per: '1' })

/**
 * Produto (plano docs/PLANO_PRODUTO.md, fases 1 e 2). Padrão formulário + lista:
 * - sem produto aberto: cadastro (nome + "Impressão única" ou "Por partes", com as partes nomeadas já no cadastro) e a lista dos produtos;
 * - com produto aberto: a seção escolhida de um lado (resumo, parte, itens, montagem e venda) e a lista das seções do outro.
 * Parte só nomeada fica "a calcular": vira pendência até ter tempo e peso. Cada parte pode ter a sua impressora.
 */
export function Produto({ filaments, printers, supplies = [], linhas, onSave, onAbrir, onApagar, aberto, onAberto, msg, onAddFilament, onAddPrinter, onAddSupply, savedParts = [], semGcode, semCusto = [], onUnica, produtos = [], canais = [], imposto, meta = 30, pedidos }: Props) {
  const [s, setS] = useState<State>(loadDraft)
  const [ed, setEd] = useState<Editor>(() => {
    // Só volta aberto o produto que tinha nome (problema do dono, 05/12: um rascunho sem nome escondia a lista de produtos).
    try { const e = JSON.parse(armazem.getItem(EDITOR) ?? 'null'); if (e && typeof e.nome === 'string' && e.nome.trim()) return e } catch { /* sem armazenamento */ }
    return null
  })
  useEffect(() => { try { armazem.setItem(EDITOR, JSON.stringify(ed)) } catch { /* sem armazenamento */ } }, [ed])
  const [salvoComo, setSalvoComo] = useState(() => JSON.stringify(s)) // como estava no último salvar ou abrir
  const [sec, setSec] = useState<Sec>('resumo')
  const [quick, setQuick] = useState<{ kind: 'fil'; n: number; k: number } | { kind: 'prn'; n: number | null } | null>(null)
  const [saveMsg, setSaveMsg] = useState('')
  const [dlg, setPend] = useState<null | 'faltam' | 'busca'>(null)
  useAtalhoBusca(() => setPend('busca'))
  // Cadastro de produto novo
  const [cad, setCad] = useState<{ nome: string; modo: 'unica' | 'partes'; partes: NovaParte[]; familia: string; tipo: 'novo' | 'variacao' }>({ nome: '', modo: 'partes', partes: [novaParte()], familia: '', tipo: 'novo' })
  // Produto escolhido na lista: abre a ficha (só leitura) com Editar, Criar variação e Excluir (padrão formulário + lista, dono 05/12).
  const [verId, setVerId] = useState<string | null>(null)
  const [varDe, setVarDe] = useState<SavedProduct | null>(null) // "Criar variação" a partir da ficha
  const [novaVar, setNovaVar] = useState(false)
  const [cadMsg, setCadMsg] = useState('')
  const [miss, setMiss] = useState<Record<string, number>>({})
  useEffect(() => {
    const m: Record<string, number> = {}
    document.querySelectorAll<HTMLElement>('.prodsec[data-tab]').forEach((p) => { m[p.dataset.tab!] = p.querySelectorAll('.input.missing').length })
    setMiss((o) => (JSON.stringify(o) === JSON.stringify(m) ? o : m))
  })
  const nome = ed?.nome ?? ''
  const setNome = (n: string) => ed && setEd({ ...ed, nome: n })
  const renomeado = !!ed?.original && ed.nome.trim().toLowerCase() !== ed.original.trim().toLowerCase()
  const sujo = !!ed && (JSON.stringify(s) !== salvoComo || renomeado)
  const doSave = async () => {
    if (!ed) return
    try {
      // Mesmo nome = mesmo produto: o salvamento entra como nova versão no histórico.
      const n = linhas.filter((x) => x.name.trim().toLowerCase() === ed.nome.trim().toLowerCase()).length
      if (!ed.nome.trim()) { setSaveMsg('Dê um nome ao produto.'); return }
      if (renomeado && n) { setSaveMsg(`Já existe "${ed.nome.trim()}". Escolha outro nome.`); return }
      const antigas = renomeado ? linhas.filter((x) => x.name.trim().toLowerCase() === ed.original!.trim().toLowerCase()) : []
      await salvando(`Salvando ${ed.kind === 'parte' ? 'parte' : 'produto'}`, async (passo) => {
        passo('Conferindo o produto'); await onSave(ed.nome, toInput(s), ed.kind)
        if (antigas.length) { passo(`Tirando o nome antigo (${ed.original})`); onApagar(antigas) }
      })
      setSalvoComo(JSON.stringify(s)); setEd({ ...ed, original: ed.nome })
      setSaveMsg(antigas.length ? `Renomeado para "${titleCase(ed.nome)}". O histórico de versões recomeça com este nome.` : n ? `Salvo como versão ${n + 1} de "${titleCase(ed.nome)}". As anteriores ficam no histórico.` : 'Salvo.')
    } catch (e) { setSaveMsg((e as Error).message) }
  }
  // Abrir no editor (Editar da ficha, produto recém-criado, versão antiga).
  const [soLeitura, setSoLeitura] = useState(false)
  const editar = (sp: SavedProduct, leitura = false) => {
    setSoLeitura(leitura)
    const st = fromInput(sp.input)
    setS(st); setSalvoComo(JSON.stringify(st)); setEd({ nome: sp.name, kind: sp.kind === 'parte' ? 'parte' : 'produto', original: sp.name }); setSaveMsg(''); setVerId(null)
    setSec(st.parts.findIndex((p) => parteACalcularF(p)) >= 0 ? `parte-${st.parts.findIndex((p) => parteACalcularF(p))}` : 'resumo')
    irParaTopo('prod-secao')
  }
  // Vindo de outra tela (Painel, nome escolhido na Calculadora): mostra a ficha do produto.
  useEffect(() => {
    if (!aberto) return
    setEd(null); setVerId(aberto.id); setSaveMsg(''); onAberto?.(); irParaTopo('prod-ficha')
  }, [aberto]) // eslint-disable-line react-hooks/exhaustive-deps
  const sRef = useRef(s)
  sRef.current = s
  const pend = useRef<{ kind: 'fil' | 'prn'; name: string; n: number | null; k: number } | null>(null)
  useEffect(() => { writeDraft(s) }, [s])
  const input = toInput(s)
  const errors = validateProduct(input)
  const r: ProductResult | null = errors.length ? null : calculateProduct(input)

  const setPart = (n: number, patch: Partial<PartF>) => setS({ ...s, parts: s.parts.map((p, i) => (i === n ? { ...p, ...patch } : p)) })
  const setLine = (n: number, k: number, patch: Partial<LineF>) =>
    setPart(n, { lines: s.parts[n].lines.map((l, i) => (i === k ? { ...l, ...patch } : l)) })
  // Filamento: um preço por cor, aplicado a todas as partes que usam essa cor (como o fatiador).
  const colorKey = (l: LineF, n: number, k: number) => l.color.trim().toLowerCase() || `#${n}.${k}`
  const grupoDe = (n: number, k: number) => {
    const key = colorKey(s.parts[n].lines[k], n, k)
    const at: [number, number][] = []
    s.parts.forEach((p, a) => p.lines.forEach((l, b) => { if (colorKey(l, a, b) === key) at.push([a, b]) }))
    return { at }
  }
  const colorGroups = (() => {
    const m = new Map<string, { key: string; label: string; at: [number, number][] }>()
    s.parts.forEach((p, n) => p.lines.forEach((l, k) => {
      const key = colorKey(l, n, k)
      const g = m.get(key) ?? { key, label: l.color.trim() ? titleCase(l.color.trim()) : `Cor sem nome (parte ${n + 1})`, at: [] }
      g.at.push([n, k]); m.set(key, g)
    }))
    return [...m.values()]
  })()
  const setGroup = (g: { at: [number, number][] }, patch: Partial<LineF>) =>
    setS({ ...s, parts: s.parts.map((p, n) => ({ ...p, lines: p.lines.map((l, k) => (g.at.some(([a, b]) => a === n && b === k) ? { ...l, ...patch } : l)) })) })
  const pickGroup = (g: { at: [number, number][] }, id: string) => {
    const f = filaments.find((x) => x.id === id)
    setGroup(g, f ? { fil: id, price: t(kgPrice(f)) } : { fil: '' })
  }
  // G-code: várias de uma vez viram partes novas; numa parte, preenche só ela.
  const deGcode = (r: GcodeResult, nome: string, base?: PartF): PartF => {
    const { h, m, s: sec } = toHMS(r.hours)
    return { ...(base ?? newPart()), name: nome || r.name, h: String(h), m: String(m), s: String(sec), pieces: String(r.pieces ?? (base ? base.pieces : 1)),
      ficha: r.ficha ?? base?.ficha,
      lines: r.tools.map((tl) => {
        const f = roloVigente(filaments, tl.name)
        return { color: tl.name, fil: f?.id ?? '', price: f ? t(kgPrice(f)) : '', model: t(tl.modelG), flushed: t(tl.purgeG), tower: t(tl.towerG) }
      }) }
  }
  const importParts = (rs: GcodeResult[]) => {
    const fresh = (p: PartF) => !p.name.trim() && p.lines.every((l) => !l.model && !l.price && !l.color)
    const keep = s.parts.filter((p) => !fresh(p))
    setS({ ...s, parts: [...keep, ...rs.map((x) => deGcode(x, ''))] })
    setSec(`parte-${keep.length}`)
  }
  const importNaParte = (n: number, rs: GcodeResult[]) => { if (rs[0]) setPart(n, deGcode(rs[0], s.parts[n].name, s.parts[n])) }
  const setShop = (patch: Partial<ShopF>) => setS({ ...s, shop: { ...s.shop, ...patch } })
  const pickPrinter = (id: string) => {
    const p = printers.find((x) => x.id === id)
    setS({ ...s, printer: id, shop: p ? { ...s.shop, watts: t(p.watts), printerPrice: t(p.priceCents / 100), life: t(p.lifetimeHours) } : s.shop })
  }
  const prnF = (p: UserPrinter): PrnF => ({ name: p.name, watts: t(p.watts), price: t(p.priceCents / 100), life: t(p.lifetimeHours) })
  const pickPartPrinter = (n: number, id: string) => { const p = printers.find((x) => x.id === id); setPart(n, { printer: p ? prnF(p) : undefined }) }
  const nomeImpressoraProduto = printers.find((x) => x.id === s.printer)?.name
  const impressoraDa = (p: PartF) => p.printer?.name || nomeImpressoraProduto || 'impressora do produto'
  const field = (label: string, value: string, on: (v: string) => void, unit?: string, help?: AjudaKey, mode: 'decimal' | 'numeric' | 'text' = 'decimal', id?: string) => (
    <Fld id={id} label={label} info={help ? AJUDA[help] : undefined} unit={unit} value={value} onChange={on} mode={mode} missing={REQUIRED.has(label) && (mode === 'text' ? value.trim() === '' : bad(value))} />
  )
  // Depois do cadastro rápido, o item novo já fica escolhido no ponto de onde a pessoa saiu.
  useEffect(() => {
    const q = pend.current
    if (!q) return
    if (q.kind === 'fil') { const f = filaments.find((x) => x.name === q.name); if (f && q.n !== null) { pend.current = null; const cur = sRef.current; const key = cur.parts[q.n]?.lines[q.k]?.color.trim().toLowerCase() ?? ''; setS({ ...cur, parts: cur.parts.map((p, i) => ({ ...p, lines: p.lines.map((l, j) => ((i === q.n && j === q.k) || (key && l.color.trim().toLowerCase() === key) ? { ...l, fil: f.id, price: t(kgPrice(f)), color: l.color || f.color } : l)) })) }) } }
    if (q.kind === 'prn') {
      const p = printers.find((x) => x.name === q.name)
      if (p) { pend.current = null; const cur = sRef.current
        if (q.n === null) setS({ ...cur, printer: p.id, shop: { ...cur.shop, watts: t(p.watts), printerPrice: t(p.priceCents / 100), life: t(p.lifetimeHours) } })
        else setS({ ...cur, parts: cur.parts.map((x, i) => (i === q.n ? { ...x, printer: prnF(p) } : x)) }) }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filaments, printers, supplies])

  // Cadastro: impressão única vai para a Calculadora; por partes cria o produto com as partes "a calcular" e já salva.
  const criar = async () => {
    if (cad.tipo === 'variacao') {
      const base = produtoDaFamilia(cad.familia)
      if (!base) { setCadMsg('Escolha de qual produto é a variação.'); document.getElementById('cad-familia')?.focus(); return }
      if (!cad.nome.trim()) { setCadMsg('Dê um nome à variação. Ex.: Azul, Em partes, Multicor.'); document.getElementById('cad-nome')?.focus(); return }
      try { await criarVariacaoDe(base, cad.nome); setCad({ nome: '', modo: 'partes', partes: [novaParte()], familia: '', tipo: 'novo' }); setCadMsg('') } catch (e) { setCadMsg((e as Error).message) }
      return
    }
    const n = cad.nome.trim()
    if (!n) { setCadMsg('Dê um nome ao produto.'); document.getElementById('cad-nome')?.focus(); return }
    if (cad.modo === 'unica') { onUnica?.(n); return }
    const partes = cad.partes.filter((p) => p.nome.trim())
    if (!partes.length) { setCadMsg('Nomeie pelo menos uma parte. Ex.: Base, Corpo, Logo do time.'); document.getElementById('cad-parte-0')?.focus(); return }
    if (partes.some((p) => !(Number.isInteger(num(p.per)) && num(p.per) >= 1))) { setCadMsg('Peças por produto: um número inteiro, 1 ou mais.'); return }
    const st: State = { ...initial(), parts: partes.map((p) => ({ ...newPart(), name: p.nome.trim(), per: p.per.trim() || '1' })) }
    try {
      await onSave(n, toInput(st), 'produto')
      setS(st); setSalvoComo(JSON.stringify(st)); setEd({ nome: n, kind: 'produto', original: n }); setSec('parte-0')
      setCad({ nome: '', modo: 'partes', partes: [novaParte()], familia: '', tipo: 'novo' }); setCadMsg('')
      setSaveMsg(`Produto criado com ${partes.length} ${partes.length === 1 ? 'parte' : 'partes'} a calcular. Comece pela primeira.`)
      irParaTopo('prod-secao')
    } catch (e) { setCadMsg((e as Error).message) }
  }
  // Variações: mesma família (começo do nome, até o " · "). Comparação aparece quando há 2 ou mais.
  const familias = [...new Set(groupVersions(linhas).filter((g) => g.latest.kind === 'produto').map((g) => familiaDe(g.latest.name)))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const variacoes: Comparacao[] = ed ? variacoesDe(ed.nome, linhas, produtos) : []
  // Variação: cópia do produto base com o nome "Base · Variação"; abre no editor para mudar o que for diferente.
  const criarVariacaoDe = async (base: { name: string; input: ProductInput }, v: string) => {
    const n = nomeVariacao(base.name, v)
    if (linhas.some((l) => l.name.trim().toLowerCase() === n.toLowerCase())) throw new Error(`Já existe "${n}". Escolha outro nome para a variação.`)
    await onSave(n, base.input, 'produto')
    const st = fromInput(base.input)
    setS(st); setSalvoComo(JSON.stringify(st)); setEd({ nome: n, kind: 'produto', original: n }); setVerId(null); setSec('resumo'); irParaTopo('prod-secao')
    setSaveMsg(`Variação "${n}" criada como cópia de ${familiaDe(base.name)}. Mude o que for diferente (partes, cores, impressora) e salve.`)
  }
  const criarVariacao = async (v: string) => { if (ed) await criarVariacaoDe({ name: ed.nome, input: toInput(s) }, v) }
  // O produto "original" de uma família (sem variação no nome) ou, sem ele, a variação mais recente.
  const produtoDaFamilia = (fam: string) => {
    const f = fam.trim().toLowerCase(); if (!f) return undefined
    const daFam = produtos.filter((p) => p.kind !== 'parte' && familiaDe(p.name).toLowerCase() === f).sort((a, b) => b.savedAt.localeCompare(a.savedAt))
    return daFam.find((p) => p.name.trim().toLowerCase() === f) ?? daFam[0]
  }
  // Parte salva sozinha (ex.: "Troféu Microfone (Microfone)") vira um produto com ela como primeira parte.
  const produtoComParte = async (pt: SavedProduct) => {
    const m = pt.name.match(/^(.*?)\s*\(([^)]+)\)\s*$/)
    const nomeProd = (m ? m[1] : pt.name).replace(/\s*-\s*$/, '').trim()
    const nomeParte = m ? m[2].trim() : pt.input.parts[0]?.name === 'Lote' ? 'Parte 1' : pt.input.parts[0]?.name ?? 'Parte 1'
    const existe = produtos.find((p) => p.kind !== 'parte' && p.name.trim().toLowerCase() === nomeProd.toLowerCase())
    if (existe) { setVerId(existe.id); setSaveMsg(`Já existe o produto "${existe.name}". Abra para editar e use a parte salva em Itens comprados.`); return }
    const input: ProductInput = { ...pt.input, parts: pt.input.parts.map((x, i) => ({ ...x, name: pt.input.parts.length === 1 ? nomeParte : `${nomeParte} ${i + 1}` })) }
    await onSave(nomeProd, input, 'produto')
    editar({ id: '', name: nomeProd, kind: 'produto', input, savedAt: new Date().toISOString() } as SavedProduct)
    setSaveMsg(`Produto "${nomeProd}" criado com a parte ${nomeParte} já calculada. Adicione as outras partes na lista ao lado.`)
  }
  const fechar = () => {
    const atual = ed && linhas.find((l) => l.name.trim().toLowerCase() === ed.nome.trim().toLowerCase())
    setEd(null); setSaveMsg(''); setS(initial()); setSalvoComo(JSON.stringify(initial())); setVerId(atual ? atual.id : null)
  }
  const linhasDoProduto = ed ? linhas.filter((l) => l.name.trim().toLowerCase() === ed.nome.trim().toLowerCase()) : []

  // ---------- Coluna da lista ----------
  const grupos = groupVersions(linhas)
  const gProdutos = grupos.filter((g) => g.latest.kind !== 'parte')
  const gPartes = grupos.filter((g) => g.latest.kind === 'parte')
  const idAtivo = verId ?? (ed ? linhas.find((l) => l.name.trim().toLowerCase() === ed.nome.trim().toLowerCase())?.id : undefined)
  const escolher = (id: string) => {
    if (!linhas.some((x) => x.id === id)) return
    if (ed && sujo) { setSaveMsg('Salve ou feche o produto aberto antes de abrir outro.'); irParaTopo('prod-secao'); return }
    setEd(null); setSaveMsg(''); setVerId(id); irParaTopo('prod-ficha')
  }
  const tipoDe = (j: Linha) => j.kind === 'parte' ? 'Parte' : (j.origem === 'calculo' || produtos.some((p) => p.id === j.id && p.input.parts.length === 1 && p.input.parts[0].name === 'Lote')) ? 'Impressão única' : 'Por partes'
  const itemLista = (g: (typeof grupos)[number]) => {
    const j = g.latest
    const variacao = j.name.includes(SEP) ? `Variação de ${familiaDe(j.name)} · ` : ''
    return { id: j.id, titulo: j.name,
      sub: `${variacao}${tipoDe(j)}${g.history.length > 1 ? ` · ${g.history.length} versões` : ''} · ${dataBR(j.savedAt)}`,
      valor: money(j.unit), nota: j.faltam.length ? <span className="loss">falta calcular {j.faltam.length === 1 ? '1 parte' : `${j.faltam.length} partes`}</span> : j.pieces > 1 ? 'por peça' : undefined }
  }
  const listaProdutos = (
    <section className="card2">
      <TituloLista titulo="Meus produtos" n={gProdutos.length} />
      <Aviso erro={msg} />
      {semCusto.length > 0 && (
        <div className="semcusto">
          <h3>Dos pedidos, ainda sem custo</h3>
          <ListaLateral onAbrir={(id) => { setEd(null); setVerId(null); setCad({ ...cad, nome: id, tipo: 'novo' }); setCadMsg(''); irParaTopo('cad-nome') }} rotulo={(x) => `Cadastrar ${x.id}`}
            itens={semCusto.map((x) => ({ id: x.nome, titulo: x.nome, sub: `no pedido ${x.pedidos.map((n) => `#${n}`).join(', ')}`, nota: 'cadastrar' }))} />
        </div>
      )}
      {!gProdutos.length ? <p className="note">Nenhum produto ainda. Cadastre ao lado: o nome e, se for por partes, quais são as partes.</p>
        : <ListaLateral ativo={idAtivo} onAbrir={escolher} rotulo={(x) => `Ver ${linhas.find((l) => l.id === x.id)?.name}`} itens={gProdutos.map(itemLista)} />}
      {gPartes.length > 0 && (
        <details className="partes-soltas">
          <summary>Partes salvas sozinhas ({gPartes.length})</summary>
          <p className="note">Parte calculada na Calculadora. Aparece como opção ao montar um produto (Itens comprados, "parte já salva") ou vira um produto.</p>
          <ListaLateral ativo={idAtivo} onAbrir={escolher} rotulo={(x) => `Ver ${linhas.find((l) => l.id === x.id)?.name}`} itens={gPartes.map(itemLista)} />
        </details>
      )}
    </section>
  )
  const situacaoParte = (p: PartF) => (parteACalcularF(p) ? <span className="loss">falta calcular</span> : `${fmtTempo(fromHMS(p.h, p.m, p.s))} · ${impressoraDa(p)}`)
  const custoParte = (n: number) => { if (!r) return undefined; const ok = s.parts.filter((p) => !parteACalcularF(p)); const i = ok.indexOf(s.parts[n]); return i >= 0 ? money(r.parts[i].subtotal) : undefined }
  const listaSecoes = ed && (
    <section className="card2">
      <h2 className="secoes-tit"><span>{ed.nome || 'Produto sem nome'}</span>
        {sujo ? <BotaoConfirmar label="Fechar" titulo="Fechar sem salvar?" texto="As alterações que não foram salvas se perdem. O produto salvo continua na lista." acao="Fechar sem salvar" onConfirm={fechar} />
          : <button type="button" onClick={fechar}>Fechar</button>}</h2>
      <ListaLateral ativo={sec} onAbrir={(id) => { setSec(id); irParaTopo('prod-secao') }} rotulo={(x) => `Abrir ${typeof x.titulo === 'string' ? x.titulo : 'seção'}`}
        itens={[
          { id: 'resumo', titulo: 'Resumo do custo', sub: r ? (r.pendentes.length ? `incompleto: falta ${r.pendentes.join(', ')}` : 'tudo calculado') : 'falta preencher', valor: r ? money(r.total) : undefined },
          ...s.parts.map((p, n) => ({ id: `parte-${n}`, titulo: p.name.trim() ? titleCase(p.name.trim()) : `Parte ${n + 1}`, sub: <>{situacaoParte(p)}{Number(p.per) > 1 ? ` · ${p.per} por produto` : ''}</>, valor: custoParte(n),
            nota: miss[`parte-${n}`] && !parteACalcularF(p) ? <span className="loss">{miss[`parte-${n}`]} {miss[`parte-${n}`] === 1 ? 'campo' : 'campos'}</span> : undefined })),
          ...(variacoes.length >= 2 ? [{ id: 'variacoes', titulo: `Comparar variações (${variacoes.length})`, sub: variacoes.map((v) => v.variacao).join(', '), nota: 'lado a lado' }] : []),
          { id: 'itens', titulo: 'Itens comprados', sub: s.bought.length ? s.bought.map((b) => b.name).filter(Boolean).join(', ') : 'argola, caixa, parte já salva...', valor: r && s.bought.length ? money(r.bought) : undefined },
          { id: 'venda', titulo: 'Montagem, energia e venda', sub: `montagem ${s.shop.laborMin || 0} min · margem ${s.shop.margin || 0}%`, valor: r ? money(r.assembly) : undefined,
            nota: miss.venda ? <span className="loss">{miss.venda} {miss.venda === 1 ? 'campo' : 'campos'}</span> : undefined },
        ]} />
      <p className="rowacts">
        <Adicionar onClick={() => { setS({ ...s, parts: [...s.parts, newPart()] }); setSec(`parte-${s.parts.length}`); irParaTopo('prod-secao') }}>Parte</Adicionar>
      </p>
      {semGcode ? <p className="travado">Importar o G-code do fatiador faz parte do plano Comunidade. <a href="#/planos">Ver planos</a></p>
        : <ImportGcode multiple label="Importar G-code (vira parte nova)" onResults={(rs) => importParts(rs)} />}
    </section>
  )

  // Palco: ao entrar, mostra o produto mais novo (uma vez só). Quem chega para cadastrar ou editar não é interrompido.
  const palco = usePalco()
  const chegou = useRef(false)
  const primeiroProduto = gProdutos[0]?.latest.id
  useEffect(() => {
    if (!palco || chegou.current || !primeiroProduto) return
    chegou.current = true
    if (!ed && !verId && !cad.nome) setVerId(primeiroProduto)
  }, [palco, primeiroProduto]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- Ficha (só leitura) ----------
  const fichaVer = (() => {
    const l = verId ? linhas.find((x) => x.id === verId) : undefined
    if (!l) return null
    const sp = produtos.find((p) => p.id === l.id)
    const hist = linhas.filter((x) => x.name.trim().toLowerCase() === l.name.trim().toLowerCase())
    const res = sp && !validateProduct(sp.input).length ? calculateProduct(sp.input) : null
    const partes = sp ? sp.input.parts.filter((p) => !(sp.input.parts.length === 1 && p.name === 'Lote')) : []
    const novo = () => { setVerId(null); setCad({ nome: '', modo: 'partes', partes: [novaParte()], familia: '', tipo: 'novo' }); irParaTopo('cad-nome') }
    return (
      <FichaProduto l={l} tipo={tipoDe(l)} canais={canais} imposto={imposto} meta={meta} pedidos={pedidos ?? null}
        partes={partes.map((p) => {
          const falta = !(p.hours > 0) && p.lines.every((x) => !(x.modelG + x.flushedG + x.towerG > 0))
          const c = res?.parts.find((x) => x.name === p.name.trim())
          return { nome: p.name, sub: falta ? 'falta calcular' : `${fmtTempo(p.hours)}${p.perProduct > 1 ? ` · ${p.perProduct} por produto` : ''}`, custo: falta || !c ? null : c.subtotal, ficha: p.ficha }
        })}
        acoes={<>
        {l.kind !== 'parte' && sp && <button type="button" onClick={() => setVarDe(sp)}>{ICONES.duplicar}<span>Criar variação</span></button>}
        {l.kind === 'parte' && sp && <button type="button" onClick={() => void produtoComParte(sp).catch((e) => setSaveMsg((e as Error).message))}>{ICONES.mais}<span>Criar produto com esta parte</span></button>}
        <button type="button" onClick={() => { if (sp && produtoParaCalcLocal(sp.input) === null) editar(sp, true); else onAbrir(l) }}>{ICONES.calculadora}<span>Consultar custo</span></button>
        <AcoesFicha nome={l.name} onEditar={() => { if (sp) editar(sp); else onAbrir(l) }} onExcluir={() => { onApagar(hist); setVerId(null) }} onNovo={novo} novoLabel="Novo produto" />
      </>}>
        <p className="note fp-extra">{[l.name.includes(SEP) ? `Variação de ${familiaDe(l.name)}` : '', sp?.input.bought.length ? `Itens: ${sp.input.bought.map((b) => b.name).join(', ')}` : '',
          hist.length > 1 ? `${hist.length} versões, a última em ${dataHoraBR(l.savedAt)}` : `Salvo em ${dataHoraBR(l.savedAt)}`].filter(Boolean).join(' · ')}</p>
        {l.origem === 'calculo' && <p className="note">Cálculo antigo da Calculadora: Editar abre na Calculadora.</p>}
        {hist.length > 1 && <p className="note">Excluir apaga as {hist.length} versões.</p>}
        <Aviso info={saveMsg} />
      </FichaProduto>
    )
  })()

  // ---------- Coluna do formulário ----------
  const cadastro = (
    <section className="card2" id="prod-secao" tabIndex={-1}>
      <h2>Novo produto</h2>
      <form onSubmit={(e) => { e.preventDefault(); void criar() }} noValidate>
        {familias.length > 0 && (
          <Segmentos legend="O que você vai cadastrar" info={AJUDA.familiaProduto} value={cad.tipo} onChange={(v) => setCad({ ...cad, tipo: v, familia: v === 'novo' ? '' : cad.familia })}
            options={[{ value: 'novo', label: 'Produto novo' }, { value: 'variacao', label: 'Variação de um produto' }]} />
        )}
        {cad.tipo === 'variacao' && (
          <Fld id="cad-familia" label="Variação de qual produto?" missing={!!cadMsg && !cad.familia}>
            <select value={cad.familia} onChange={(e) => setCad({ ...cad, familia: e.target.value })}>
              <option value="">Escolha o produto</option>
              {familias.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </Fld>
        )}
        <Fld id="cad-nome" label={cad.tipo === 'variacao' ? 'Nome da variação' : 'Nome do produto'} info={AJUDA.nomeProduto} mode="text" value={cad.nome} onChange={(v) => setCad({ ...cad, nome: v })}
          placeholder={cad.tipo === 'variacao' ? 'Ex.: Azul, Preto e branco, Em partes' : 'Ex.: Caneca do Flamengo'} maxLength={60} missing={!!cadMsg && !cad.nome.trim()} />
        {cad.tipo === 'variacao' && cad.familia && <p className="note">Vai se chamar <strong>{nomeVariacao(cad.familia, cad.nome.trim() || '...')}</strong>. Começa como cópia de {cad.familia} (partes, cores e custos) e entra na comparação lado a lado.</p>}
        {cad.tipo === 'novo' && <Segmentos legend="Como é impresso" info={AJUDA.modoProduto} value={cad.modo} onChange={(v) => setCad({ ...cad, modo: v })}
          options={[{ value: 'unica', label: 'Impressão única' }, { value: 'partes', label: 'Por partes' }]} />}
        {cad.tipo === 'variacao' ? null : cad.modo === 'unica' ? (
          <p className="note">Sai inteiro de uma impressão (ex.: um chaveiro). O custo é feito na Calculadora, com o nome já preenchido.</p>
        ) : (
          <>
            <p className="note">Nomeie as partes agora, mesmo sem saber o custo: cada uma fica como "falta calcular" até você preencher. Ex.: Base, Corpo, Aro, Logo do time (2 por produto), Logo do patrocinador.</p>
            {cad.partes.map((p, n) => (
              <Bloco key={n} titulo={`Parte ${n + 1}`} rotuloRemover={`Remover parte ${n + 1}`} onRemover={cad.partes.length > 1 ? () => setCad({ ...cad, partes: cad.partes.filter((_, i) => i !== n) }) : undefined}>
                <div className="pair">
                  <Fld id={`cad-parte-${n}`} label="Nome da parte" info={AJUDA.nomeParte} mode="text" value={p.nome} onChange={(v) => setCad({ ...cad, partes: cad.partes.map((x, i) => (i === n ? { ...x, nome: v } : x)) })} placeholder="Ex.: Logo do time" maxLength={60} />
                  <Fld label="Peças por produto" info={AJUDA.pecasPorProduto} mode="numeric" unit="un" value={p.per} onChange={(v) => setCad({ ...cad, partes: cad.partes.map((x, i) => (i === n ? { ...x, per: v } : x)) })} />
                </div>
              </Bloco>
            ))}
            <Adicionar onClick={() => { setCad({ ...cad, partes: [...cad.partes, novaParte()] }); window.setTimeout(() => document.getElementById(`cad-parte-${cad.partes.length}`)?.focus(), 0) }}>Adicionar parte</Adicionar>
          </>
        )}
        <p className="rowacts"><button type="submit" className="primary">{cad.tipo === 'variacao' ? 'Criar variação' : cad.modo === 'unica' ? 'Calcular na Calculadora' : 'Criar produto'}</button></p>
        <Aviso erro={cadMsg} />
      </form>
    </section>
  )
  const parteForm = (p: PartF, n: number) => (
    <section className="card2 partcard" aria-label={`Parte ${n + 1}`}>
      <div className="blocotopo">
        <h2>{p.name.trim() ? titleCase(p.name.trim()) : `Parte ${n + 1}`}{parteACalcularF(p) && <span className="tag falta">falta calcular</span>}</h2>
        {s.parts.length > 1 && <BotaoConfirmar label="Remover parte" classe="danger" titulo={`Remover a parte ${p.name.trim() || n + 1}?`} texto="Ela sai deste produto. Salve para valer." acao="Remover"
          onConfirm={() => { setS({ ...s, parts: s.parts.filter((_, i) => i !== n) }); setSec('resumo') }} />}
      </div>
      {semGcode ? null : <ImportGcode uma label="Importar o G-code desta parte" onResults={(rs) => importNaParte(n, rs)} />}
      {p.ficha && <FichaImpressaoView ficha={p.ficha} />}
      <div className="partgrid">
        {field('Nome da parte', p.name, (v) => setPart(n, { name: v }), undefined, 'nomeParte', 'text')}
        <Fld label="Impressora desta parte" info={AJUDA.impressoraParte} plus={onAddPrinter ? { label: 'Cadastrar nova impressora', onClick: () => setQuick({ kind: 'prn', n }) } : undefined}>
          <select value={printers.find((x) => x.name === p.printer?.name)?.id ?? (p.printer ? 'outra' : '')} onChange={(e) => pickPartPrinter(n, e.target.value)}>
            <option value="">{nomeImpressoraProduto ? `A do produto (${nomeImpressoraProduto})` : 'A do produto'}</option>
            {p.printer && !printers.some((x) => x.name === p.printer?.name) && <option value="outra">{p.printer.name}</option>}
            {printers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </Fld>
        <fieldset className="time">
          <legend className="lab">Tempo da impressão<Info label="Tempo da impressão" text={AJUDA.tempoParte} /></legend>
          <div className="hms">
            {([['h', 'horas', 'h'], ['m', 'minutos', 'm'], ['s', 'segundos', 's']] as const).map(([k, l, u]) => (
              <span className={fromHMS(p.h, p.m, p.s) > 0 ? 'input' : 'input missing'} key={k}><input inputMode="numeric" aria-label={`Parte ${n + 1}, ${l}`} value={p[k]} onChange={(e) => setPart(n, { [k]: e.target.value })} /><em>{u}</em></span>
            ))}
          </div>
        </fieldset>
        {field('Peças por impressão', p.pieces, (v) => setPart(n, { pieces: v }), 'un', 'pecasPorImpressao', 'numeric')}
        {field('Peças por produto', p.per, (v) => setPart(n, { per: v }), 'un', 'pecasPorProduto', 'numeric')}
        {field('Acabamento por peça', p.finish ?? '0', (v) => setPart(n, { finish: v }), 'min', 'acabamentoParte', 'numeric')}
      </div>
      <h3>Cores e peso (do fatiador)</h3>
      {p.lines.map((l, k) => {
        const g = grupoDe(n, k)
        const outras = g.at.filter(([a]) => a !== n).length
        return (
          <Bloco key={k} titulo={l.color.trim() ? titleCase(l.color.trim()) : `Cor ${k + 1}`} rotuloRemover={`Remover cor ${l.color.trim() || k + 1} da parte ${n + 1}`}
            onRemover={p.lines.length > 1 ? () => setPart(n, { lines: p.lines.filter((_, i) => i !== k) }) : undefined}>
            <CampoCor id={`prod-p${n}-l${k}-cor`} info={AJUDA.corLinha} value={l.color} onChange={(v) => setLine(n, k, { color: v })} />
            <div className="pair">
              <EscolherFilamento value={l.fil} onChange={(id) => pickGroup(g, id)} filaments={filaments} onNovo={onAddFilament ? () => setQuick({ kind: 'fil', n, k }) : undefined} />
              {field('Preço do filamento', l.price, (v) => setGroup(g, { price: v, fil: '' }), 'R$/kg', 'pricePerKg')}
            </div>
            {!l.fil && (() => { const rv = roloVigente(filaments, l.color); return rv ? (
              <p className="note">Preço que vale agora para esta cor: <strong>{filamentLabel(rv)}</strong> <button type="button" className="linkish" onClick={() => pickGroup(g, rv.id)}>Usar este</button></p>) : null })()}
            <div className="trio">
              {field('Peça', l.model, (v) => setLine(n, k, { model: v }), 'g', 'pecaG')}
              {field('Purga', l.flushed, (v) => setLine(n, k, { flushed: v }), 'g', 'purgaG')}
              {field('Torre', l.tower, (v) => setLine(n, k, { tower: v }), 'g', 'torreG')}
            </div>
            <p className="note">Total desta cor: {t(Math.round(lineGrams({ color: '', pricePerKg: 0, modelG: grams(l.model) || 0, flushedG: grams(l.flushed) || 0, towerG: grams(l.tower) || 0 }) * 100) / 100)} g{outras ? ` · o preço vale também para ${outras} ${outras === 1 ? 'outra parte' : 'outras partes'} com esta cor` : ''}</p>
          </Bloco>
        )
      })}
      <Adicionar onClick={() => setPart(n, { lines: [...p.lines, newLine()] })}>Adicionar cor</Adicionar>
      {n < s.parts.length - 1 && <p className="rowacts"><button type="button" onClick={() => { setSec(`parte-${n + 1}`); irParaTopo('prod-secao') }}>Próxima parte: {s.parts[n + 1].name.trim() || `Parte ${n + 2}`}</button></p>}
    </section>
  )
  const editor = ed && (
    <div id="prod-secao" tabIndex={-1} className="prodsecoes">
      <div className="prodsec" data-tab="resumo" hidden={sec !== 'resumo'}>
        {r ? <Result r={r} input={input} name={nome} setName={setNome} save={doSave} msg={saveMsg} kind={ed.kind} sujo={sujo}
          historico={linhasDoProduto} onAbrirVersao={onAbrir} onApagar={(ls) => { onApagar(ls); if (ls.length === linhasDoProduto.length) fechar() }} /> : (
          <div className="card2 faltapouco"><h2>Falta pouco para ver o custo</h2>
            <ul>{[...new Set(errors)].slice(0, 6).map((e) => <li key={e}>{e}</li>)}</ul>
            <button type="button" onClick={() => setPend('faltam')}>Ver o que falta</button></div>
        )}
        {ed.kind === 'produto' && (
          <section className="card2"><h2>Variações</h2>
            <p className="note">Outro jeito de fazer o mesmo produto (inteiro ou em partes, monocor ou multicor, outra logo)? Crie uma variação: ela começa como cópia deste e entra na comparação lado a lado.{!ed.nome.includes(SEP) && ` Este fica como "${ed.nome}" (Original).`}</p>
            <p className="rowacts"><button type="button" onClick={() => setNovaVar(true)}>{ICONES.duplicar}<span>Criar variação</span></button>
              {variacoes.length >= 2 && <button type="button" onClick={() => setSec('variacoes')}>Comparar as {variacoes.length}</button>}</p>
          </section>
        )}
      </div>
      <div className="prodsec" data-tab="variacoes" hidden={sec !== 'variacoes'}>
        <TabelaVariacoes l={variacoes} atual={ed.nome} onAbrir={(id) => { const x = linhas.find((y) => y.id === id); if (x) onAbrir(x) }} />
      </div>
      {s.parts.map((p, n) => <div className="prodsec" data-tab={`parte-${n}`} key={n} hidden={sec !== `parte-${n}`}>{parteForm(p, n)}</div>)}
      <div className="prodsec" data-tab="itens" hidden={sec !== 'itens'}>
        <SecaoItens idPrefixo="prod" itens={s.bought} onChange={(bought) => setS({ ...s, bought })} supplies={supplies} onAddSupply={onAddSupply} savedParts={savedParts} />
      </div>
      <div className="prodsec" data-tab="venda" hidden={sec !== 'venda'}>
        <section className="card2"><h2>Montagem, riscos e venda</h2>
          <div className="pair">
            {field('Montagem do produto', s.shop.laborMin, (v) => setShop({ laborMin: v }), 'min', 'laborProduto')}
            {field('Valor da sua hora', s.shop.laborRate, (v) => setShop({ laborRate: v }), 'R$/h', 'laborRate')}
            {field('Impressões que falham', s.shop.fail, (v) => setShop({ fail: v }), '%', 'failurePct')}
            {field('Margem desejada', s.shop.margin, (v) => setShop({ margin: v }), '%', 'marginPct')}
          </div>
          {field('Preço que você cobra (opcional)', s.shop.sold, (v) => setShop({ sold: v }), 'R$', 'soldPrice')}
        </section>
        <section className="card2"><h2>Energia e impressora padrão</h2>
          <p className="note">Vale para as partes que não escolheram uma impressora própria.</p>
          <EscolherImpressora value={s.printer} onChange={pickPrinter} printers={printers} onNovo={onAddPrinter ? () => setQuick({ kind: 'prn', n: null }) : undefined} />
          <div className="pair">
            {field('Consumo médio', s.shop.watts, (v) => setShop({ watts: v }), 'W', 'watts')}
            {field('Tarifa de energia', s.shop.tariff, (v) => setShop({ tariff: v }), 'R$/kWh', 'tariff')}
            {field('Preço da impressora', s.shop.printerPrice, (v) => setShop({ printerPrice: v }), 'R$', 'printerPrice')}
            {field('Vida útil estimada', s.shop.life, (v) => setShop({ life: v }), 'h', 'lifetimeHours')}
          </div>
        </section>
      </div>
    </div>
  )

  return (
    <>
    <Cabecalho titulo="Produto" semBusca acoes={ed ? <button type="button" onClick={() => setPend('busca')}>{ICONES.lupa}<span>Buscar campo</span></button> : undefined}
      ajuda="Cadastre o produto e diga como ele é impresso. Por partes: nomeie as partes no cadastro e calcule uma de cada vez (importe o G-code ou copie tempo e peso). Cada parte pode ir para uma impressora." />
    <FormComLista larga inverte={palco} form={ed ? <form className="form" onSubmit={(e) => e.preventDefault()} noValidate>
      {soLeitura && <div className="consulta" role="status"><p><strong>Só consulta:</strong> custo salvo de {ed.nome}. Para mudar algum número, toque em Editar.</p>
        <button type="button" className="primary" onClick={() => setSoLeitura(false)}>{ICONES.editar}<span>Editar</span></button></div>}
      <fieldset className="semborda" disabled={soLeitura}>{editor}</fieldset></form> : fichaVer ?? cadastro} lista={ed ? <>{listaSecoes}{listaProdutos}</> : listaProdutos} />
    {dlg && ed && <Pendencias startSearch={dlg === 'busca'} onClose={() => setPend(null)}
      onGo={(it: FieldItem) => { setPend(null); goTo(it.el, setSec) }}
      fill={{
        count: colorGroups.filter((g) => bad(s.parts[g.at[0][0]].lines[g.at[0][1]].price) && !parteACalcularF(s.parts[g.at[0][0]])).length,
        filaments: filaments.map((f) => ({ id: f.id, label: filamentLabel(f), price: t(kgPrice(f)) })),
        apply: (price, filId) => {
          const todo = colorGroups.filter((g) => bad(s.parts[g.at[0][0]].lines[g.at[0][1]].price))
          setS({ ...s, parts: s.parts.map((p, n) => ({ ...p, lines: p.lines.map((l, k) => (todo.some((g) => g.at.some(([a, b]) => a === n && b === k)) ? { ...l, price, fil: filId } : l)) })) })
          setPend(null)
        },
      }} />}
    {quick?.kind === 'fil' && onAddFilament && <QuickFilament onAdd={onAddFilament} onClose={() => setQuick(null)} onSaved={(name) => { pend.current = { kind: 'fil', name, n: quick.n, k: quick.k } }} />}
    {quick?.kind === 'prn' && onAddPrinter && <QuickPrinter onAdd={onAddPrinter} onClose={() => setQuick(null)} defaults={{ watts: s.shop.watts, price: s.shop.printerPrice, life: s.shop.life }} onSaved={(name) => { pend.current = { kind: 'prn', name, n: quick.n, k: 0 } }} />}
    {varDe && <QuickAdd title={`Nova variação de ${familiaDe(varDe.name)}`} label="Nome da variação" placeholder="Ex.: Azul, Em partes, Multicor" onSave={async (v) => { await criarVariacaoDe(varDe, v); setVarDe(null) }} onClose={() => setVarDe(null)} />}
    {novaVar && ed && <QuickAdd title={`Nova variação de ${familiaDe(ed.nome)}`} label="Nome da variação" placeholder="Ex.: Em partes, Multicor, Âncora" onSave={criarVariacao} onClose={() => setNovaVar(false)} />}
    {ed && !soLeitura && <SummaryBar sujo={sujo} count={Object.values(miss).reduce((a, b) => a + b, 0)} onMissing={() => setPend('faltam')} r={r} input={input} errors={[...new Set(errors)]} name={nome} setName={setNome} save={doSave} msg={saveMsg} />}
    </>
  )
}

const EDITOR = 'makercusto:produto-aberto'
// Produto de impressão única (um lote só, salvo pela Calculadora): consulta na Calculadora.
const produtoParaCalcLocal = (i: ProductInput) => (i.parts.length === 1 && i.parts[0].name === 'Lote' ? i : null)
// Parte só nomeada (sem tempo e sem peso), no formulário.
const parteACalcularF = (p: PartF) => !(fromHMS(p.h, p.m, p.s) > 0) && p.lines.every((l) => !(grams(l.model) + grams(l.flushed) + grams(l.tower) > 0))
const fmtTempo = (h: number) => { const { h: hh, m } = toHMS(h); return hh ? `${hh} h ${m} min` : `${m} min` }

function Result({ r, input, name, setName, save, msg, kind, sujo, historico, onAbrirVersao, onApagar }: {
  kind: Kind; r: ProductResult; input: ProductInput; name: string; setName: (n: string) => void; save: () => Promise<void>; msg: string
  sujo: boolean; historico: Linha[]; onAbrirVersao: (l: Linha) => void; onApagar: (ls: Linha[]) => void
}) {
  const g = (n: number) => numero(n)
  return (
    <>
      <div className="hero">
        <div><small>Custo do produto</small><strong>{money(r.total)}</strong></div>
        <div className="sug"><small>Preço sugerido · margem {pct(input.marginPct / 100)}</small><strong>{money(r.suggestedPrice)}</strong></div>
        <p className="herolinha">{r.priceIsSuggested ? `Lucro de ${money(r.suggestedPrice - r.total)} por produto no preço sugerido` : `${r.profit >= 0 ? 'Lucro' : 'Prejuízo'} de ${money(Math.abs(r.profit))} por produto no seu preço`}{r.machineHours > 0 ? ` · ${numero(r.machineHours, 1)} h de impressão` : ''}</p>
      </div>
      <div className="details">
        {r.pendentes.length > 0 && <p className="loss" role="status"><strong>Custo incompleto:</strong> falta calcular {r.pendentes.join(', ')}. Abra cada parte na lista ao lado.</p>}
        <h2>Para onde vai o custo</h2>
        <Tabela chave={(_, i) => String(i)} linhas={r.parts} colunas={[
          { titulo: 'Parte', cel: (p) => p.name }, { titulo: 'Filamento', cel: (p) => money(p.material) }, { titulo: 'Purga e torre', cel: (p) => money(p.waste) },
          { titulo: 'Energia e máquina', cel: (p) => money(p.energy + p.machine) }, { titulo: 'Acabamento', cel: (p) => money(p.finish) }, { titulo: 'Subtotal', cel: (p) => <strong>{money(p.subtotal)}</strong> }]} />
        <ul className="sum">
          <li><span>Itens comprados</span><strong>{money(r.bought)}</strong></li>
          <li><span>Montagem</span><strong>{money(r.assembly)}</strong></li>
          <li><span>Falhas</span><strong>{money(r.failure)}</strong></li>
          <li className="tot"><span>Total do produto</span><strong>{money(r.total)}</strong></li>
        </ul>
        {r.grams.waste > 0 && (
          <p className="note"><strong>{pct(r.wastePct)} do filamento vira purga e torre</strong> ({g(r.grams.waste)} g de {g(r.grams.model + r.grams.waste)} g por produto). Trocar menos de cor ou reduzir a purga no fatiador baixa o custo.</p>
        )}
        {r.priceIsSuggested ? <p className="note">Informe o preço que você cobra (em Montagem, energia e venda) para ver o lucro real.</p> : (
          <div className="price"><small>Com o preço que você cobra ({money(r.price)})</small>
            <strong className={r.profit < 0 ? 'loss' : ''}>Lucro {money(r.profit)} por produto</strong>
            <span>Margem {pct(r.margin)} · Markup {pct(r.markup)} · {money(r.profitPerHour)} por hora de máquina</span>
            {r.profit < 0 && <span className="loss">Esse preço está abaixo do custo.</span>}</div>
        )}
        <div id="salvar-produto" className="saveanchor">
        <Fld id="nome-produto-salvar" label="Nome do produto" info={AJUDA.nomeProduto} mode="text" value={name} onChange={setName} placeholder="Ex.: Caneca Flamengo" maxLength={60} />
        {sujo ? <button type="button" className="primary salvarfim" onClick={save}>{ICONES.check}<span>{kind === 'parte' ? 'Salvar parte' : 'Salvar alterações'}</span></button>
          : <p className="note">Sem alterações para salvar.</p>}
        <Aviso info={msg} />
        </div>
        {historico.length > 0 && (
          <details className="hist"><summary>Versões salvas ({historico.length})</summary>
            <ul>{historico.map((v, k) => (
              <li key={v.id}><span>{dataHoraBR(v.savedAt)} · {money(v.unit)}{k === 0 ? ' (atual)' : ''}</span>
                <span className="acts"><Acao icone="abrir" label="Abrir esta versão" onClick={() => onAbrirVersao(v)} />
                  <BotaoExcluir nome="esta versão" onConfirm={() => onApagar([v])} /></span></li>
            ))}</ul>
            <p><BotaoExcluir nome={name} versoes={historico.length} onConfirm={() => onApagar(historico)} /> Excluir o produto inteiro</p>
          </details>
        )}
      </div>
    </>
  )
}

// Barra de resumo fixa embaixo da tela: custo, preço sugerido e a opção de salvar. A coluna da direita continua com os cálculos.
function SummaryBar({ r, input, errors, name, setName, save, msg, onMissing, count, sujo }: {
  count: number; sujo: boolean
  onMissing: () => boolean | void
  r: ProductResult | null; input: ProductInput; errors: string[]; name: string; setName: (n: string) => void; save: () => Promise<void>; msg: string
}) {
  const top = () => { onMissing() }
  return (
    <div className="sumbar" role="region" aria-label="Resumo do produto">
      {r ? (
        <>
          <div className="k"><small>Custo do produto</small><strong>{money(r.total)}</strong></div>
          <div className="k sug"><small>Preço sugerido ({pct(input.marginPct / 100)})</small><strong>{money(r.suggestedPrice)}</strong></div>
          <span className="input name"><input aria-label="Nome do produto para salvar" placeholder="Nome do produto" value={name} maxLength={60}
            onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void save() }} /></span>
          {sujo ? <button type="button" className="primary" onClick={() => void save()}>Salvar alterações</button> : <small className="msg">Sem alterações</small>}
          {msg && <small role="status" className="msg">{msg}</small>}
        </>
      ) : (
        <>
          <div className="k"><strong>Faltam {count || errors.length} {(count || errors.length) === 1 ? 'item' : 'itens'} para salvar</strong><small className="first">{errors[0]}</small></div>
          <button type="button" onClick={top}>Ver o que falta</button>
        </>
      )}
    </div>
  )
}

// Comparação lado a lado: uma coluna por variação, uma linha por número. O melhor de cada linha fica destacado.
function TabelaVariacoes({ l, atual, onAbrir }: { l: Comparacao[]; atual: string; onAbrir: (id: string) => void }) {
  const frases = frasesComparacao(l)
  type Lin = { rotulo: string; v: (x: Comparacao) => number | null; fmt: (n: number) => string; melhor: 'maior' | 'menor' }
  const linhasT: Lin[] = [
    { rotulo: 'Custo', v: (x) => x.custo, fmt: money, melhor: 'menor' },
    { rotulo: 'Preço', v: (x) => x.preco, fmt: money, melhor: 'maior' },
    { rotulo: 'Lucro por produto', v: (x) => x.lucro, fmt: money, melhor: 'maior' },
    { rotulo: 'Margem', v: (x) => x.margem, fmt: (n) => pct(n), melhor: 'maior' },
    { rotulo: 'Lucro por hora de máquina', v: (x) => x.lucroHora, fmt: money, melhor: 'maior' },
    { rotulo: 'Tempo de máquina', v: (x) => x.horas, fmt: (n) => fmtTempo(n), melhor: 'menor' },
    { rotulo: 'Seu tempo (acabamento e montagem)', v: (x) => x.minutosSeus, fmt: (n) => `${Math.round(n)} min`, melhor: 'menor' },
    { rotulo: 'Filamento jogado fora (g)', v: (x) => x.desperdicioG, fmt: (n) => `${numero(n, 0)} g`, melhor: 'menor' },
    { rotulo: 'Filamento jogado fora (R$)', v: (x) => x.desperdicio, fmt: money, melhor: 'menor' },
  ]
  const melhor = (ln: Lin) => {
    const vs = l.filter((x) => !x.faltam.length).map((x) => ln.v(x)).filter((n): n is number => n !== null)
    if (vs.length < 2 || Math.max(...vs) === Math.min(...vs)) return null
    return ln.melhor === 'maior' ? Math.max(...vs) : Math.min(...vs)
  }
  return (
    <section className="card2">
      <h2>Comparar variações</h2>
      {frases.length > 0 && <ul className="frases">{frases.map((f) => <li key={f}>{f}</li>)}</ul>}
      <div className="scroll">
        <table className="comparar">
          <thead><tr><th scope="col">Por produto</th>{l.map((x) => (
            <th scope="col" key={x.id} className={x.nome === atual ? 'atual' : undefined}>
              {x.nome === atual ? x.variacao : <button type="button" className="linkish" onClick={() => onAbrir(x.id)}>{x.variacao}</button>}
              {x.faltam.length > 0 && <small className="loss">falta calcular</small>}</th>))}</tr></thead>
          <tbody>{linhasT.map((ln) => { const m = melhor(ln); return (
            <tr key={ln.rotulo}><th scope="row">{ln.rotulo}</th>{l.map((x) => { const v = ln.v(x); return (
              <td key={x.id} className={v !== null && v === m && !x.faltam.length ? 'melhor' : undefined}>{v === null ? '—' : ln.fmt(v)}</td>) })}</tr>) })}</tbody>
        </table>
      </div>
      <p className="note">O filamento jogado fora hoje é purga e torre. O suporte entra quando o leitor de G-code separar o suporte. Seu tempo só aparece em produto por partes. Destaque: o melhor de cada linha.</p>
    </section>
  )
}
