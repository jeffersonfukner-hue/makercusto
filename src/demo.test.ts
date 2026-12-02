import { describe, expect, it } from 'vitest'
import { dadosDemo } from './demo'
import { parseSaved } from './domain/saved'
import { parseProducts } from './domain/product'
import { parseFilaments } from './domain/filament'
import { parsePrinters } from './domain/printers'
import { parseSupplies } from './domain/supply'
import { parseSuppliers } from './domain/supplier'
import { parseClientes } from './domain/clientes'
import { parsePedidos } from './domain/pedidos'
import { parseProntos } from './domain/prontos'
import { parseCanais } from './domain/canais'
import { parseRegistros } from './domain/consumo'
import { parseSocios, resumoSocios } from './domain/socios'
import { parseContas, parseLancamentos, resultadoMes } from './domain/financeiro'

// Todo dado da demonstração precisa passar na mesma leitura do app; senão some da tela sem aviso.
describe('demonstração', () => {
  const d = dadosDemo(new Date('2026-12-15T12:00:00Z'))
  const n = (k: string) => (JSON.parse(d[k]) as unknown[]).length
  it.each([
    ['makercusto:calculos', parseSaved], ['makercusto:produtos', parseProducts], ['makercusto:filamentos', parseFilaments],
    ['makercusto:impressoras', parsePrinters], ['makercusto:insumos', parseSupplies], ['makercusto:fornecedores', parseSuppliers],
    ['makercusto:clientes', parseClientes], ['makercusto:pedidos', parsePedidos], ['makercusto:prontos', parseProntos],
    ['makercusto:canais', parseCanais], ['makercusto:producoes', parseRegistros], ['makercusto:socios', parseSocios],
    ['makercusto:lancamentos', parseLancamentos], ['makercusto:contas-fixas', parseContas],
  ] as [string, (r: string | null) => unknown[]][])('%s é lido inteiro', (k, parse) => {
    expect(n(k)).toBeGreaterThan(0)
    expect(parse(d[k])).toHaveLength(n(k))
  })
  it('conta uma história coerente: entrou dinheiro no mês, o sócio tem algo a devolver e algo investido', () => {
    const lancs = parseLancamentos(d['makercusto:lancamentos'])
    const r = resultadoMes({ pedidos: parsePedidos(d['makercusto:pedidos']), filamentos: parseFilaments(d['makercusto:filamentos']), lancs, contas: parseContas(d['makercusto:contas-fixas']), mes: '2026-12', hoje: '2026-12-15' })
    expect(r.entrou).toBeGreaterThan(0)
    const investidor = resumoSocios(parseSocios(d['makercusto:socios']), lancs, '2026-12-15').find((x) => x.socio.nome === 'Sócio Investidor')!
    expect(investidor.aDevolver).toBeGreaterThan(0)
    expect(investidor.investido).toBeGreaterThan(0)
  })
})
