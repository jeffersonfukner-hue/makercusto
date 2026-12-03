import { describe, expect, it } from 'vitest'
import { calcParaProduto, calculateCost, produtoParaCalc, resumoLinhas, type CostInput } from './cost'
import { linhasDoForm, matDoInput, type MatForm } from '../MaterialCalc'
import { inputForMode } from '../modes'

const base: CostInput = { grams: 100, pricePerKg: 100, hours: 10, watts: 200, tariff: 1, printerPrice: 3000, lifetimeHours: 3000, laborMinutes: 30, laborRate: 20, failurePct: 20, quantity: 4, marginPct: 50 }
const linhas = [
  { color: 'Preto', pricePerKg: 100, modelG: 80, flushedG: 10, towerG: 10 },
  { color: 'Vermelho', pricePerKg: 200, modelG: 20, flushedG: 15, towerG: 5 },
]

describe('material por cor na Calculadora (Avançado)', () => {
  it('soma peça, purga e torre e tira o preço médio pelo peso', () => {
    expect(resumoLinhas(linhas)).toEqual({ grams: 140, pricePerKg: 128.57, model: 100, waste: 40 })
  })
  it('o custo separa material da peça e desperdício, sem perder centavo', () => {
    const r = calculateCost({ ...base, ...resumoLinhas(linhas), lines: linhas })
    expect(r.parts.material).toBe(1200) // 80 g × R$100/kg + 20 g × R$200/kg
    expect(r.parts.waste).toBe(600) // 20 g × R$100/kg + 20 g × R$200/kg
    expect(r.grams).toEqual({ model: 100, waste: 40 })
    expect(r.wastePct).toBeCloseTo(40 / 140)
  })
  it('no Básico as cores não entram: vale peso total × preço', () => {
    const i = inputForMode({ ...base, lines: linhas }, 'basico')
    expect(i.lines).toBeUndefined()
    expect(calculateCost(i).parts.material).toBe(1000)
  })
  it('salvo com cores volta para a Calculadora com as cores', () => {
    const volta = produtoParaCalc(calcParaProduto({ ...base, lines: linhas }))
    expect(volta?.lines).toEqual(linhas)
    expect(volta?.grams).toBe(140)
    expect(produtoParaCalc(calcParaProduto(base))?.lines).toBeUndefined()
  })
})

describe('formulário do material', () => {
  const f: MatForm = { grams: '50', pricePerKg: '100', matModo: 'total', matNome: '', modelG: '', flushedG: '', towerG: '', cores: [] }
  it('sem detalhe, fica o peso total do Básico', () => expect(linhasDoForm(f)).toBeNull())
  it('total com purga: peça vazia usa o peso total', () => {
    expect(linhasDoForm({ ...f, flushedG: '3,5' })).toEqual([{ color: '', pricePerKg: 100, modelG: 50, flushedG: 3.5, towerG: 0 }])
  })
  it('por cor e de volta', () => {
    const cores = [{ color: 'Azul', fil: '', price: '120', model: '30', flushed: '2', tower: '' }, { color: 'Branco', fil: '', price: '90', model: '10', flushed: '', tower: '4' }]
    const l = linhasDoForm({ ...f, matModo: 'cor', cores })!
    expect(l.map((x) => x.towerG)).toEqual([0, 4])
    expect(matDoInput(l)).toMatchObject({ matModo: 'cor', cores: [{ color: 'Azul', price: '120', model: '30', flushed: '2', tower: '' }, { color: 'Branco', tower: '4' }] })
  })
})
