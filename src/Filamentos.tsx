import { ICONES } from './Icones'
import { CampoLista } from './CampoLista'
import { Aviso } from './Aviso'
import { AcoesFicha, Ficha, FormComLista, irParaTopo, ListaLateral, TituloLista, useFormLista } from './FormLista'
import type { Sinal } from './FichaBase'
import { useMemo, useState } from 'react'
import { DateParts, Fld, Info } from './Campos'
import { AJUDA } from './ajuda'
import { BRANDS, COLORS, canonical, mergeOptions } from './domain/catalogo'
import { STATUS_ROLO, faltasFilament, generateName, lastPurchase, lastTemps, pricePerKg, statusDe, type Filament, type FilamentDraft, type StatusRolo } from './domain/filament'
import type { Brand, BrandDraft, Color, ColorDraft } from './domain/marca'
import type { Supplier, SupplierDraft } from './domain/supplier'
import { foldText, titleCase } from './domain/texto'
import { diaBR, money, numero, reais } from './format'
import { restanteG, vigencias, VIGENCIA_LABEL } from './domain/consumo'
import { ListaFaltas } from './Pendencias'

const today = () => new Date().toISOString().slice(0, 10)
const toCents = (s: string) => Math.round(Number(s.replace(',', '.')) * 100)
const comma = (n: number) => String(n).replace('.', ',')
const empty = () => ({ supplier: '', brand: '', material: 'PLA', color: '', price: '', weight: '1000', boughtAt: today(), nozzle: '', bed: '' })
type Form = ReturnType<typeof empty>

export function Filamentos({ list, suppliers = [], brands = [], colors = [], onAdd, onRemove, onUpdate, onAddSupplier, onAddBrand, onAddColor, msg: cloudMsg }: {
  onUpdate?: (f: Filament) => Promise<void>
  list: Filament[]; suppliers?: Supplier[]; brands?: Brand[]; colors?: Color[]
  onAdd: (d: FilamentDraft) => Promise<void>; onRemove: (id: string) => void
  onAddSupplier?: (d: SupplierDraft) => Promise<void>; onAddBrand?: (d: BrandDraft) => Promise<void>; onAddColor?: (d: ColorDraft) => Promise<void>
  msg: string
}) {
  const [customName, setCustomName] = useState(false)
  const [name, setName] = useState('')
  const [priceAuto, setPriceAuto] = useState(false)
  const [tempAuto, setTempAuto] = useState(false)

  const supplierOpts = useMemo(() => suppliers.map((s) => s.name), [suppliers])
  const brandOpts = useMemo(() => mergeOptions(BRANDS, brands.map((b) => b.name)), [brands])
  const colorOpts = useMemo(() => [...new Map([...colors.map((c) => c.name), ...COLORS].map((c) => [foldText(c), c])).values()], [colors])

  // Padrão formulário + lista (FormLista.tsx). O rolo não se edita inteiro (status e restante mudam na ficha); "Novo rolo igual" copia.
  const fl = useFormLista<Form, Filament>({ itens: list, vazio: empty, paraForm: () => empty(), faltas: (x) => faltasFilament(draftDe(x)), prefixo: 'fil',
    gravar: async (x) => { await onAdd(draftDe(x)); setPriceAuto(true); setTempAuto(false); setCustomName(false); setName('') },
    // Próximo rolo costuma ser da mesma compra: mantém fornecedor, marca, material, preço e peso.
    depoisDeNovo: (x) => { const d = draftDe(x); return { ...empty(), supplier: d.supplier, brand: d.brand, material: x.material, price: x.price, weight: x.weight } } })
  const { f, setF, c } = fl
  const msg = fl.nota; const setMsg = fl.setNota
  const autoName = generateName(list, { material: f.material, color: f.color, brand: f.brand })

  // Escolher fornecedor, marca, material ou cor puxa o último preço daquele fornecedor e as temperaturas já usadas.
  // O que a pessoa digitou à mão nunca é sobrescrito.
  const change = (patch: Partial<Form>) => {
    const next = { ...f, ...patch }
    const last = lastPurchase(list, next)
    if (last && (next.price === '' || priceAuto)) { next.price = comma(last.priceCents / 100); next.weight = String(last.weightG); setPriceAuto(true) }
    const own = brands.find((b) => foldText(b.name) === foldText(next.brand))
    const t = lastTemps(list, next) ?? (own && (own.nozzleC !== undefined || own.bedC !== undefined) ? { nozzleC: own.nozzleC, bedC: own.bedC } : undefined)
    if (t && ((next.nozzle === '' && next.bed === '') || tempAuto)) {
      next.nozzle = t.nozzleC === undefined ? '' : String(t.nozzleC); next.bed = t.bedC === undefined ? '' : String(t.bedC); setTempAuto(true)
    }
    setF(next)
  }
  const last = lastPurchase(list, f)
  const vig = useMemo(() => vigencias(list), [list])

  function draftDe(f: Form): FilamentDraft {
    const clean = { supplier: canonical(supplierOpts, f.supplier), brand: canonical(brandOpts, f.brand), color: canonical(colorOpts, f.color) }
    return {
      name: customName ? titleCase(name) : generateName(list, { material: f.material, color: clean.color, brand: clean.brand }),
      supplier: clean.supplier, brand: clean.brand, material: f.material, color: clean.color,
      nozzleC: f.nozzle.trim() === '' ? undefined : Number(f.nozzle), bedC: f.bed.trim() === '' ? undefined : Number(f.bed),
      priceCents: f.price.trim() === '' ? NaN : toCents(f.price),
      weightG: f.weight.trim() === '' ? NaN : Number(f.weight.replace(',', '.')),
      boughtAt: f.boughtAt,
    }
  }
  const repeat = (r: Filament) => {
    fl.preencher({ supplier: r.supplier, brand: r.brand, nozzle: r.nozzleC === undefined ? '' : String(r.nozzleC), bed: r.bedC === undefined ? '' : String(r.bedC), material: r.material, color: r.color,
      price: comma(r.priceCents / 100), weight: String(r.weightG), boughtAt: today() })
    setCustomName(false); setPriceAuto(true); setTempAuto(false)
    setMsg('Dados copiados. O nome ganha o próximo código. Confira o preço e salve como novo rolo.')
    irParaTopo(fl.formId)
  }
  const statusSel = (r: Filament) => onUpdate ? (
    <select className="statusrolo" aria-label={`Status de ${r.name}`} value={statusDe(r)} onChange={(e) => void onUpdate({ ...r, status: e.target.value as StatusRolo })}>
      {STATUS_ROLO.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>) : (STATUS_ROLO.find((o) => o.value === statusDe(r))?.label ?? 'Novo')
  const restante = (r: Filament) => onUpdate ? (
    <span className="input restante"><input aria-label={`Restante de ${r.name}`} inputMode="numeric" key={`${r.id}-${r.usedG ?? 0}`} defaultValue={restanteG(r)}
      onBlur={(e) => { const v = Number(e.target.value.replace(',', '.')); if (Number.isFinite(v) && v >= 0 && v <= r.weightG && Math.round(r.weightG - v) !== (r.usedG ?? 0)) void onUpdate({ ...r, usedG: Math.round(r.weightG - v), status: r.weightG - v <= 0 ? 'acabou' : statusDe(r) === 'acabou' ? 'em_uso' : r.status }); else e.target.value = String(restanteG(r)) }} /><i>g</i></span>
  ) : `${numero(restanteG(r), 0)} g`
  const ficha = (r: Filament) => {
    const v = vig.get(r.id) ?? 'fila'
    return (
      <Ficha id={fl.fichaId} titulo={r.name} sub={[r.brand, r.material, r.color].filter(Boolean).join(' ')} selo={STATUS_ROLO.find((o) => o.value === statusDe(r))?.label ?? 'Novo'}
        resumo={[
          { rotulo: 'Restante', valor: `${numero(restanteG(r), 0)} g`, sub: r.weightG ? `${Math.round((restanteG(r) / r.weightG) * 100)}% do rolo de ${r.weightG} g` : undefined,
            sinal: (r.weightG && restanteG(r) / r.weightG < 0.2 ? 'atencao' : '') as Sinal },
          { rotulo: 'Preço por kg', valor: reais(pricePerKg(r)), sub: VIGENCIA_LABEL[v].toLowerCase(), info: AJUDA.vigenciaPreco },
          { rotulo: 'Rolo', valor: money(r.priceCents), sub: r.boughtAt ? `comprado em ${diaBR(r.boughtAt)}` : undefined },
        ]}
        linhas={[
        { rotulo: 'Fornecedor', valor: r.supplier },
                { rotulo: 'Temp. bico/mesa', valor: r.nozzleC === undefined && r.bedC === undefined ? '' : `${r.nozzleC ?? '?'} / ${r.bedC ?? '?'} °C` },
        { rotulo: 'Status', valor: statusSel(r) }, { rotulo: 'Mudar o restante', valor: restante(r) },
      ]} acoes={<>
        <button type="button" className="primary" onClick={() => repeat(r)}>{ICONES.duplicar}<span>Novo rolo igual</span></button>
        <AcoesFicha nome={r.name} onExcluir={() => { onRemove(r.id); fl.fechar() }} onNovo={fl.novo} novoLabel="Novo rolo" />
      </>}>
        <p className="note">Status e restante mudam aqui mesmo. O preço do rolo vale enquanto ele é gasto; quando acaba, vale o do próximo da mesma cor <Info label="Preço vale" text={AJUDA.vigenciaPreco} /></p>
      </Ficha>
    )
  }

  return (
    <FormComLista janela={fl.troca.janela} form={fl.aberto ? ficha(fl.aberto) : (
      <section className="card2" id={fl.formId} tabIndex={-1}>
        <h2>Novo rolo</h2>
        <p className="note">Comprou filamento? Lance em <a href="#/financeiro">Financeiro &gt; Compras</a>: os rolos entram aqui sozinhos, com a loja e a forma de pagamento. Use este cadastro para rolos que você já tinha.</p>
        <form onSubmit={(e) => { e.preventDefault(); void fl.salvar() }} noValidate>
          <div className="pair">
          <CampoLista tipo="material" id="f-material" label="Material" info={AJUDA.material} value={f.material} onChange={(v) => change({ material: v })} />
          <CampoLista tipo="cor" id="f-cor" opcional info={AJUDA.cor} value={f.color} onChange={(v) => change({ color: v })} />
          </div>
          <div className="pair">
          <CampoLista tipo="marca" id="f-marca" opcional info={AJUDA.marca} value={f.brand} onChange={(v) => change({ brand: v })} />
          <CampoLista tipo="fornecedor" id="f-forn" opcional info={AJUDA.fornecedor} value={f.supplier} onChange={(v) => change({ supplier: v })} />
          </div>
          <div className="field">
            <div className="lab">
              <label htmlFor={c.id('name')}>Nome</label>
              <Info label="Nome" text={AJUDA.nomeFilamento} />
              <button type="button" className="textbtn" onClick={() => { if (!customName) setName(autoName); setCustomName(!customName) }}>
                {customName ? 'Voltar ao automático' : 'Personalizar'}
              </button>
            </div>
            <span className={c.falta('name') ? 'input missing' : 'input'}>
              <input id={c.id('name')} value={customName ? name : autoName} readOnly={!customName} maxLength={60}
                onChange={(e) => setName(e.target.value)} onBlur={() => { if (customName) setName(titleCase(name)) }} />
            </span>
          </div>
          <div className="pair">
            <Fld id={c.id('price')} missing={c.falta('price')} label="Preço pago no rolo" info={AJUDA.precoRolo} unit="R$" value={f.price} onChange={(v) => { setPriceAuto(false); setF({ ...f, price: v }) }} />
            <Fld id={c.id('weight')} missing={c.falta('weight')} label="Peso do rolo" info={AJUDA.pesoRolo} mode="numeric" unit="g" value={f.weight} onChange={(v) => { setPriceAuto(false); setF({ ...f, weight: v }) }} />
          </div>
          {last && <small>Último preço neste fornecedor: {money(last.priceCents)} em {diaBR(last.boughtAt)} ({last.name}).</small>}
          <div className="pair">
            <Fld id={c.id('nozzle')} missing={c.falta('nozzle')} label="Temp. do bico (opcional)" info={AJUDA.tempBico} mode="numeric" unit="°C" value={f.nozzle} onChange={(v) => { setTempAuto(false); setF({ ...f, nozzle: v }) }} />
            <Fld id={c.id('bed')} missing={c.falta('bed')} label="Temp. da mesa (opcional)" info={AJUDA.tempMesa} mode="numeric" unit="°C" value={f.bed} onChange={(v) => { setTempAuto(false); setF({ ...f, bed: v }) }} />
          </div>
          <DateParts legend="Data da compra" info={AJUDA.dataCompra} value={f.boughtAt} onChange={(v) => setF({ ...f, boughtAt: v })} />
          <ListaFaltas faltas={c.mostrar} prefixo="fil" />
          <p><button type="submit" className="primary">Salvar rolo</button></p>
          <Aviso info={msg} />
        </form>
      </section>
    )} lista={
      <section className="card2">
        <TituloLista titulo="Meus filamentos" n={list.length} />
        <Aviso erro={cloudMsg} info={fl.aberto ? msg : ''} />
        {!list.length ? <p className="note">Nenhum rolo cadastrado. Cadastre um e ele aparece na calculadora (modo Avançado).</p> : (
          <ListaLateral ativo={fl.modo.tipo === 'novo' ? null : fl.modo.id} destaque={fl.dest.destaque} onAbrir={fl.abrir} rotulo={(x) => `Abrir rolo ${list.find((r) => r.id === x.id)?.name}`}
            itens={list.map((r) => ({ id: r.id, titulo: r.name, sub: `${[r.brand, r.supplier].filter(Boolean).join(' · ') || r.material} · ${diaBR(r.boughtAt)}`,
              valor: `${reais(pricePerKg(r))}/kg`, nota: `${numero(restanteG(r), 0)} g · ${VIGENCIA_LABEL[vig.get(r.id) ?? 'fila']}` }))} />
        )}
      </section>
    } />
  )
}
