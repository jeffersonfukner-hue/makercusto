import { describe, expect, it } from 'vitest'
import { calculateCost, type CostInput } from './cost'
import { csvResumo, linhasPlanilha, nomeArquivo, resumoCalculo, textoWhatsApp } from './resumoCalculo'
import { planilha } from './xlsx'

const base: CostInput = { grams: 120, pricePerKg: 100, hours: 4, watts: 150, tariff: 1, printerPrice: 4000, lifetimeHours: 4000, laborMinutes: 30, laborRate: 30, failurePct: 5, quantity: 2, marginPct: 50 }
const n = (s: string) => s.replace(/ /g, ' ')

describe('resumo do cálculo', () => {
  it('WhatsApp organizado em seções, com o preço cobrado e o lucro em negrito', () => {
    const i = { ...base, soldPrice: 40 }
    const t = n(textoWhatsApp(resumoCalculo('Chaveiro Brasão', i, calculateCost(i)), '2026-12-05'))
    expect(t.split('\n').slice(0, 4)).toEqual(['*Chaveiro Brasão*', '_Cálculo de 05/12/2026_', '', '*Lote*'])
    expect(t).toContain('• Peças no lote: 2')
    expect(t).toContain('• *Preço cobrado: R$ 40,00*')
    expect(t).toMatch(/• \*Lucro por peça: R\$ [\d,.]+\*/)
    expect(t.endsWith('Calculado no MakerCusto')).toBe(true)
  })
  it('sem preço cobrado mostra só o sugerido; sem nome usa um título padrão', () => {
    const r = resumoCalculo('  ', base, calculateCost(base))
    expect(r.titulo).toBe('Cálculo de impressão 3D')
    expect(r.secoes[2].linhas.map((l) => l.rotulo)).toEqual(['Preço sugerido (margem 50%)'])
  })
  it('CSV com ponto e vírgula, vírgula decimal e BOM', () => {
    const c = csvResumo(resumoCalculo('Caneca; CRF', base, calculateCost(base)))
    expect(c.startsWith('﻿Seção;Item;Valor;Unidade\r\n;"Caneca; CRF";;\r\n')).toBe(true)
    expect(c).toContain('Lote;Tempo de impressão;4;h')
    expect(c).toMatch(/Custo;Custo por peça;\d+,\d+;R\$/)
  })
  it('planilha .xlsx é um zip válido com a aba e os valores', () => {
    const b = planilha('Cálculo', linhasPlanilha(resumoCalculo('Caneca', base, calculateCost(base)), '2026-12-05'), [12, 34, 14, 10])
    expect([...b.slice(0, 4)]).toEqual([0x50, 0x4b, 0x03, 0x04])
    const txt = new TextDecoder().decode(b)
    expect(txt).toContain('<sheet name="Cálculo"')
    expect(txt).toContain('Custo por peça')
  })
  it('nome de arquivo sem acento nem símbolo', () => expect(nomeArquivo('Caneca do Flamengo · CRF/2')).toBe('Caneca do Flamengo CRF 2'))
})
