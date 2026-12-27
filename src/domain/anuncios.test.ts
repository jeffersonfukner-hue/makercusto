import { describe, expect, it } from 'vitest'
import { canaisProntos, conferirAnuncio, doProduto, fundoBranco, FOTOS_PADRAO, imagensDoCanal, listaDeFotos, moverPara, tamanhoFoto, gravarLocal, lerResposta, linkClaude, parseAnuncios, produtosComAnuncio, promptAnuncio, validarTexto, type Anuncio } from './anuncios'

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

describe('fotos e conferência', () => {
  const img = (id: string, branco = true, l = 1200, a = 1200) => ({ id, l, a, branco })
  it('ordem de cada canal; foto nova entra no fim', () => {
    const f = { ...ficha, imagens: [img('a'), img('b'), img('c')] }
    const t = { titulo: '', descricao: '', fotos: '' }
    expect(imagensDoCanal(f, t).map((i) => i.id)).toEqual(['a', 'b', 'c'])
    expect(imagensDoCanal(f, { ...t, ordem: ['b', 'apagada', 'a'] }).map((i) => i.id)).toEqual(['b', 'a', 'c'])
    expect(imagensDoCanal(ficha, t)).toEqual([])
    expect(moverPara(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b'])
    expect(moverPara(['a', 'b'], 1, 9)).toEqual(['a', 'b'])
  })
  it('reduz sem aumentar', () => {
    expect(tamanhoFoto(4032, 3024)).toEqual({ l: 1600, a: 1200 })
    expect(tamanhoFoto(800, 600)).toEqual({ l: 800, a: 600 })
    expect(tamanhoFoto(6000, 1500)).toEqual({ l: 1920, a: 480 })
  })
  it('fundo branco pela borda da foto', () => {
    const px = (borda: number) => { const r: number[] = []; for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) { const v = x === 0 || y === 0 || x === 9 || y === 9 ? borda : 20; r.push(v, v, v, 255) } return r }
    expect(fundoBranco(px(255), 10, 10)).toBe(true)
    expect(fundoBranco(px(200), 10, 10)).toBe(false)
  })
  it('antes de publicar: diz o que falta', () => {
    const falta = (f: object, t: object) => conferirAnuncio('Shopee', { ...ficha, ...f }, { titulo: '', descricao: '', fotos: '', ...t }).filter((x) => !x.ok).map((x) => x.texto)
    expect(falta({}, {})).toEqual(['Colocar as fotos da peça impressa', 'Escrever o título', 'Escrever a descrição'])
    expect(falta({ imagens: [img('a')] }, { titulo: 'Gancho', descricao: 'x' })).toEqual([])
    expect(falta({ imagens: [img('a', false, 800, 600)], medidas: '' }, { titulo: 'a'.repeat(101), descricao: 'x' })).toHaveLength(4)
    expect(falta({ imagens: Array.from({ length: 10 }, (_, i) => img(`${i}`)) }, { titulo: 'Gancho', descricao: 'x' })[0]).toContain('aceita 9')
  })
  it('lista de fotos: a da IA sem os números, ou a padrão', () => {
    expect(listaDeFotos('1. Frente\n2) Lado\n\n- 3 cores juntas\n1. Frente')).toEqual({ itens: ['Frente', 'Lado', '3 cores juntas'], daIA: true })
    expect(listaDeFotos(' \n')).toEqual({ itens: FOTOS_PADRAO, daIA: false })
  })
})
