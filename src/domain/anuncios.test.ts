import { describe, expect, it } from 'vitest'
import { canaisProntos, doProduto, gravarLocal, lerResposta, linkClaude, parseAnuncios, produtosComAnuncio, promptAnuncio, validarTexto, type Anuncio } from './anuncios'

const ficha = { medidas: '120 x 40 x 30 mm', material: 'PLA preto', cuidados: 'Não deixar no sol', linkStl: '' }

describe('prompt do anúncio', () => {
  it('leva os números do app, o limite do canal e o formato da resposta', () => {
    const p = promptAnuncio({ produto: 'Suporte de cabo', canal: 'Mercado Livre', ficha, gramas: 32.4, custoCents: 412, precoCents: 2990, sobraCents: 1105 })
    for (const t of ['"Suporte de cabo"', 'Mercado Livre', 'no máximo 60 caracteres', '120 x 40 x 30 mm', 'PLA preto', 'Peso da peça: 32 g', 'Custo de produção: R$ 4,12', 'R$ 29,90', 'sobram R$ 11,05', 'TÍTULO:', 'DESCRIÇÃO:', 'FOTOS:']) expect(p).toContain(t)
    expect(p).not.toMatch(/\n\n\n/)
  })
  it('o que falta vai entre colchetes para a pessoa trocar', () => {
    const p = promptAnuncio({ produto: 'Gancho', canal: 'Shopee', ficha: { medidas: '', material: '', cuidados: '', linkStl: '' }, gramas: 0, custoCents: null, precoCents: null, sobraCents: null })
    for (const t of ['[medidas em mm]', '[material e cores]', '[cuidados de uso]', '[preço]', 'no máximo 100 caracteres']) expect(p).toContain(t)
    expect(p).not.toContain('Peso da peça')
  })
  it('link do Claude com o texto codificado', () => {
    expect(linkClaude('a b&c')).toBe('https://claude.ai/new?q=a%20b%26c')
  })
})

describe('ler a resposta colada', () => {
  it('separa título, descrição e fotos, com negrito e sem acento', () => {
    const r = lerResposta('**TITULO:** Suporte Cabo Mesa 3D Organizador\n**Descricao:**\nLinha 1\n\nLinha 2\nFotos:\n1. Frente\n2. Lado')!
    expect(r.titulo).toBe('Suporte Cabo Mesa 3D Organizador')
    expect(r.descricao).toBe('Linha 1\n\nLinha 2')
    expect(r.fotos).toBe('1. Frente\n2. Lado')
  })
  it('texto sem as marcas não é lido', () => {
    expect(lerResposta('Aqui vai um texto qualquer')).toBeNull()
  })
})

describe('registros', () => {
  const l: Anuncio[] = [
    { id: '1', produto: 'Gancho', canal: 'ficha', dados: ficha, atualizadoEm: '' },
    { id: '2', produto: 'gancho ', canal: 'Shopee', dados: { titulo: 'Gancho 3D', descricao: '', fotos: '' }, atualizadoEm: '' },
    { id: '3', produto: 'Vaso', canal: 'Mercado Livre', dados: { titulo: '', descricao: 'x', fotos: '' }, atualizadoEm: '' },
  ]
  it('junta ficha e textos do produto, ignorando maiúscula e espaço', () => {
    const d = doProduto(l, 'GANCHO')
    expect(d.ficha.medidas).toBe('120 x 40 x 30 mm')
    expect(d.textos.Shopee.titulo).toBe('Gancho 3D')
    expect(d.textos['Mercado Livre'].titulo).toBe('')
    expect(canaisProntos(l, 'Gancho')).toEqual(['Shopee'])
    expect(canaisProntos(l, 'Vaso')).toEqual([])
    expect(produtosComAnuncio(l)).toHaveLength(2)
  })
  it('gravar local substitui o mesmo produto e canal', () => {
    const n = gravarLocal(l, { produto: 'Gancho', canal: 'Shopee', dados: { titulo: 'Novo', descricao: '', fotos: '' } }, '9')
    expect(n.filter((a) => a.canal === 'Shopee')).toHaveLength(1)
    expect(n[0].id).toBe('9')
    expect(parseAnuncios(JSON.stringify(n))).toHaveLength(3)
    expect(parseAnuncios('[{"id":"x","produto":"a","canal":"Amazon","dados":{}}]')).toEqual([])
  })
  it('valida o título pelo limite de cada canal', () => {
    const t = (n: number) => ({ titulo: 'a'.repeat(n), descricao: '', fotos: '' })
    expect(validarTexto('Mercado Livre', t(60))).toEqual([])
    expect(validarTexto('Mercado Livre', t(61))[0]).toContain('60')
    expect(validarTexto('Shopee', t(100))).toEqual([])
    expect(validarTexto('Shopee', t(0))[0]).toBe('Escreva o título.')
  })
})
