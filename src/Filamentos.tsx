import { Acao } from './Icones'
import { Aviso } from './Aviso'
import { Tabela } from './Tabela'
import { BotaoExcluir } from './Janela'
import { useMemo, useState } from 'react'
import { DateParts, Combo, Fld, Info, Label, QuickAdd } from './Campos'
import { AJUDA } from './ajuda'
import { BRANDS, COLORS, canonical, mergeOptions } from './domain/catalogo'
import { MATERIALS, STATUS_ROLO, faltasFilament, generateName, lastPurchase, lastTemps, pricePerKg, statusDe, type Filament, type FilamentDraft, type StatusRolo } from './domain/filament'
import type { Brand, BrandDraft, Color, ColorDraft } from './domain/marca'
import { supplierVazio, type Supplier, type SupplierDraft } from './domain/supplier'
import { foldText, titleCase } from './domain/texto'
import { diaBR, money, numero, reais } from './format'
import { restanteG, vigencias, VIGENCIA_LABEL } from './domain/consumo'
import { ListaFaltas, useConferir } from './Pendencias'

const today = () => new Date().toISOString().slice(0, 10)
const toCents = (s: string) => Math.round(Number(s.replace(',', '.')) * 100)
const comma = (n: number) => String(n).replace('.', ',')
const empty = () => ({ supplier: '', brand: '', material: 'PLA', color: '', price: '', weight: '1000', boughtAt: today(), nozzle: '', bed: '' })
type Form = ReturnType<typeof empty>
type Kind = 'supplier' | 'brand' | 'color'

export function Filamentos({ list, suppliers = [], brands = [], colors = [], onAdd, onRemove, onUpdate, onAddSupplier, onAddBrand, onAddColor, msg: cloudMsg }: {
  onUpdate?: (f: Filament) => Promise<void>
  list: Filament[]; suppliers?: Supplier[]; brands?: Brand[]; colors?: Color[]
  onAdd: (d: FilamentDraft) => Promise<void>; onRemove: (id: string) => void
  onAddSupplier?: (d: SupplierDraft) => Promise<void>; onAddBrand?: (d: BrandDraft) => Promise<void>; onAddColor?: (d: ColorDraft) => Promise<void>
  msg: string
}) {
  const [f, setF] = useState<Form>(empty)
  const [msg, setMsg] = useState('')
  const [customName, setCustomName] = useState(false)
  const [name, setName] = useState('')
  const [priceAuto, setPriceAuto] = useState(false)
  const [tempAuto, setTempAuto] = useState(false)
  const [modal, setModal] = useState<{ kind: Kind; initial: string } | null>(null)

  const supplierOpts = useMemo(() => suppliers.map((s) => s.name), [suppliers])
  const brandOpts = useMemo(() => mergeOptions(BRANDS, brands.map((b) => b.name)), [brands])
  const colorOpts = useMemo(() => [...new Map([...colors.map((c) => c.name), ...COLORS].map((c) => [foldText(c), c])).values()], [colors])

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

  const draft = (): FilamentDraft => {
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
  const c = useConferir(faltasFilament(draft()), 'fil')
  const save = async () => {
    if (!c.conferir()) { setMsg(''); return }
    try {
      const d = draft()
      const clean = { supplier: d.supplier, brand: d.brand }
      await onAdd(d)
      // Próximo rolo costuma ser da mesma compra: mantém fornecedor, marca, material, preço e peso.
      setF({ ...empty(), supplier: clean.supplier, brand: clean.brand, material: f.material, price: f.price, weight: f.weight })
      setPriceAuto(true); setTempAuto(false); setCustomName(false); setName(''); setMsg('Salvo.'); c.limpar()
    } catch (e) { setMsg((e as Error).message) }
  }
  const repeat = (r: Filament) => {
    setF({ supplier: r.supplier, brand: r.brand, nozzle: r.nozzleC === undefined ? '' : String(r.nozzleC), bed: r.bedC === undefined ? '' : String(r.bedC), material: r.material, color: r.color,
      price: comma(r.priceCents / 100), weight: String(r.weightG), boughtAt: today() })
    setCustomName(false); setPriceAuto(true); setTempAuto(false)
    setMsg('Dados copiados. O nome ganha o próximo código. Confira o preço e salve como novo rolo.')
  }

  // Cadastro rápido: se o nome já existe na lista, só escolhe; senão cadastra e escolhe.
  const quick = async (kind: Kind, typed: string) => {
    const opts = kind === 'supplier' ? supplierOpts : kind === 'brand' ? brandOpts : colorOpts
    const existing = opts.find((o) => foldText(o) === foldText(typed))
    if (existing) { change({ [kind]: existing } as Partial<Form>); return }
    const nm = titleCase(typed)
    if (kind === 'supplier') await onAddSupplier?.({ ...supplierVazio(), name: nm })
    else if (kind === 'brand') await onAddBrand?.({ name: nm, site: '' })
    else await onAddColor?.({ name: nm })
    change({ [kind]: nm } as Partial<Form>)
  }
  const plus = (kind: Kind, label: string, has: boolean) => has ? { label, onClick: () => setModal({ kind, initial: '' }) } : undefined
  const onCreate = (kind: Kind, has: boolean) => has ? (typed: string) => setModal({ kind, initial: typed }) : undefined
  const titles: Record<Kind, [string, string, string]> = {
    supplier: ['Novo fornecedor', 'Nome do fornecedor', 'Ex.: Masterprint'], brand: ['Nova marca', 'Nome da marca', 'Ex.: Voolt3D'], color: ['Nova cor', 'Nome da cor', 'Ex.: Azul Bebê'],
  }

  return (
    <div className="dash">
      <section className="card">
        <h2>Novo rolo</h2>
        <p className="note">Comprou filamento? Lance em <a href="#/financeiro">Financeiro &gt; Compras</a>: os rolos entram aqui sozinhos, com a loja e a forma de pagamento. Use este cadastro para rolos que você já tinha.</p>
        <form onSubmit={(e) => { e.preventDefault(); void save() }} noValidate>
          <div className="pair">
          <div className="field">
            <Label htmlFor="f-material" info={AJUDA.material}>Material</Label>
            <span className="input"><select id="f-material" value={f.material} onChange={(e) => change({ material: e.target.value })}>{MATERIALS.map((m) => <option key={m}>{m}</option>)}</select></span>
          </div>
          <div className="field">
            <Label htmlFor="f-cor" info={AJUDA.cor} plus={plus('color', 'Cadastrar nova cor', !!onAddColor)}>Cor (opcional)</Label>
            <Combo id="f-cor" value={f.color} onChange={(v) => change({ color: v })} options={colorOpts} placeholder="Buscar: preto, azul, dual..." onCreate={onCreate('color', !!onAddColor)} />
          </div>
          </div>
          <div className="pair">
          <div className="field">
            <Label htmlFor="f-marca" info={AJUDA.marca} plus={plus('brand', 'Cadastrar nova marca', !!onAddBrand)}>Marca (opcional)</Label>
            <Combo id="f-marca" value={f.brand} onChange={(v) => change({ brand: v })} options={brandOpts} placeholder="Ex.: Masterprint" onCreate={onCreate('brand', !!onAddBrand)} />
          </div>
          <div className="field">
            <Label htmlFor="f-forn" info={AJUDA.fornecedor} plus={plus('supplier', 'Cadastrar novo fornecedor', !!onAddSupplier)}>Fornecedor (opcional)</Label>
            <Combo id="f-forn" value={f.supplier} onChange={(v) => change({ supplier: v })} options={supplierOpts} onCreate={onCreate('supplier', !!onAddSupplier)} />
          </div>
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
      <section className="card wide">
        <h2>Meus filamentos</h2>
        <Aviso erro={cloudMsg} />
        {!list.length ? (
          <p>Nenhum rolo cadastrado. Cadastre um e ele aparece na calculadora (modo Avançado).</p>
        ) : (
          <Tabela chave={(r) => r.id} linhas={list} colunas={[
            { titulo: 'Nome', cel: (r) => r.name }, { titulo: 'Marca e material', cel: (r) => [r.brand, r.material, r.color].filter(Boolean).join(' ') },
            { titulo: 'Fornecedor', cel: (r) => r.supplier || '-' },
            { titulo: 'Temp. bico/mesa', cel: (r) => (r.nozzleC === undefined && r.bedC === undefined ? '-' : `${r.nozzleC ?? '?'} / ${r.bedC ?? '?'} °C`) },
            { titulo: 'Compra', cel: (r) => diaBR(r.boughtAt) },
            { titulo: 'Status', cel: (r) => onUpdate ? (
              <select className="statusrolo" aria-label={`Status de ${r.name}`} value={statusDe(r)} onChange={(e) => void onUpdate({ ...r, status: e.target.value as StatusRolo })}>
                {STATUS_ROLO.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>) : (STATUS_ROLO.find((o) => o.value === statusDe(r))?.label ?? 'Novo') },
            { titulo: 'Rolo', cel: (r) => `${money(r.priceCents)} · ${r.weightG} g` }, { titulo: 'Restante', cel: (r) => onUpdate ? (
              <span className="input restante"><input aria-label={`Restante de ${r.name}`} inputMode="numeric" key={`${r.id}-${r.usedG ?? 0}`} defaultValue={restanteG(r)}
                onBlur={(e) => { const v = Number(e.target.value.replace(',', '.')); if (Number.isFinite(v) && v >= 0 && v <= r.weightG && Math.round(r.weightG - v) !== (r.usedG ?? 0)) void onUpdate({ ...r, usedG: Math.round(r.weightG - v), status: r.weightG - v <= 0 ? 'acabou' : statusDe(r) === 'acabou' ? 'em_uso' : r.status }); else e.target.value = String(restanteG(r)) }} /><i>g</i></span>
            ) : `${numero(restanteG(r), 0)} g` }, { titulo: 'Preço por kg', cel: (r) => <strong>{reais(pricePerKg(r))}</strong> },
            { titulo: 'Preço vale', cel: (r) => { const v = vig.get(r.id) ?? 'fila'; return <span className={`vig vig-${v}`}>{VIGENCIA_LABEL[v]}</span> } }]}
            acoes={(r) => <><Acao icone="duplicar" label={`Novo rolo igual a ${r.name}`} onClick={() => repeat(r)} /><BotaoExcluir nome={r.name} onConfirm={() => onRemove(r.id)} /></>} />
        )}
        <p className="note">Cada compra é um registro, com o preço que você pagou. O preço do rolo vale enquanto ele é gasto; quando acaba, vale o do próximo da mesma cor <Info label="Preço vale" text={AJUDA.vigenciaPreco} /> Os cálculos já salvos não mudam.</p>
      </section>
      {modal && <QuickAdd title={titles[modal.kind][0]} label={titles[modal.kind][1]} placeholder={titles[modal.kind][2]} initial={modal.initial}
        onSave={(n) => quick(modal.kind, n)} onClose={() => setModal(null)} />}
    </div>
  )
}
