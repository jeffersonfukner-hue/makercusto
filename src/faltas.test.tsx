import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { ListaFaltas, idCampo } from './Pendencias'
import { SecaoItens } from './Itens'
import { Filamentos } from './Filamentos'
import { faltasCusto, faltasItens } from './domain/cost'
import { faltasFilament, type Filament } from './domain/filament'
import { faltasSupply } from './domain/supply'
import { faltasPrinter } from './domain/printers'

const ok = { grams: 10, pricePerKg: 100, hours: 1, watts: 100, tariff: 1, printerPrice: 1000, lifetimeHours: 1000, laborMinutes: 0, laborRate: 0, failurePct: 0, quantity: 1, marginPct: 30 }
const noop = () => {}

describe('o que falta: cada problema aponta o campo', () => {
  it('calculadora: chave do campo igual à do formulário', () => {
    expect(faltasCusto(ok)).toEqual([])
    const l = faltasCusto({ ...ok, pricePerKg: NaN, hours: 0, quantity: 1.5, soldPrice: 0 })
    expect(l.map((f) => f.campo)).toEqual(['pricePerKg', 'hours', 'quantity', 'soldPrice'])
  })
  it('itens comprados: campo com o índice da linha', () => {
    expect(faltasItens([{ name: '', price: NaN, qty: 0 }]).map((f) => f.campo)).toEqual(['item-0-name', 'item-0-price', 'item-0-qty'])
  })
  it('cadastros: preço, peso, custo e vida útil', () => {
    expect(faltasFilament({ name: 'X', supplier: '', brand: '', material: 'PLA', color: '', priceCents: NaN, weightG: NaN, boughtAt: '2026-11-01' }).map((f) => f.campo)).toEqual(['price', 'weight'])
    expect(faltasSupply({ name: '', category: '', supplier: '', qty: NaN, min: 0, costCents: NaN }).map((f) => f.campo)).toEqual(['name', 'qty', 'cost'])
    expect(faltasPrinter({ name: 'A1', watts: NaN, priceCents: 0, lifetimeHours: 0 }).map((f) => f.campo)).toEqual(['watts', 'life'])
  })
  it('lista: um botão por problema, sem repetir mensagem', () => {
    const html = renderToString(<ListaFaltas prefixo="calc" faltas={[{ campo: 'a', msg: 'Erro A' }, { campo: 'b', msg: 'Erro A' }, { campo: 'c', msg: 'Erro C' }]} />)
    expect(html).toContain('Faltam 2 itens'); expect(html.match(/Ir ao campo/g)?.length).toBe(2)
    expect(renderToString(<ListaFaltas prefixo="x" faltas={[]} />)).toBe('')
  })
  it('itens comprados: id do campo bate com a falta (mesmo prefixo)', () => {
    const html = renderToString(<SecaoItens idPrefixo="calc" itens={[{ name: '', price: '', qty: '1' }]} onChange={noop} supplies={[]} savedParts={[]} />)
    expect(html).toContain(`id="${idCampo('calc', 'item-0-name')}"`)
    expect(html).toContain(`id="${idCampo('calc', 'item-0-price')}"`)
  })
  it('filamentos: campos com id para a lista levar até eles', () => {
    const html = renderToString(<Filamentos list={[]} onAdd={async () => {}} onRemove={noop} msg="" />)
    for (const k of ['name', 'price', 'weight', 'nozzle', 'bed']) expect(html).toContain(`id="fil-${k}"`)
  })
  it('filamentos: coluna "Preço vale" marca o rolo em vigor por cor', () => {
    const r = (id: string, d: string, p: number): Filament => ({ id, name: `PLA Preto ${id}`, supplier: '', brand: '', material: 'PLA', color: 'Preto', priceCents: p, weightG: 1000, boughtAt: d })
    const html = renderToString(<Filamentos list={[r('b', '2026-11-20', 9500), r('a', '2026-10-01', 8000)]} onAdd={async () => {}} onRemove={noop} msg="" />)
    expect(html).toContain('Vale agora'); expect(html).toContain('Vale depois')
  })
})
