import { supplierVazio } from './domain/supplier'
import { describe, expect, it, vi } from 'vitest'
import { createCloud } from './cloud'
import { emptyPart } from './domain/product'

const fil = { name: ' PLA preto 001 ', supplier: ' Forn ', brand: ' Masterprint ', material: 'PLA', color: ' preto ', priceCents: 6800, weightG: 1000, boughtAt: '2026-11-20' }

function fake(result: { data?: unknown; error?: { message: string } | null } = {}) {
  const insert = vi.fn(async () => ({ error: result.error ?? null }))
  const eq = vi.fn(async () => ({ error: result.error ?? null }))
  const order = vi.fn(async () => ({ data: result.data ?? [], error: result.error ?? null }))
  const select = vi.fn(() => ({ order }))
  const from = vi.fn(() => ({ select, insert, delete: () => ({ eq }) }))
  return { db: { from }, insert, eq, order, select, from }
}

describe('nuvem: filamentos', () => {
  it('salva com os nomes das colunas e sem user_id', async () => {
    const f = fake(); await createCloud(f.db).filaments.save(fil)
    expect(f.from).toHaveBeenCalledWith('filamentos')
    expect(f.insert).toHaveBeenCalledWith({ nome: 'PLA Preto 001', fornecedor: 'Forn', marca: 'Masterprint', material: 'PLA', cor: 'Preto', preco_centavos: 6800, peso_g: 1000, comprado_em: '2026-11-20', temp_bico: null, temp_mesa: null })
  })
  it('valida antes de chamar a rede', async () => {
    const f = fake()
    await expect(createCloud(f.db).filaments.save({ ...fil, priceCents: 0 })).rejects.toThrow('preço')
    expect(f.insert).not.toHaveBeenCalled()
  })
  it('lista convertendo as colunas e ignorando linhas inválidas', async () => {
    const f = fake({ data: [
      { id: 'a', nome: 'PLA preto 002', fornecedor: '', marca: '', material: 'PLA', cor: 'preto', preco_centavos: 7500, peso_g: 1000, comprado_em: '2026-11-20' },
      { id: 'b', nome: '', fornecedor: '', marca: '', material: 'PLA', cor: '', preco_centavos: 1, peso_g: 1, comprado_em: '2026-11-20' },
    ] })
    const l = await createCloud(f.db).filaments.list()
    expect(l.map((x) => [x.id, x.priceCents])).toEqual([['a', 7500]])
  })
  it('traduz limite e outros erros', async () => {
    await expect(createCloud(fake({ error: { message: 'Limite de 100 registros por pessoa.' } }).db).filaments.save(fil)).rejects.toThrow('Limite de 100')
    await expect(createCloud(fake({ error: { message: 'x' } }).db).filaments.remove('a')).rejects.toThrow('excluir')
  })
})

describe('nuvem: impressoras', () => {
  it('salva e lista', async () => {
    const f = fake({ data: [{ id: 'p', nome: 'Kobra X', dados: { watts: 150, priceCents: 300000, lifetimeHours: 3000 } }, { id: 'q', nome: 'ruim', dados: {} }] })
    const c = createCloud(f.db).printers
    await c.save({ name: ' Kobra X ', watts: 150, priceCents: 300000, lifetimeHours: 3000 })
    expect(f.insert).toHaveBeenCalledWith({ nome: 'Kobra X', dados: { watts: 150, priceCents: 300000, lifetimeHours: 3000 } })
    expect((await c.list()).map((p) => p.id)).toEqual(['p'])
  })
})

describe('nuvem: produtos', () => {
  const input = {
    parts: [{ ...emptyPart(), name: 'Brasão', hours: 0.6, lines: [{ color: 'vermelho', pricePerKg: 68, modelG: 1, flushedG: 1, towerG: 0 }] }], bought: [],
    watts: 150, tariff: 1.03, printerPrice: 3500, lifetimeHours: 3000, laborMinutes: 10, laborRate: 20, failurePct: 10, marginPct: 50,
  }
  it('salva nome e entrada, valida antes', async () => {
    const f = fake(); const c = createCloud(f.db).products
    // A cor é padronizada (Título) ao salvar.
    const salvo = { ...input, parts: input.parts.map((p) => ({ ...p, lines: p.lines.map((l) => ({ ...l, color: 'Vermelho' })) })) }
    await c.save({ name: ' Caneca ', input })
    expect(f.insert).toHaveBeenCalledWith({ nome: 'Caneca', entrada: { ...salvo, tipo: 'produto' } })
    await c.save({ name: 'Base', input, kind: 'parte' })
    expect(f.insert).toHaveBeenLastCalledWith({ nome: 'Base', entrada: { ...salvo, tipo: 'parte' } })
    await expect(c.save({ name: '', input })).rejects.toThrow('nome')
    await expect(c.save({ name: 'x', input: { ...input, parts: [] } })).rejects.toThrow()
  })
  it('lista ignorando entradas inválidas', async () => {
    const f = fake({ data: [{ id: 'a', nome: 'Caneca', entrada: input, criado_em: '2026-11-27T10:00:00Z' }, { id: 'b', nome: 'Ruim', entrada: { parts: [] }, criado_em: '2026-11-27T10:00:00Z' }] })
    expect((await createCloud(f.db).products.list()).map((p) => p.id)).toEqual(['a'])
  })
})

describe('nuvem: fornecedores, estoque e lista de espera', () => {
  it('fornecedores: salva com colunas em português e lista', async () => {
    const f = fake({ data: [{ id: 'a', nome: 'Masterprint', contato: '', site: '', obs: '' }, { id: 'b', nome: '', contato: '', site: '', obs: '' }] })
    const c = createCloud(f.db).suppliers
    await c.save({ ...supplierVazio(), name: ' Masterprint ' })
    expect(f.from).toHaveBeenCalledWith('fornecedores')
    expect(f.insert).toHaveBeenCalledWith({ nome: 'Masterprint', contato: '', site: '', obs: '', dados: supplierVazio().dados })
    expect((await c.list()).map((x) => x.id)).toEqual(['a'])
    await expect(c.save(supplierVazio())).rejects.toThrow('nome')
  })
  it('estoque: salva, lista e atualiza a quantidade', async () => {
    const update = vi.fn(() => ({ eq: vi.fn(async () => ({ error: null })) }))
    const f = fake({ data: [{ id: 'a', nome: 'Copo', categoria: '', fornecedor: '', qtd: 10, minimo: 2, custo_centavos: 1250 }] })
    const db = { from: vi.fn(() => ({ select: f.select, insert: f.insert, update, delete: () => ({ eq: f.eq }) })) }
    const c = createCloud(db).supplies
    await c.save({ name: 'Copo', category: '', supplier: '', qty: 10, min: 2, costCents: 1250 })
    expect(f.insert).toHaveBeenCalledWith({ nome: 'Copo', categoria: '', fornecedor: '', qtd: 10, minimo: 2, custo_centavos: 1250 })
    const [item] = await c.list()
    expect(item).toEqual({ id: 'a', name: 'Copo', category: '', supplier: '', qty: 10, min: 2, costCents: 1250 })
    await c.update('a', { ...item, qty: 9 })
    expect(update).toHaveBeenCalledWith({ nome: 'Copo', categoria: '', fornecedor: '', qtd: 9, minimo: 2, custo_centavos: 1250 })
    await expect(c.save({ name: 'x', category: '', supplier: '', qty: -1, min: 0, costCents: 1 })).rejects.toThrow()
  })
  it('lista de espera: valida o e-mail, normaliza e trata repetido como sucesso', async () => {
    const f = fake(); const w = createCloud(f.db).waitlist
    await expect(w.join('sem-arroba')).rejects.toThrow('e-mail')
    expect(f.insert).not.toHaveBeenCalled()
    await w.join('  Pessoa@Exemplo.com ')
    expect(f.insert).toHaveBeenCalledWith({ email: 'pessoa@exemplo.com' })
    const dup = { ...fake().db, from: () => ({ insert: async () => ({ error: { code: '23505', message: 'duplicate' } }) }) }
    await expect(createCloud(dup).waitlist.join('a@b.co')).resolves.toBeNull()
    const bad = { from: () => ({ insert: async () => ({ error: { code: '500', message: 'x' } }) }) }
    await expect(createCloud(bad).waitlist.join('a@b.co')).rejects.toThrow('Não foi possível')
    // Com a função do contador no banco: devolve a posição na fila; sem ela (migração não aplicada), cai no insert de antes.
    const rpc = vi.fn(async () => ({ data: 38, error: null }))
    await expect(createCloud({ from: () => ({}), rpc }).waitlist.join('Novo@Exemplo.com')).resolves.toBe(38)
    expect(rpc).toHaveBeenCalledWith('entrar_interesse_fundador', { p_email: 'novo@exemplo.com' })
    const semFuncao = { ...fake().db, rpc: async () => ({ data: null, error: { code: 'PGRST202', message: 'Could not find the function' } }) }
    await expect(createCloud(semFuncao).waitlist.join('a@b.co')).resolves.toBeNull()
  })
})

import { createCloud as criar } from './cloud'
import { SEM_TABELA } from './useRegistros'
describe('histórico de produções na nuvem', () => {
  it('sem a tabela no banco, avisa com SEM_TABELA (o app segue no aparelho)', async () => {
    const db = { from: () => ({ select: () => ({ order: () => ({ limit: async () => ({ data: null, error: { code: 'PGRST205', message: "Could not find the table 'public.producoes'" } }) }) }) }) }
    await expect(criar(db).producoes.list()).rejects.toThrow(SEM_TABELA)
  })
  it('lista os registros válidos', async () => {
    const rows = [{ id: 'u1', quando: '2026-11-29T10:00:00Z', nome: 'Chaveiro', qtd: 10, descontos: [{ id: 'r', nome: 'PLA', g: 30, restante: 970, acabou: false, antes: 'novo' }] }]
    const db = { from: () => ({ select: () => ({ order: () => ({ limit: async () => ({ data: rows, error: null }) }) }) }) }
    expect((await criar(db).producoes.list()).map((r) => r.nome)).toEqual(['Chaveiro'])
  })
})

describe('pedidos na nuvem', () => {
  const rascunho = { numero: 3, clienteId: 'local-123', clienteNome: 'ana', data: '2026-11-29', entrega: '', status: 'confirmado' as const,
    itens: [{ nome: 'chaveiro', qtd: 2, precoCents: 1500, custoCents: 400 }], descontoCents: 0, freteCents: 0, freteGratis: false, moeda: '' as const, valorMoedaCents: 0, cotacao: 0, valorFinalCents: 0, contaFinId: '', recebidoCents: 0, obs: '', baixas: [], canalId: '', canalNome: 'Shopee', origem: '', taxaCents: 1050, impostoCents: 0 }
  it('grava padronizado; cliente do aparelho vai sem vínculo e entrega vazia vira nula', async () => {
    const insert = vi.fn(async () => ({ error: null }))
    await criar({ from: () => ({ insert }) }).pedidos.save(rascunho)
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ numero: 3, cliente_id: null, cliente_nome: 'Ana', entrega: null, itens: [{ nome: 'Chaveiro', qtd: 2, precoCents: 1500, custoCents: 400 }] }))
  })
  it('lê as linhas da nuvem no formato do app', async () => {
    const rows = [{ id: 'p1', numero: 3, cliente_id: null, cliente_nome: 'Ana', data: '2026-11-29', entrega: null, status: 'confirmado', itens: rascunho.itens,
      desconto_centavos: 0, frete_centavos: 0, recebido_centavos: 0, obs: '', baixas: [] }]
    const l = await criar({ from: () => ({ select: async () => ({ data: rows, error: null }) }) }).pedidos.list() // linhas antigas, sem canal
    expect(l[0]).toMatchObject({ id: 'p1', clienteId: '', entrega: '', status: 'confirmado' })
  })
})
