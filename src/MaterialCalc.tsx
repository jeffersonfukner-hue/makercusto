// Calculadora > Avançado > Material: total do lote ou por cor, sempre com peça, purga e torre separadas
// (como o fatiador mostra). A tela soma sozinha; o desperdício fica guardado para as análises.
import { useState } from 'react'
import { CampoCor } from './CampoCor'
import { Fld, Segmentos } from './Campos'
import { Acao, ICONES } from './Icones'
import { AJUDA } from './ajuda'
import { resumoLinhas } from './domain/cost'
import { pricePerKg, type Filament } from './domain/filament'
import type { ColorLine } from './domain/product'
import { foldText, titleCase } from './domain/texto'
import { money, pct } from './format'

export type CorF = { color: string; fil: string; price: string; model: string; flushed: string; tower: string }
export type MatModo = 'total' | 'cor'
export type MatForm = { grams: string; pricePerKg: string; matModo: MatModo; matNome: string; modelG: string; flushedG: string; towerG: string; cores: CorF[] }

const num = (v: string) => Number(v.replace(',', '.'))
const ou0 = (v: string) => (v.trim() === '' ? 0 : num(v))
const t = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',')
export const corVazia = (price = ''): CorF => ({ color: '', fil: '', price, model: '', flushed: '', tower: '' })

/** Linhas de material do Avançado. Null quando não há detalhe (vale o peso total do Básico). */
export function linhasDoForm(f: MatForm): ColorLine[] | null {
  if (f.matModo === 'cor' && f.cores.length)
    return f.cores.map((c) => ({ color: c.color.trim(), pricePerKg: num(c.price), modelG: num(c.model), flushedG: ou0(c.flushed), towerG: ou0(c.tower) }))
  if (f.matModo === 'total' && (f.flushedG.trim() || f.towerG.trim() || f.modelG.trim()))
    return [{ color: f.matNome.trim(), pricePerKg: num(f.pricePerKg), modelG: num(f.modelG.trim() ? f.modelG : f.grams), flushedG: ou0(f.flushedG), towerG: ou0(f.towerG) }]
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
  if (!lines?.length) return { matModo: 'total', matNome: '', modelG: '', flushedG: '', towerG: '', cores: [] }
  const cores = lines.map((l) => ({ color: l.color, fil: '', price: t(l.pricePerKg), model: t(l.modelG), flushed: l.flushedG ? t(l.flushedG) : '', tower: l.towerG ? t(l.towerG) : '' }))
  if (lines.length === 1) return { matModo: 'total', matNome: lines[0].color, modelG: t(lines[0].modelG), flushedG: cores[0].flushed, towerG: cores[0].tower, cores }
  return { matModo: 'cor', matNome: '', modelG: '', flushedG: '', towerG: '', cores }
}

/** Sugestões da busca de filamento: os rolos cadastrados e a média de preço por material (ex.: "Média PLA"). */
export function sugestoesFilamento(filaments: Filament[]): { label: string; price: number; color: string }[] {
  const rolos = filaments.map((f) => ({ label: f.name, price: pricePerKg(f), color: f.color || f.name }))
  const grupos = new Map<string, number[]>()
  for (const f of filaments) if (f.material) grupos.set(f.material, [...(grupos.get(f.material) ?? []), pricePerKg(f)])
  const medias = [...grupos].map(([m, l]) => ({ label: `Média ${m} (${t(l.reduce((a, b) => a + b, 0) / l.length)} R$/kg)`, price: Math.round((l.reduce((a, b) => a + b, 0) / l.length) * 100) / 100, color: m }))
  return [...medias, ...rolos]
}

/** Material do Avançado, no mesmo jeito "caixa de loja" dos Itens comprados: busca primeiro, números pequenos ao lado. */
export function MaterialAvancado<F extends MatForm>({ form, setForm, filaments, falta, id }: {
  form: F; setForm: (f: F) => void; filaments: Filament[] | null; falta: (k: string) => boolean; id: (k: string) => string
}) {
  const [novo, setNovo] = useState<CorF>(() => corVazia(form.pricePerKg))
  const [erro, setErro] = useState<'price' | 'model' | null>(null)
  const [editando, setEditando] = useState<number | null>(null)
  const sug = sugestoesFilamento(filaments ?? [])
  const opcoes = sug.map((x) => x.label)
  const achar = (v: string) => sug.find((x) => foldText(x.label) === foldText(v))
  // Peça vazia no total mostra o peso do Básico; ao mexer em qualquer campo, esse valor fica fixo (senão a purga somaria nele).
  const set = (p: Partial<MatForm>) => {
    const base = form.matModo === 'total' && !form.modelG.trim() ? { ...form, modelG: form.grams } : form
    setForm(sincronizar({ ...base, ...p }))
  }
  const setCor = (n: number, p: Partial<CorF>) => set({ cores: form.cores.map((c, i) => (i === n ? { ...c, ...p } : c)) })
  const escolherModo = (m: MatModo) => {
    // Ao abrir "Por cor" pela primeira vez, a primeira cor já vem com o que estava no total.
    if (m === 'cor' && !form.cores.length && (form.modelG || form.grams))
      set({ matModo: m, cores: [{ ...corVazia(form.pricePerKg), color: form.matNome, model: form.modelG || form.grams, flushed: form.flushedG, tower: form.towerG }] })
    else set({ matModo: m })
  }
  const ruim = (v: string) => v.trim() === '' || !Number.isFinite(num(v)) || num(v) < 0
  const invalido = (c: CorF) => (ruim(c.price) ? 'price' : ruim(c.model) || [c.flushed, c.tower].some((v) => v.trim() !== '' && ruim(v)) ? 'model' : null)
  const adicionar = () => {
    const e = invalido(novo)
    setErro(e)
    if (e) { document.getElementById(id(`novacor-${e}`))?.focus(); return }
    set({ cores: [...form.cores, { ...novo, color: novo.color.trim() }] }); setNovo(corVazia(novo.price))
    window.setTimeout(() => document.getElementById(id('novacor-color'))?.focus(), 0)
  }
  const enter = (e: React.KeyboardEvent) => { if (e.key === 'Enter' && !(e.target as HTMLElement).getAttribute('aria-activedescendant')) { e.preventDefault(); adicionar() } }
  const g = (k: 'model' | 'flushed' | 'tower', value: string, on: (v: string) => void, fid?: string, miss?: boolean) => (
    <Fld id={fid} missing={miss} label={{ model: 'Peça', flushed: 'Purga', tower: 'Torre' }[k]} info={AJUDA[{ model: 'pecaG', flushed: 'purgaG', tower: 'torreG' }[k] as 'pecaG']}
      unit="g" value={value} onChange={on} placeholder={k === 'model' ? '' : '0'} />
  )
  // Cor padrão do app (lista pronta + suas cores + cadastrar), com os filamentos e as médias no topo da lista.
  const busca = (fid: string, value: string, onChange: (v: string) => void, onPick: (v: string) => void, miss?: boolean) => (
    <div className="caixa-item">
      <CampoCor id={fid} label="Cor ou filamento" info={AJUDA.buscaFilamento} missing={miss} value={value} onChange={onChange} onPick={onPick} extras={opcoes} placeholder="Buscar ou digitar" />
    </div>
  )
  const linhas = linhasDoForm(form)
  const r = linhas && linhas.every((x) => [x.modelG, x.flushedG, x.towerG].every(Number.isFinite)) ? resumoLinhas(linhas) : null
  const gramas = (c: CorF) => ou0(c.model) + ou0(c.flushed) + ou0(c.tower)
  return (
    <>
      <Segmentos legend="Como informar o filamento" info={AJUDA.matModo} value={form.matModo} onChange={escolherModo}
        options={[{ value: 'total', label: 'Total do lote' }, { value: 'cor', label: 'Por cor' }]} />
      {form.matModo === 'total' ? (
        <div className="caixa mat total">
          {busca(id('matNome'), form.matNome, (v) => set({ matNome: v }), (v) => { const x = achar(v); set(x ? { matNome: x.color || form.matNome, pricePerKg: t(x.price) } : { matNome: v }) })}
          {g('model', form.modelG || form.grams, (v) => set({ modelG: v }), id('cor-0-model'), falta('cor-0-model') || falta('grams'))}
          {g('flushed', form.flushedG, (v) => set({ flushedG: v }))}
          {g('tower', form.towerG, (v) => set({ towerG: v }))}
          <Fld id={id('pricePerKg')} missing={falta('pricePerKg') || falta('cor-0-price')} label="Preço" info={AJUDA.pricePerKg} unit="R$/kg" value={form.pricePerKg} onChange={(v) => set({ pricePerKg: v })} />
        </div>
      ) : (
        <>
          <div className="caixa mat cor" onKeyDown={enter}>
            {busca(id('novacor-color'), novo.color, (v) => setNovo({ ...novo, color: v }), (v) => { const x = achar(v); setNovo(x ? { ...novo, color: x.color || novo.color, price: t(x.price) } : { ...novo, color: v }) })}
            <Fld id={id('novacor-price')} missing={erro === 'price'} label="Preço" info={AJUDA.pricePerKg} unit="R$/kg" value={novo.price} onChange={(v) => setNovo({ ...novo, price: v })} />
            {g('model', novo.model, (v) => setNovo({ ...novo, model: v }), id('novacor-model'), erro === 'model')}
            {g('flushed', novo.flushed, (v) => setNovo({ ...novo, flushed: v }))}
            {g('tower', novo.tower, (v) => setNovo({ ...novo, tower: v }))}
            <button type="button" className="primary caixa-add" aria-label="Adicionar cor à lista" title="Adicionar cor" onClick={adicionar}>{ICONES.mais}<span className="so-celular">Adicionar cor</span></button>
          </div>
          {erro && <p className="loss caixa-erro" role="alert">{erro === 'price' ? 'Informe o preço do filamento em R$/kg.' : 'Informe os gramas da peça (purga e torre: zero ou mais).'}</p>}
          {form.cores.length === 0 ? (
            <div className="caixa-vazia">{ICONES.caixa}<span>Nenhuma cor adicionada</span><small>Busque o filamento ou digite a cor, preencha os gramas e toque em +.</small></div>
          ) : (
            <ul className="caixa-lista">
              {form.cores.map((c, n) => {
                const aberto = editando === n || invalido(c) !== null
                const nome = c.color.trim() ? titleCase(c.color.trim()) : `Cor ${n + 1}`
                return (
                  <li key={n} className={aberto ? 'aberto' : undefined}>
                    {aberto ? (
                      <div className="caixa-edita">
                        <div className="caixa mat cor edita">
                          <CampoCor id={id(`cor-${n}-color`)} value={c.color} onChange={(v) => setCor(n, { color: v })} />
                          <Fld id={id(`cor-${n}-price`)} missing={falta(`cor-${n}-price`) || ruim(c.price)} label="Preço" unit="R$/kg" value={c.price} onChange={(v) => setCor(n, { price: v })} />
                          {g('model', c.model, (v) => setCor(n, { model: v }), id(`cor-${n}-model`), falta(`cor-${n}-model`) || ruim(c.model))}
                          {g('flushed', c.flushed, (v) => setCor(n, { flushed: v }))}
                          {g('tower', c.tower, (v) => setCor(n, { tower: v }))}
                        </div>
                        <p className="rowacts">
                          {invalido(c) === null && <button type="button" onClick={() => setEditando(null)}>Pronto</button>}
                          <Acao icone="excluir" perigo label={`Remover ${nome}`} onClick={() => { setEditando(null); set({ cores: form.cores.filter((_, i) => i !== n) }) }} />
                        </p>
                      </div>
                    ) : (
                      <>
                        <span className="caixa-nome">{nome}<small>{c.price} R$/kg</small></span>
                        <span className="caixa-qtd">{c.model} g{ou0(c.flushed) ? ` + ${c.flushed} purga` : ''}{ou0(c.tower) ? ` + ${c.tower} torre` : ''}</span>
                        <strong className="caixa-tot">{t(gramas(c))} g · {money(Math.round(gramas(c) * num(c.price) / 10))}</strong>
                        <span className="caixa-acts">
                          <Acao icone="editar" label={`Editar ${nome}`} onClick={() => setEditando(n)} />
                          <Acao icone="excluir" perigo label={`Remover ${nome}`} onClick={() => set({ cores: form.cores.filter((_, i) => i !== n) })} />
                        </span>
                      </>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
      {r && r.grams > 0 && (
        <p className="note matresumo">Total gasto: <strong>{t(r.grams)} g</strong> · na peça {t(r.model)} g · purga e torre {t(r.waste)} g ({pct(r.waste / r.grams)})</p>
      )}
    </>
  )
}
