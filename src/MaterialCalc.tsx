// Calculadora > Avançado > Material: total do lote ou por cor, sempre com peça, purga e torre separadas
// (como o fatiador mostra). A tela soma sozinha; o desperdício fica guardado para as análises.
import { Fld, Segmentos } from './Campos'
import { EscolherFilamento } from './Escolher'
import { Adicionar, Bloco } from './Repetir'
import { AJUDA } from './ajuda'
import { resumoLinhas } from './domain/cost'
import { pricePerKg, type Filament } from './domain/filament'
import type { ColorLine } from './domain/product'
import { titleCase } from './domain/texto'
import { pct } from './format'

export type CorF = { color: string; fil: string; price: string; model: string; flushed: string; tower: string }
export type MatModo = 'total' | 'cor'
export type MatForm = { grams: string; pricePerKg: string; matModo: MatModo; modelG: string; flushedG: string; towerG: string; cores: CorF[] }

const num = (v: string) => Number(v.replace(',', '.'))
const ou0 = (v: string) => (v.trim() === '' ? 0 : num(v))
const t = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',')
export const corVazia = (price = ''): CorF => ({ color: '', fil: '', price, model: '', flushed: '', tower: '' })

/** Linhas de material do Avançado. Null quando não há detalhe (vale o peso total do Básico). */
export function linhasDoForm(f: MatForm): ColorLine[] | null {
  if (f.matModo === 'cor' && f.cores.length)
    return f.cores.map((c) => ({ color: c.color.trim(), pricePerKg: num(c.price), modelG: num(c.model), flushedG: ou0(c.flushed), towerG: ou0(c.tower) }))
  if (f.matModo === 'total' && (f.flushedG.trim() || f.towerG.trim() || f.modelG.trim()))
    return [{ color: '', pricePerKg: num(f.pricePerKg), modelG: num(f.modelG.trim() ? f.modelG : f.grams), flushedG: ou0(f.flushedG), towerG: ou0(f.towerG) }]
  return null
}
/** Mantém o peso total (e, por cor, o preço médio) do Básico igual ao detalhe do Avançado. */
function sincronizar<F extends MatForm>(f: F): F {
  const l = linhasDoForm(f)
  if (!l || !l.every((x) => [x.modelG, x.flushedG, x.towerG].every(Number.isFinite))) return f
  const r = resumoLinhas(l)
  return { ...f, grams: t(r.grams), ...(f.matModo === 'cor' && Number.isFinite(r.pricePerKg) ? { pricePerKg: t(r.pricePerKg) } : {}) }
}
/** Volta do que foi salvo (linhas) para o formulário. */
export function matDoInput(lines: ColorLine[] | undefined): Partial<MatForm> {
  if (!lines?.length) return { matModo: 'total', modelG: '', flushedG: '', towerG: '', cores: [] }
  const cores = lines.map((l) => ({ color: l.color, fil: '', price: t(l.pricePerKg), model: t(l.modelG), flushed: l.flushedG ? t(l.flushedG) : '', tower: l.towerG ? t(l.towerG) : '' }))
  if (lines.length === 1) return { matModo: 'total', modelG: t(lines[0].modelG), flushedG: cores[0].flushed, towerG: cores[0].tower, cores }
  return { matModo: 'cor', modelG: '', flushedG: '', towerG: '', cores }
}

export function MaterialAvancado<F extends MatForm>({ form, setForm, filaments, fil, onFil, onNovoFil, falta, id }: {
  form: F; setForm: (f: F) => void; filaments: Filament[] | null; fil: string; onFil: (id: string) => void; onNovoFil?: () => void
  falta: (k: string) => boolean; id: (k: string) => string
}) {
  // Peça vazia no total mostra o peso do Básico; ao mexer em qualquer campo, esse valor fica fixo (senão a purga somaria nele).
  const set = (p: Partial<MatForm>) => {
    const base = form.matModo === 'total' && !form.modelG.trim() ? { ...form, modelG: form.grams } : form
    setForm(sincronizar({ ...base, ...p }))
  }
  const setCor = (n: number, p: Partial<CorF>) => set({ cores: form.cores.map((c, i) => (i === n ? { ...c, ...p } : c)) })
  const escolherModo = (m: MatModo) => {
    // Ao abrir "Por cor" pela primeira vez, a primeira cor já vem com o que estava no total.
    if (m === 'cor' && !form.cores.length) set({ matModo: m, cores: [{ ...corVazia(form.pricePerKg), model: form.modelG || form.grams, flushed: form.flushedG, tower: form.towerG }] })
    else set({ matModo: m })
  }
  const linhas = linhasDoForm(form)
  const r = linhas && linhas.every((x) => [x.modelG, x.flushedG, x.towerG].every(Number.isFinite)) ? resumoLinhas(linhas) : null
  const pesos = (pre: string, v: { model: string; flushed: string; tower: string }, on: (k: 'model' | 'flushed' | 'tower', x: string) => void, idx: number) => (
    <div className="trio">
      <Fld id={id(`cor-${idx}-model`)} missing={falta(`cor-${idx}-model`) || falta('grams')} label={`${pre}Peça`} info={AJUDA.pecaG} unit="g" value={v.model} onChange={(x) => on('model', x)} />
      <Fld label="Purga" info={AJUDA.purgaG} unit="g" value={v.flushed} onChange={(x) => on('flushed', x)} placeholder="0" />
      <Fld label="Torre" info={AJUDA.torreG} unit="g" value={v.tower} onChange={(x) => on('tower', x)} placeholder="0" />
    </div>
  )
  return (
    <>
      <Segmentos legend="Como informar o filamento" info={AJUDA.matModo} value={form.matModo} onChange={escolherModo}
        options={[{ value: 'total', label: 'Total do lote' }, { value: 'cor', label: 'Por cor' }]} />
      {form.matModo === 'total' ? (
        <>
          {pesos('', { model: form.modelG || form.grams, flushed: form.flushedG, tower: form.towerG }, (k, x) => set({ [{ model: 'modelG', flushed: 'flushedG', tower: 'towerG' }[k]]: x } as Partial<MatForm>), 0)}
          <Fld id={id('pricePerKg')} missing={falta('pricePerKg') || falta('cor-0-price')} label="Preço do filamento" info={AJUDA.pricePerKg} unit="R$/kg" value={form.pricePerKg} onChange={(x) => { onFil(''); set({ pricePerKg: x }) }} />
          {filaments && <EscolherFilamento label="Do cadastro (opcional)" value={fil} onChange={onFil} filaments={filaments} onNovo={onNovoFil} />}
        </>
      ) : (
        <>
          {form.cores.map((c, n) => (
            <Bloco key={n} titulo={c.color.trim() ? titleCase(c.color.trim()) : `Cor ${n + 1}`} rotuloRemover={`Remover cor ${c.color.trim() || n + 1}`}
              onRemover={form.cores.length > 1 ? () => set({ cores: form.cores.filter((_, i) => i !== n) }) : undefined}>
              <div className="pair">
                <Fld label="Cor" info={AJUDA.corLinha} mode="text" value={c.color} onChange={(x) => setCor(n, { color: x })} placeholder="Ex.: Vermelho" maxLength={40} />
                <Fld id={id(`cor-${n}-price`)} missing={falta(`cor-${n}-price`)} label="Preço do filamento" info={AJUDA.pricePerKg} unit="R$/kg" value={c.price} onChange={(x) => setCor(n, { price: x, fil: '' })} />
              </div>
              {filaments && <EscolherFilamento label="Do cadastro (opcional)" value={c.fil} filaments={filaments} onNovo={onNovoFil} onChange={(fid) => {
                const f = filaments.find((x) => x.id === fid)
                setCor(n, f ? { fil: fid, price: t(pricePerKg(f)), color: c.color.trim() || f.color || f.name } : { fil: '' })
              }} />}
              {pesos('', c, (k, x) => setCor(n, { [k]: x }), n)}
            </Bloco>
          ))}
          <Adicionar onClick={() => set({ cores: [...form.cores, corVazia(form.cores.at(-1)?.price ?? form.pricePerKg)] })} disabled={form.cores.length >= 16}>Adicionar cor</Adicionar>
        </>
      )}
      {r && r.grams > 0 && (
        <p className="note matresumo">Total gasto: <strong>{t(r.grams)} g</strong> · na peça {t(r.model)} g · purga e torre {t(r.waste)} g ({pct(r.waste / r.grams)})</p>
      )}
    </>
  )
}
