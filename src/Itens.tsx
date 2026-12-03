import { useEffect, useRef, useState } from 'react'
import type { Supply, SupplyDraft } from './domain/supply'
import type { Bought } from './domain/cost'
import type { Linha } from './domain/trabalhos'
import { money } from './format'
import { AJUDA } from './ajuda'
import { Combo, Fld, Info, Label } from './Campos'
import { Acao, ICONES } from './Icones'
import { foldText } from './domain/texto'
import { QuickSupply } from './Rapido'

// Item comprado como texto de formulário. É o formato único das duas telas (Calculadora e Produto).
export type ItemF = { name: string; price: string; qty: string; ref?: string }

const t = (n: number) => String(n).replace('.', ',')
const num = (v: string) => Number(v.replace(',', '.'))
const bad = (v: string) => v.trim() === '' || Number.isNaN(num(v))

export const itensParaInput = (l: ItemF[]): Bought[] => l.map((b) => ({ name: b.name, price: num(b.price), qty: num(b.qty) }))
export const itensDoInput = (l: Bought[] = []): ItemF[] => l.map((b) => ({ name: b.name, price: t(b.price), qty: String(b.qty) }))
export const itensValidos = (l: unknown): l is ItemF[] => Array.isArray(l) && l.every((b) => b && typeof b.name === 'string' && typeof b.price === 'string' && typeof b.qty === 'string')

// Parte salva entra como item pronto: custo do cálculo salvo, sem margem e sem contar as falhas duas vezes.
const unitOf = (c: Linha) => c.unit / 100

/** Seção "Itens comprados": a mesma nas duas telas (Calculadora e Produto). Mudou aqui, mudou nas duas.
 * Jeito "caixa de loja": em cima um formulário pequeno (item, preço, quantidade e +); embaixo, a lista do que entrou. */
export function SecaoItens({ itens, onChange, supplies, onAddSupply, savedParts, idPrefixo = 'itens' }: {
  idPrefixo?: string // ids dos campos da lista: `${idPrefixo}-item-N-name|price|qty` (iguais aos de faltasItens)
  itens: ItemF[]; onChange: (l: ItemF[]) => void; supplies: Supply[]; onAddSupply?: (d: SupplyDraft) => Promise<void>; savedParts: Linha[]
}) {
  const vazio: ItemF = { name: '', price: '', qty: '1' }
  const [novo, setNovo] = useState<ItemF>(vazio)
  const [erro, setErro] = useState<'name' | 'price' | 'qty' | null>(null)
  const [editando, setEditando] = useState<number | null>(null)
  const [quick, setQuick] = useState(false)
  const pend = useRef<string | null>(null)
  const ref = useRef(novo)
  ref.current = novo
  const set = (n: number, p: Partial<ItemF>) => onChange(itens.map((x, i) => (i === n ? { ...x, ...p } : x)))
  // Depois do cadastro rápido, o item novo já fica escolhido no formulário de cima.
  useEffect(() => {
    const q = pend.current
    if (!q) return
    const x = supplies.find((y) => y.name === q)
    if (x) { pend.current = null; setNovo({ ...ref.current, name: x.name, price: t(x.costCents / 100), ref: undefined }) }
  }, [supplies])
  const partes = savedParts.map((c) => ({ nome: `Parte: ${c.name}`, c }))
  const opcoes = [...supplies.map((q) => q.name), ...partes.map((x) => x.nome)]
  // Escolher da lista preenche o preço; nome digitado livre também vale (ex.: "Argola", sem cadastro).
  const escolher = (v: string) => {
    const sup = supplies.find((q) => foldText(q.name) === foldText(v))
    const par = partes.find((x) => foldText(x.nome) === foldText(v))
    if (sup) setNovo({ ...novo, name: sup.name, price: t(sup.costCents / 100), ref: undefined })
    else if (par) setNovo({ ...novo, name: par.nome, price: t(unitOf(par.c)), ref: par.c.id })
    else setNovo({ ...novo, name: v, ref: undefined })
  }
  const invalido = (b: ItemF) => (!b.name.trim() ? 'name' : bad(b.price) || num(b.price) < 0 ? 'price' : !Number.isInteger(num(b.qty)) || num(b.qty) < 1 ? 'qty' : null)
  const adicionar = () => {
    const e = invalido(novo)
    setErro(e)
    if (e) { document.getElementById(`${idPrefixo}-novo-${e}`)?.focus(); return }
    onChange([...itens, { ...novo, name: novo.name.trim() }]); setNovo(vazio)
    window.setTimeout(() => document.getElementById(`${idPrefixo}-novo-name`)?.focus(), 0)
  }
  const enter = (e: React.KeyboardEvent) => { if (e.key === 'Enter' && !(e.target as HTMLElement).getAttribute('aria-activedescendant')) { e.preventDefault(); adicionar() } }
  const total = itens.reduce((s, b) => s + (bad(b.price) || bad(b.qty) ? 0 : Math.round(num(b.price) * 100) * num(b.qty)), 0)
  const fld = (n: number, label: string, key: 'name' | 'price' | 'qty', unit: string | undefined, help: keyof typeof AJUDA, mode: 'decimal' | 'numeric' | 'text') => (
    <Fld id={`${idPrefixo}-item-${n}-${key}`} label={label} info={AJUDA[help]} unit={unit} value={itens[n][key]} onChange={(v) => set(n, { [key]: v })} mode={mode}
      missing={mode === 'text' ? itens[n][key].trim() === '' : bad(itens[n][key])} />
  )
  const msgErro = { name: 'Escolha ou digite o item.', price: 'Informe o preço de cada (zero ou mais).', qty: 'Quantidade: número inteiro, 1 ou mais.' }
  return (
    <section className="card2 itenscompra" style={{ marginBottom: 12 }}>
      <h2>Itens comprados <Info label="Itens comprados" text={AJUDA.itemComprado} /></h2>
      <div className="caixa" onKeyDown={enter}>
        <div className="field caixa-item">
          <Label htmlFor={`${idPrefixo}-novo-name`} info={AJUDA.doEstoque} plus={onAddSupply ? { label: 'Cadastrar novo item de estoque', onClick: () => setQuick(true) } : undefined}>Item</Label>
          <Combo id={`${idPrefixo}-novo-name`} missing={erro === 'name'} value={novo.name} onChange={escolher} options={opcoes}
            placeholder={opcoes.length ? 'Buscar no estoque ou digitar' : 'Ex.: Copo de alumínio'} />
        </div>
        <Fld id={`${idPrefixo}-novo-price`} missing={erro === 'price'} label="Preço de cada" info={AJUDA.precoCada} unit="R$" value={novo.price} onChange={(v) => setNovo({ ...novo, price: v })} />
        <Fld id={`${idPrefixo}-novo-qty`} missing={erro === 'qty'} label="Qtd" info={AJUDA.quantidade} mode="numeric" unit="un" value={novo.qty} onChange={(v) => setNovo({ ...novo, qty: v })} />
        <button type="button" className="primary caixa-add" aria-label="Adicionar item à lista" title="Adicionar item" onClick={adicionar}>{ICONES.mais}</button>
      </div>
      {erro && <p className="loss caixa-erro" role="alert">{msgErro[erro]}</p>}
      {itens.length === 0 ? (
        <div className="caixa-vazia">{ICONES.caixa}<span>Nenhum item adicionado</span><small>Ex.: copo de alumínio, argola, ímã ou uma parte já calculada.</small></div>
      ) : (
        <ul className="caixa-lista">
          {itens.map((b, n) => {
            const aberto = editando === n || invalido(b) !== null
            const parte = b.ref ? savedParts.find((c) => c.id === b.ref) : undefined
            return (
              <li key={n} className={aberto ? 'aberto' : undefined}>
                {aberto ? (
                  <div className="caixa-edita">
                    <div className="trio">
                      {fld(n, 'Item', 'name', undefined, 'nomeItem', 'text')}
                      {fld(n, 'Preço de cada', 'price', 'R$', 'precoCada', 'decimal')}
                      {fld(n, 'Quantidade', 'qty', 'un', 'quantidade', 'numeric')}
                    </div>
                    <p className="rowacts">
                      {invalido(b) === null && <button type="button" onClick={() => setEditando(null)}>Pronto</button>}
                      <Acao icone="excluir" perigo label={`Remover ${b.name.trim() || `item ${n + 1}`}`} onClick={() => { setEditando(null); onChange(itens.filter((_, i) => i !== n)) }} />
                    </p>
                  </div>
                ) : (
                  <>
                    <span className="caixa-nome">{b.name}{b.ref && <small>Parte salva: custo do cálculo, já com as falhas dela.{parte && <> <button type="button" className="linkish" onClick={() => set(n, { price: t(unitOf(parte)) })}>Atualizar preço</button></>}</small>}</span>
                    <span className="caixa-qtd">{b.qty} × {money(Math.round(num(b.price) * 100))}</span>
                    <strong className="caixa-tot">{money(Math.round(num(b.price) * 100) * num(b.qty))}</strong>
                    <span className="caixa-acts">
                      <Acao icone="editar" label={`Editar ${b.name}`} onClick={() => setEditando(n)} />
                      <Acao icone="excluir" perigo label={`Remover ${b.name}`} onClick={() => onChange(itens.filter((_, i) => i !== n))} />
                    </span>
                  </>
                )}
              </li>
            )
          })}
          <li className="caixa-soma"><span>Total dos itens</span><strong>{money(total)}</strong></li>
        </ul>
      )}
      {quick && onAddSupply && <QuickSupply onAdd={onAddSupply} onClose={() => setQuick(false)} onSaved={(name) => { pend.current = name }} />}
    </section>
  )
}
