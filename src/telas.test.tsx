import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { Filamentos } from './Filamentos'
import { Impressoras } from './Impressoras'
import { ImportBar } from './ImportBar'
import { Produto, fromInput, toInput } from './Produto'
import { addFilament } from './domain/filament'
import { CATALOG } from './domain/printers'
import { calculateProduct } from './domain/product'

const noop = () => {}
const asyncNoop = async () => {}

describe('telas novas', () => {
  it('filamentos: vazio e com dois rolos do mesmo fornecedor', () => {
    expect(renderToString(<Filamentos list={[]} onAdd={asyncNoop} onRemove={noop} msg="" />)).toContain('Nenhum rolo cadastrado')
    const base = { name: 'PLA preto 001', supplier: 'F', brand: '', material: 'PLA', color: 'preto', priceCents: 6800, weightG: 1000, boughtAt: '2026-10-01' }
    const l = addFilament(addFilament([], base, 'a'), { ...base, name: 'PLA preto 002', priceCents: 7500, boughtAt: '2026-11-20' }, 'b')
    const html = renderToString(<Filamentos list={l} onAdd={asyncNoop} onRemove={noop} msg="" />)
    expect(html).toContain('PLA Preto 001'); expect(html).toContain('PLA Preto 002')
    expect(html).toMatch(/R\$\s75,00/); expect(html).toMatch(/R\$\s68,00/)
    expect(html).toContain('/kg'); expect(html).toContain('Abrir rolo PLA Preto 002') // lista ao lado; detalhes na ficha
  })
  it('impressoras: catálogo com fonte e botão de clonar', () => {
    const html = renderToString(<Impressoras list={[]} onAdd={asyncNoop} onRemove={noop} msg="" />)
    for (const c of CATALOG) expect(html).toContain(c.model)
    expect(html).toContain('para as minhas"') // ação Clonar (ícone com rótulo)
    expect(html).toContain('https://wiki.bambulab.com')
  })
  it('faixa de importação só aparece com itens locais', () => {
    expect(renderToString(<ImportBar count={0} what="filamentos" onImport={noop} />)).toBe('')
    expect(renderToString(<ImportBar count={3} what="filamentos" onImport={noop} />).replace(/<!-- -->/g, '')).toContain('3 filamentos')
  })
  it('produto: começa pelo cadastro (nome + impressão única ou por partes) com a lista ao lado', () => {
    const html = renderToString(<Produto filaments={[]} printers={[]} linhas={[]} msg="" onSave={asyncNoop} onAbrir={noop} onApagar={noop} />)
    expect(html).toContain('Novo produto'); expect(html).toContain('Impressão única'); expect(html).toContain('Por partes')
    expect(html).toContain('Adicionar parte'); expect(html).toContain('Criar produto'); expect(html).toContain('Meus produtos')
  })
  it('produto: parte só nomeada fica a calcular e não entra no custo', () => {
    const base = { bought: [], watts: 150, tariff: 1, printerPrice: 3000, lifetimeHours: 3000, laborMinutes: 0, laborRate: 20, failurePct: 0, marginPct: 50 }
    const feita = { name: 'Base', hours: 1, piecesPerPrint: 1, perProduct: 1, lines: [{ color: 'Preto', pricePerKg: 100, modelG: 50, flushedG: 0, towerG: 0 }] }
    const r = calculateProduct({ ...base, parts: [feita, { name: 'Logo', hours: 0, piecesPerPrint: 1, perProduct: 2, lines: [{ color: '', pricePerKg: 0, modelG: 0, flushedG: 0, towerG: 0 }] }] })
    expect(r.pendentes).toEqual(['Logo']); expect(r.parts).toHaveLength(1)
    // Impressora própria da parte muda energia e desgaste.
    const outra = calculateProduct({ ...base, parts: [{ ...feita, printer: { name: 'Kobra X A2', watts: 300, price: 6000, lifetimeHours: 3000 } }] })
    expect(outra.parts[0].energy).toBeGreaterThan(r.parts[0].energy); expect(outra.parts[0].machine).toBeGreaterThan(r.parts[0].machine)
  })
  it('produto: formulário e entrada convertem ida e volta sem perder dados', () => {
    const input = {
      parts: [{ name: 'Brasão', hours: 36.5667 / 60, piecesPerPrint: 1, perProduct: 1, lines: [
        { color: 'preto', pricePerKg: 68, modelG: 2.77, flushedG: 0.09, towerG: 0.09 }, { color: 'vermelho', pricePerKg: 75, modelG: 0.88, flushedG: 1.04, towerG: 0.53 }] }],
      bought: [{ name: 'Copo de alumínio', price: 12.5, qty: 1 }],
      watts: 150, tariff: 1.03, printerPrice: 3500, lifetimeHours: 3000, laborMinutes: 10, laborRate: 20, failurePct: 10, marginPct: 50,
    }
    const back = toInput(fromInput(input))
    expect(back.parts[0].lines).toEqual(input.parts[0].lines)
    expect(back.bought).toEqual(input.bought)
    expect(back.parts[0].hours).toBeCloseTo(input.parts[0].hours, 2)
    expect(calculateProduct(back).total).toBeGreaterThan(1250)
  })
})

import { Estoque } from './Estoque'
import { Fornecedores } from './Fornecedores'
import { LandingHero, LandingSections } from './Landing'
import { ContadorFundadoresView } from './Planos'
import { addSupplier } from './domain/supplier'
import { addSupply } from './domain/supply'
import { supplierVazio } from './domain/supplier'

describe('telas: fornecedores, estoque e landing', () => {
  it('fornecedores: vazio e com itens', () => {
    expect(renderToString(<Fornecedores list={[]} onAdd={asyncNoop} onUpdate={asyncNoop} onRemove={noop} msg="" />)).toContain('Nenhum fornecedor cadastrado')
    const l = addSupplier([], { ...supplierVazio(), name: 'Masterprint', site: 'exemplo.com' }, 'a')
    const html = renderToString(<Fornecedores list={l} onAdd={asyncNoop} onUpdate={asyncNoop} onRemove={noop} msg="" />)
    expect(html).toContain('Masterprint'); expect(html).toContain('Abrir fornecedor Masterprint') // site e contato ficam na ficha
  })
  it('estoque: valor parado, aviso de baixo e botões de entrada e saída', () => {
    const l = addSupply(addSupply([], { name: 'Copo de alumínio', category: '', supplier: '', qty: 2, min: 5, costCents: 1250 }, 'a'), { name: 'LED', category: '', supplier: '', qty: 100, min: 10, costCents: 35 }, 'b')
    const html = renderToString(<Estoque list={l} suppliers={[]} onAdd={asyncNoop} onUpdate={asyncNoop} onRemove={noop} msg="" />).replace(/<!-- -->/g, '')
    expect(html).toContain('Estoque baixo'); expect(html).toContain('Copo de Alumínio (2)')
    expect(html).toMatch(/R\$\s60,00/) // 2 x 12,50 + 100 x 0,35
    expect(html).toContain('Abrir LED'); expect(html).toContain('100 un') // entrada e saída ficam na ficha do item
  })
  it('contador dos Fundadores: número, barra acessível e lista de espera', () => {
    const h = renderToString(<ContadorFundadoresView c={{ vagas: 100, interessados: 104 }} />)
    expect(h).toContain('100/100 vagas reservadas'); expect(h).toContain('4 pessoas na lista de espera'); expect(h).toContain('aria-valuenow="100"')
    expect(renderToString(<ContadorFundadoresView c={null} />)).toBe('')
  })
  it('landing: promessa, planos honestos e sem formulário quando não há nuvem', () => {
    expect(renderToString(<LandingHero />)).toContain('Quanto custa de verdade')
    const html = renderToString(<LandingSections />)
    for (const t of ['Grátis', 'Comunidade', 'Pro', 'R$ 0', 'Fundadores do Pro', 'Como funciona', 'Dúvidas comuns', 'Importa o G-code', 'em breve']) expect(html).toContain(t)
    expect(html).toMatch(/R\$\s14,90/); expect(html).toMatch(/R\$\s29,90/); expect(html).toMatch(/R\$\s19,90/)
    expect(html).not.toContain('Entrar com Google') // sem login configurado, sem botão de entrar
    expect(renderToString(<LandingHero onEntrar={() => {}} />)).toContain('Entrar com Google, grátis')
    expect(html).not.toContain('Reservar minha vaga')
  })
})

describe('ajuda e campos compactos', () => {
  it('Fld liga a etiqueta ao campo e mostra o i de ajuda com nome acessível', async () => {
    const { Fld } = await import('./Campos')
    const html = renderToString(<Fld label="Preço do filamento" info="Quanto você paga no quilo." unit="R$/kg" value="100" onChange={() => {}} />)
    expect(html).toContain('Preço do filamento')
    expect(html).toContain('aria-label="Ajuda: Preço do filamento"')
    expect(html).toContain('R$/kg')
    expect(html).toMatch(/<label for="([^"]+)"/)
  })
  it('todo texto de ajuda tem conteúdo curto e sem travessão', async () => {
    const { AJUDA } = await import('./ajuda')
    for (const [k, v] of Object.entries(AJUDA)) {
      expect(v.length, k).toBeGreaterThan(10)
      expect(v.length, k).toBeLessThan(200)
      expect(v, k).not.toContain('—')
    }
  })
})

describe('sem conta', () => {
  it('Produto mostra produtos salvos de exemplo, avisando que é só demonstração', async () => {
    const { TelaBloqueada } = await import('./SemConta')
    const html = renderToString(<TelaBloqueada rota="produto" />)
    expect(html).toContain('Caneca Flamengo'); expect(html).toContain('Só para demonstração')
  })
})

import { Financeiro } from './Financeiro'
describe('telas: financeiro', () => {
  const f = { onAddLanc: asyncNoop, onUpdateLanc: asyncNoop, onRemoveLanc: noop, onAddConta: asyncNoop, onUpdateConta: asyncNoop, onRemoveConta: noop, msg: '' }
  it('vazio: zero no mês e convite para lançar', () => {
    const html = renderToString(<Financeiro pedidos={[]} filamentos={[]} lancs={[]} contas={[]} {...f} hoje="2026-12-15" />)
    expect(html).toContain('dezembro de 2026'); expect(html).toContain('Nada lançado neste mês'); expect(html).toContain('Nenhuma conta fixa')
  })
  it('com conta atrasada e despesa: extrato e situação', () => {
    const html = renderToString(<Financeiro pedidos={[]} filamentos={[]} {...f} hoje="2026-12-15"
      lancs={[{ id: 'l', data: '2026-12-03', descricao: 'Caixas', categoria: 'Embalagem', valorCents: 4590, tipo: 'despesa', contaId: '', referente: '', socioId: '', devolver: false, vence: '', aPagar: false, compraId: '', contaFinId: '', pagoComId: '' }]}
      contas={[{ id: 'c', nome: 'Luz', categoria: 'Energia', valorCents: 18000, dia: 10, ativa: true, desde: '2026-12', diaUtil: false }]} />)
    expect(html).toContain('Embalagem'); expect(html).toContain('Atrasada'); expect(html).toContain('Paguei Luz')
  })
})
