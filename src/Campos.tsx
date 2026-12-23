import { Aviso } from './Aviso'
import { AJUDA } from './ajuda'
import { KINDS, type Kind } from './domain/saved'
import { Modal } from './Janela'
import { cloneElement, useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { canonical, searchOptions } from './domain/catalogo'
import { foldText, OPCOES_CAIXA } from './domain/texto'
import { TITULO_CAIXA, trocarCaixa, VOLTAR, type MemoriaCaixa } from './caixa'
import type { Falta } from './domain/faltas'
import { ListaFaltas, useConferir } from './Pendencias'

// "i" de ajuda: aparece ao passar o mouse ou focar, e fixa ao clicar ou tocar. Esc ou clique fora fecha.
export function Info({ label, text }: { label: string; text: string }) {
  const [hover, setHover] = useState(false)
  const [pinned, setPinned] = useState(false)
  const [shift, setShift] = useState(0)
  const root = useRef<HTMLSpanElement>(null)
  const tip = useRef<HTMLSpanElement>(null)
  const id = useId()
  const open = hover || pinned
  useEffect(() => {
    if (!open || !tip.current) return
    // Mantém a caixa dentro da tela: empurra para a esquerda se passar da borda direita, para a direita se passar da esquerda.
    const r = tip.current.getBoundingClientRect()
    const base = r.left - shift
    const over = base + r.width - (window.innerWidth - 8)
    setShift(over > 0 ? -over : base < 8 ? 8 - base : 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  useEffect(() => {
    if (!pinned) return
    const out = (e: MouseEvent | TouchEvent) => { if (!root.current?.contains(e.target as Node)) setPinned(false) }
    document.addEventListener('mousedown', out); document.addEventListener('touchstart', out)
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('touchstart', out) }
  }, [pinned])
  return (
    <span className="info" ref={root} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <button type="button" className="ibtn" aria-label={`Ajuda: ${label}`} aria-keyshortcuts="Alt+I" aria-describedby={open ? id : undefined} aria-expanded={open}
        onFocus={() => setHover(true)} onBlur={() => setHover(false)}
        onClick={() => setPinned((p) => !p)}
        onKeyDown={(e) => { if (e.key === 'Escape') { setPinned(false); setHover(false) } }}>i</button>
      {open && <span role="tooltip" id={id} ref={tip} className="tip" style={{ transform: `translateX(${shift}px)` }}>{text}</span>}
    </span>
  )
}

// Botão "Aa": troca maiúsculas e minúsculas do campo indicado. Usa a lista do próprio aparelho (boa no celular e no teclado).
export function CaixaTexto({ para, rotulo }: { para: string; rotulo: string }) {
  const memoria = useRef<MemoriaCaixa | null>(null)
  return (
    <select className="caixatexto" title={TITULO_CAIXA} aria-label={`${TITULO_CAIXA}: ${rotulo}`} aria-keyshortcuts="Alt+M" value=""
      onChange={(e) => { const campo = document.getElementById(para); if (campo) memoria.current = trocarCaixa(campo as HTMLInputElement, e.target.value, memoria.current) }}>
      <option value="" hidden>Aa</option>
      {OPCOES_CAIXA.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      <option value={VOLTAR}>Voltar como estava</option>
    </select>
  )
}

// Etiqueta do campo com "i" de ajuda e "+" de cadastro rápido, tudo na mesma linha.
export function Label({ htmlFor, children, plus, info, caixa }: {
  htmlFor?: string; caixa?: boolean; children: ReactNode; plus?: { label: string; onClick: () => void }; info?: string
}) {
  const text = typeof children === 'string' ? children : ''
  return (
    <div className="lab">
      <label htmlFor={htmlFor}>{children}</label>
      {info && <Info label={text} text={info} />}
      {caixa && htmlFor && <CaixaTexto para={htmlFor} rotulo={text} />}
      {plus && <button type="button" className="plus" aria-label={plus.label} title={plus.label} onClick={plus.onClick}>+</button>}
    </div>
  )
}

// Campo numérico ou de texto compacto: etiqueta + "i" + (opcional) "+", caixa com unidade à direita.
// `caixa`: botão "Aa" para texto livre. Já vem ligado no texto longo; desligar com `caixa={false}`.
export function Fld({ label, info, unit, value, onChange, mode = 'decimal', placeholder, maxLength, plus, children, id: forcedId, missing, caixa = children != null && (children as ReactElement).type === 'textarea' }: {
  caixa?: boolean; id?: string; missing?: boolean; label: string; info?: string; unit?: string; value?: string; onChange?: (v: string) => void
  mode?: 'decimal' | 'numeric' | 'text'; placeholder?: string; maxLength?: number
  plus?: { label: string; onClick: () => void }; children?: ReactNode
}) {
  const auto = useId()
  const id = forcedId ?? auto
  return (
    <div className="field">
      <Label htmlFor={id} info={info} plus={plus} caixa={caixa}>{label}</Label>
      {children ? <span className={missing ? 'input missing' : 'input'}>{cloneElement(children as ReactElement<{ id?: string }>, { id })}</span> : (
        <span className={missing ? 'input missing' : 'input'}>
          <input id={id} aria-invalid={missing || undefined} inputMode={mode === 'text' ? undefined : mode} value={value ?? ''} placeholder={placeholder} maxLength={maxLength}
            onChange={(e) => onChange?.(e.target.value)} />
          {unit && <em>{unit}</em>}
        </span>
      )}
    </div>
  )
}

// Cadastro rápido com poucos campos, para o "+" de qualquer lista: salva e devolve a pessoa ao ponto onde estava.
export type QuickField = { key: string; label: string; info?: string; initial?: string; unit?: string; kind?: 'text' | 'number' | 'select' | 'date'; options?: (string | { value: string; label: string })[] }
// `validar` devolve o que falta com a chave do campo (a mesma de `fields`): laranja e lista clicável, como nos cadastros.
export function QuickForm({ title, fields, note, onSave, onClose, validar }: {
  title: string; fields: QuickField[]; note?: string; onSave: (v: Record<string, string>) => Promise<void>; onClose: () => void
  validar?: (v: Record<string, string>) => Falta[]
}) {
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.key, f.initial ?? ''])))
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const base = useId()
  const c = useConferir(validar?.(vals) ?? [], base)
  const submit = async () => {
    if (!c.conferir()) { setErr(''); return }
    setBusy(true); setErr('')
    try { await onSave(vals); onClose() } catch (e) { setErr((e as Error).message); setBusy(false) }
  }
  return (
    <Modal titulo={title} onClose={onClose}>
        <form onSubmit={(e) => { e.preventDefault(); void submit() }} noValidate>
          {fields.map((f) => f.kind === 'date' ? (
            <DateParts key={f.key} id={`${base}-${f.key}`} legend={f.label} info={f.info} missing={c.falta(f.key)} value={vals[f.key]} onChange={(v) => setVals({ ...vals, [f.key]: v })} />
          ) : (
            <div className="field" key={f.key}>
              <Label htmlFor={`${base}-${f.key}`} info={f.info}>{f.label}</Label>
              <span className={c.falta(f.key) ? 'input missing' : 'input'}>
                {f.kind === 'select' ? (
                  <select id={`${base}-${f.key}`} value={vals[f.key]} onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })}>
                    {f.options?.map((o) => typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                ) : (
                  <input id={`${base}-${f.key}`} inputMode={f.kind === 'number' ? 'decimal' : undefined} value={vals[f.key]} maxLength={60}
                    onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })} />
                )}
                {f.unit && <em>{f.unit}</em>}
              </span>
            </div>
          ))}
          <small>{note ?? 'Só o essencial. Os detalhes você completa depois, na tela de cadastro.'}</small>
          <ListaFaltas faltas={c.mostrar} prefixo={base} />
          <Aviso erro={err} />
          <div className="rowacts modalacts">
            <button type="button" onClick={onClose}>Cancelar</button>
            <button type="submit" className="primary" disabled={busy}>Salvar</button>
          </div>
        </form>
    </Modal>
  )
}

// Campo de texto com lista de sugestões que filtra enquanto a pessoa digita (sem acento e sem diferença de maiúscula).
// Aceita texto livre: ao sair do campo, a escrita da lista ou o padrão "Título" é aplicado.
// onPick: escolher uma opção da lista faz algo além de preencher (ex.: abrir o cálculo salvo). detalhe: texto pequeno ao lado da opção.
export function Combo({ id, value, onChange, options, placeholder, onCreate, missing, onPick, detalhe, maxLength }: {
  id: string; value: string; onChange: (v: string) => void; options: string[]; placeholder?: string; onCreate?: (typed: string) => void; missing?: boolean
  onPick?: (opcao: string) => void; detalhe?: (opcao: string) => string; maxLength?: number
}) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const listId = useId()
  const found = searchOptions(options, value)
  const typed = value.trim()
  const exact = options.some((o) => foldText(o) === foldText(typed))
  const rows: { text: string; isNew?: boolean }[] = [...found.map((text) => ({ text })), ...(onCreate && typed && !exact ? [{ text: typed, isNew: true }] : [])]
  const shown = open && rows.length > 0

  const pick = (i: number) => {
    const r = rows[i]
    if (!r) return
    setOpen(false); setActive(-1)
    if (r.isNew) onCreate?.(r.text); else { onChange(r.text); onPick?.(r.text) }
  }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(rows.length - 1, a + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)) }
    else if (e.key === 'Enter' && shown && active >= 0) { e.preventDefault(); pick(active) }
    else if (e.key === 'Escape' && shown) { e.preventDefault(); setOpen(false); setActive(-1) }
  }
  return (
    <span className={missing ? 'input combo missing' : 'input combo'}>
      <input id={id} value={value} placeholder={placeholder} maxLength={maxLength} autoComplete="off" role="combobox" aria-expanded={shown} aria-controls={listId}
        aria-autocomplete="list" aria-activedescendant={shown && active >= 0 ? `${listId}-${active}` : undefined}
        onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1) }}
        onFocus={() => setOpen(true)}
        onBlur={() => { setOpen(false); setActive(-1); const c = canonical(options, value); if (c !== value) onChange(c) }}
        onKeyDown={onKey} />
      {shown && (
        <ul className="opts" role="listbox" id={listId} onMouseDown={(e) => e.preventDefault()}>
          {rows.map((r, i) => (
            <li key={`${r.isNew ? 'n' : 'o'}-${r.text}`} id={`${listId}-${i}`} role="option" aria-selected={i === active} className={r.isNew ? 'new' : undefined} onClick={() => pick(i)}>
              {r.isNew ? <>+ Cadastrar “{r.text}”</> : <>{r.text}{detalhe && <small className="opt-detalhe"> {detalhe(r.text)}</small>}</>}
            </li>
          ))}
        </ul>
      )}
    </span>
  )
}

// Cadastro rápido: só o nome, para não perder o fluxo. Os detalhes ficam na tela de cadastro dedicada.
export function QuickAdd({ title, label, initial = '', placeholder, onSave, onClose }: {
  title: string; label: string; initial?: string; placeholder?: string; onSave: (name: string) => Promise<void>; onClose: () => void
}) {
  const [name, setName] = useState(initial)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const iid = useId()
  const c = useConferir(name.trim() ? [] : [{ campo: 'name', msg: `Preencha: ${label}.` }], iid)
  const submit = async () => {
    if (!c.conferir()) { setErr(''); return }
    setBusy(true); setErr('')
    try { await onSave(name); onClose() } catch (e) { setErr((e as Error).message); setBusy(false) }
  }
  return (
    <Modal titulo={title} onClose={onClose}>
        <form onSubmit={(e) => { e.preventDefault(); void submit() }} noValidate>
          <label htmlFor={c.id('name')}>{label}</label>
          <span className={c.falta('name') ? 'input missing' : 'input'}><input id={c.id('name')} ref={input} value={name} placeholder={placeholder} maxLength={60} onChange={(e) => setName(e.target.value)} /></span>
          <small>Só o nome. Os detalhes você completa depois, na tela de cadastro.</small>
          <ListaFaltas faltas={c.mostrar} prefixo={iid} />
          <Aviso erro={err} />
          <div className="rowacts modalacts">
            <button type="button" onClick={onClose}>Cancelar</button>
            <button type="submit" className="primary" disabled={busy}>Salvar</button>
          </div>
        </form>
    </Modal>
  )
}

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const daysIn = (y: number, m: number) => new Date(y, m, 0).getDate()
const pad = (n: number) => String(n).padStart(2, '0')

// Campo de data do app inteiro (padrão do dono, 02/12/2026): campo com o dia (DD/MM/AAAA) e botão de calendário.
// O calendário abre embaixo, com mês e ano em listas, setas para o mês anterior e o seguinte e os dias da semana.
// Também aceita digitar a data. Nunca usa o calendário do navegador. `opcional` permite limpar; `min` bloqueia dias antes.
const DIAS_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab']
const isoData = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`
const brData = (v: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); return m ? `${m[3]}/${m[2]}/${m[1]}` : '' }
function lerBr(t: string): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t.trim())
  if (!m) return null
  const d = Number(m[1]), mo = Number(m[2]), y = Number(m[3])
  return mo >= 1 && mo <= 12 && d >= 1 && d <= daysIn(y, mo) ? isoData(y, mo, d) : null
}
export function DateParts({ value, onChange, legend, info, opcional, id, missing, min }: {
  value: string; onChange: (v: string) => void; legend: string; info?: string; opcional?: boolean; id?: string; missing?: boolean; min?: string
}) {
  const auto = useId()
  const base = id ?? auto
  const hoje = new Date()
  const hojeIso = isoData(hoje.getFullYear(), hoje.getMonth() + 1, hoje.getDate())
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  const [aberto, setAberto] = useState(false)
  const [vista, setVista] = useState({ y: m ? Number(m[1]) : hoje.getFullYear(), m: m ? Number(m[2]) : hoje.getMonth() + 1 })
  const [texto, setTexto] = useState(brData(value))
  const caixa = useRef<HTMLDivElement>(null)
  useEffect(() => { setTexto(brData(value)) }, [value])
  useEffect(() => {
    if (!aberto) return
    const fora = (e: MouseEvent) => { if (caixa.current && !caixa.current.contains(e.target as Node)) setAberto(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false) }
    document.addEventListener('mousedown', fora); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', fora); document.removeEventListener('keydown', esc) }
  }, [aberto])
  const abrir = () => { const mm = /^(\d{4})-(\d{2})/.exec(value); setVista(mm ? { y: Number(mm[1]), m: Number(mm[2]) } : { y: hoje.getFullYear(), m: hoje.getMonth() + 1 }); setAberto((a) => !a) }
  const escolher = (v: string) => { if (min && v < min) return; onChange(v); setAberto(false) }
  const mudarMes = (n: number) => { const t = vista.y * 12 + vista.m - 1 + n; setVista({ y: Math.floor(t / 12), m: (t % 12) + 1 }) }
  const anos = Array.from({ length: 12 }, (_, i) => Math.min(hoje.getFullYear() - 7, vista.y) + i)
  if (!anos.includes(vista.y)) anos.push(vista.y)
  // 6 semanas: dias do mês anterior e do seguinte aparecem apagados.
  const primeiro = new Date(vista.y, vista.m - 1, 1).getDay()
  const celulas = Array.from({ length: 42 }, (_, k) => { const d = new Date(vista.y, vista.m - 1, 1 - primeiro + k); return { iso: isoData(d.getFullYear(), d.getMonth() + 1, d.getDate()), dia: d.getDate(), fora: d.getMonth() + 1 !== vista.m } })
  const digitou = (t: string) => {
    const so = t.replace(/[^\d/]/g, '').slice(0, 10)
    setTexto(so)
    const v = lerBr(so)
    if (v && !(min && v < min)) onChange(v)
    else if (!so && opcional) onChange('')
  }
  return (
    <div className="field datapick" ref={caixa}>
      <Label htmlFor={`${base}-txt`} info={info}>{legend}</Label>
      <span className={missing ? 'input missing' : 'input'}>
        <input id={`${base}-txt`} inputMode="numeric" placeholder="DD/MM/AAAA" value={texto} aria-invalid={missing || undefined}
          onChange={(e) => digitou(e.target.value)} onBlur={() => setTexto(brData(value))} />
        <button type="button" className="calbtn" aria-label={`Abrir calendário: ${legend}`} aria-expanded={aberto} onClick={abrir}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
        </button>
      </span>
      {aberto && (
        <div className="calpop" role="dialog" aria-label={`Calendário: ${legend}`}>
          <div className="calhead">
            <button type="button" aria-label="Mês anterior" onClick={() => mudarMes(-1)}>‹</button>
            <select aria-label="Mês" value={vista.m} onChange={(e) => setVista({ ...vista, m: Number(e.target.value) })}>{MONTHS.map((n, k) => <option key={n} value={k + 1}>{n}</option>)}</select>
            <select aria-label="Ano" value={vista.y} onChange={(e) => setVista({ ...vista, y: Number(e.target.value) })}>{anos.sort((a, b) => a - b).map((a) => <option key={a} value={a}>{a}</option>)}</select>
            <button type="button" aria-label="Próximo mês" onClick={() => mudarMes(1)}>›</button>
          </div>
          <div className="calgrid">
            {DIAS_SEMANA.map((d) => <span key={d} className="calsem">{d}</span>)}
            {celulas.map((c) => (
              <button type="button" key={c.iso} className={['caldia', c.fora && 'fora', c.iso === value && 'sel', c.iso === hojeIso && 'hoje'].filter(Boolean).join(' ')}
                aria-label={brData(c.iso)} aria-pressed={c.iso === value} disabled={!!min && c.iso < min} onClick={() => escolher(c.iso)}>{c.dia}</button>
            ))}
          </div>
          <div className="calfoot">
            <button type="button" className="textbtn" onClick={() => escolher(hojeIso)} disabled={!!min && hojeIso < min}>Hoje</button>
            {opcional && <button type="button" className="textbtn" onClick={() => { onChange(''); setAberto(false) }}>Limpar</button>}
          </div>
        </div>
      )}
    </div>
  )
}

/** Seletor de 2 ou 3 opções na altura de um campo (Tipo, Material total ou por cor...). Um só desenho no app. */
export function Segmentos<T extends string>({ legend, info, value, options, onChange }: {
  legend: string; info?: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void
}) {
  return (
    <fieldset className="kind">
      <legend className="lab">{legend}{info && <Info label={legend} text={info} />}</legend>
      <div className="kindopts" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map((k) => (
          <button type="button" key={k.value} aria-pressed={value === k.value} onClick={() => onChange(k.value)}>{k.label}</button>
        ))}
      </div>
    </fieldset>
  )
}

// Escolha do tipo do trabalho (Parte ou Produto final): a mesma na Calculadora e no Produto.
export function KindPick({ value, onChange }: { value: Kind; onChange: (k: Kind) => void }) {
  return <Segmentos legend="Tipo" info={AJUDA.tipoTrabalho} value={value} options={KINDS} onChange={onChange} />
}
