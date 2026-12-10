import { describe, expect, it } from 'vitest'
import { CANAIS_SUGERIDOS, IMPOSTO_PADRAO, recebeItem } from './canais'
import type { CostInput } from './cost'
import { analisarAchado, canalDoAchado, custoEstimado, tituloDoStl, addAchado, aplicarLeitura, centavosDoTexto, tituloDoLink, chaveAnuncio, codigoML, filtrarAchados, normalizarLink, parseAchados, siteDoLink, tituloAchado, validarAchado, type AchadoDraft } from './achados'

const d = (x: Partial<AchadoDraft>): AchadoDraft => ({ nome: '', linkAnuncio: '', linkStl: '', obs: '', situacao: 'nova', precoCentavos: null, vendidos: '', foto: '', gramas: null, horas: null, produtoId: '', ...x })
const ML = 'https://produto.mercadolivre.com.br/MLB-4123456789-suporte-alexa-astronauta-_JM#position=3&tracking_id=abc'

describe('achados', () => {
  it('pede pelo menos um link, qualquer um dos dois', () => {
    expect(validarAchado(d({}))[0]).toMatch(/pelo menos um link/)
    expect(validarAchado(d({ linkAnuncio: ML }))).toEqual([])
    expect(validarAchado(d({ linkStl: 'makerworld.com/pt/models/12345' }))).toEqual([])
    expect(validarAchado(d({ linkAnuncio: 'isso não é link' }))[0]).toMatch(/anúncio inválido/)
  })
  it('arruma o link colado e reconhece o site', () => {
    expect(normalizarLink('  makerworld.com/pt/models/1 ')).toBe('https://makerworld.com/pt/models/1')
    expect(siteDoLink(ML)).toBe('Mercado Livre')
    expect(siteDoLink('https://mercadolivre.com/sec/1VzKGbK')).toBe('Mercado Livre')
    expect(siteDoLink('https://www.printables.com/model/1')).toBe('Printables')
    expect(siteDoLink('https://loja.exemplo.com.br/x')).toBe('loja.exemplo.com.br')
  })
  it('acha o código do ML e não repete o mesmo anúncio com rastreio diferente', () => {
    expect(codigoML(ML)).toBe('MLB4123456789')
    expect(codigoML('https://www.mercadolivre.com.br/suporte/p/MLB28374651')).toBe('MLB28374651')
    expect(chaveAnuncio(ML)).toBe(chaveAnuncio(ML.replace('position=3', 'position=9')))
    const l = addAchado([], d({ linkAnuncio: ML }), 'a', '2026-12-06T10:00:00Z')
    expect(() => addAchado(l, d({ linkAnuncio: ML.replace('_JM#position=3', '_JM') }), 'b')).toThrow(/já está na lista/)
    expect(addAchado(l, d({ linkStl: 'https://makerworld.com/x' }), 'c', '2026-12-06T11:00:00Z').map((x) => x.id)).toEqual(['c', 'a'])
  })
  it('título, busca e leitura do aparelho', () => {
    expect(tituloAchado(d({ linkAnuncio: ML }))).toBe('Suporte alexa astronauta')
    expect(tituloAchado(d({ linkAnuncio: 'https://meli.la/1cSCRPv' }))).toBe('Mercado Livre')
    expect(tituloAchado(d({ linkStl: 'https://makerworld.com/x' }))).toBe('STL no MakerWorld')
    expect(tituloAchado(d({ linkStl: 'https://makerworld.com/pt/models/2417665-beauty-cosmetic-modular-organizer?from=search' }))).toBe('Beauty cosmetic modular organizer')
    expect(tituloDoStl('https://www.printables.com/model/1068466-cable-organizer')).toBe('Cable organizer')
    expect(tituloDoStl('https://cults3d.com/pt/modelo-3d/casa/vaso-espiral')).toBe('Vaso espiral')
    expect(tituloDoStl('https://www.thingiverse.com/thing:3495390')).toBe('')
    const l = addAchado(addAchado([], d({ nome: 'Suporte Alexa', linkAnuncio: ML }), 'a', '2026-12-06T10:00:00Z'),
      d({ nome: 'Vaso', linkStl: 'https://printables.com/x', situacao: 'boa' }), 'b', '2026-12-06T11:00:00Z')
    expect(filtrarAchados(l, 'alexa', 'todas').map((x) => x.id)).toEqual(['a'])
    expect(filtrarAchados(l, 'printables', 'todas').map((x) => x.id)).toEqual(['b'])
    expect(filtrarAchados(l, '', 'boa').map((x) => x.id)).toEqual(['b'])
    expect(parseAchados(JSON.stringify([...l, { id: 'x' }])).length).toBe(2)
    expect(parseAchados('lixo')).toEqual([])
  })
  it('lê o título do link completo e junta a leitura do anúncio', () => {
    expect(tituloDoLink('https://www.mercadolivre.com.br/organizador-de-maquiagem-porta-pinceis/up/MLBU5485127815?x=1')).toBe('Organizador de maquiagem porta pinceis')
    expect(tituloDoLink('https://www.mercadolivre.com.br/suporte-headset/p/MLB28374651')).toBe('Suporte headset')
    expect(tituloDoLink('https://meli.la/1cSCRPv')).toBe('')
    expect(centavosDoTexto('45,90')).toBe(4590)
    expect(centavosDoTexto('1.234,56')).toBe(123456)
    expect(centavosDoTexto('abc')).toBeNull()
    const lido = { titulo: 'Organizador De Maquiagem Preto', preco: '45,90', vendidos: '+25', foto: 'https://http2.mlstatic.com/x.webp' }
    expect(aplicarLeitura(d({ linkAnuncio: 'https://meli.la/1' }), lido)).toMatchObject({ nome: 'Organizador De Maquiagem Preto', precoCentavos: 4590, vendidos: '+25' })
    expect(aplicarLeitura(d({ nome: 'Meu nome' }), lido).nome).toBe('Meu nome')
    expect(aplicarLeitura(d({}), { ...lido, foto: 'javascript:x' }).foto).toBe('')
    expect(parseAchados(JSON.stringify([{ id: 'v', nome: '', linkAnuncio: ML, linkStl: '', obs: '', situacao: 'nova', criadoEm: '2026-12-06T10:00:00Z' }]))[0].precoCentavos).toBeNull()
  })
  it('vale produzir: custo por gramas e horas ou por produto parecido, no canal do anúncio', () => {
    const canais = CANAIS_SUGERIDOS.map((c, i) => ({ id: `c${i}`, ...c }))
    const base: CostInput = { grams: 50, pricePerKg: 100, hours: 3, watts: 150, tariff: 1.03, printerPrice: 3500, lifetimeHours: 3000, laborMinutes: 10, laborRate: 20, failurePct: 10, quantity: 4, marginPct: 50 }
    const ml = canalDoAchado({ linkAnuncio: 'https://meli.la/1' }, canais)!
    expect(ml.nome).toBe('Mercado Livre')
    expect(canalDoAchado({ linkAnuncio: '' }, canais)).toBeUndefined()
    const custo = custoEstimado(base, 80, 3)
    expect(custo).toBeGreaterThan(custoEstimado(base, 40, 3))
    const a = analisarAchado({ precoCentavos: 4590, gramas: 80, horas: 3, produtoId: '' }, ml, undefined, base, 30, IMPOSTO_PADRAO)!
    expect(a.custo).toBe(custo)
    expect(a.recebe).toBe(recebeItem(ml, 4590))
    expect(a.lucro).toBe(a.recebe - custo)
    expect(a.origemCusto).toBe('estimado')
    expect(analisarAchado({ precoCentavos: 4590, gramas: null, horas: null, produtoId: 'p1' }, ml, 1200, base, 30, IMPOSTO_PADRAO)!.custo).toBe(1200)
    expect(analisarAchado({ precoCentavos: null, gramas: 80, horas: 3, produtoId: '' }, ml, undefined, base, 30, IMPOSTO_PADRAO)).toBeNull()
    expect(analisarAchado({ precoCentavos: 4590, gramas: 80, horas: null, produtoId: '' }, ml, undefined, base, 30, IMPOSTO_PADRAO)).toBeNull()
  })
})

describe('quadro de achados', () => {
  it('move para a coluna do lado e para nas pontas', async () => {
    const { moverSituacao } = await import('./achados')
    expect(moverSituacao('nova', 1)).toBe('analisando')
    expect(moverSituacao('boa', -1)).toBe('analisando')
    expect(moverSituacao('nova', -1)).toBe('nova')
    expect(moverSituacao('descartada', 1)).toBe('descartada')
  })
  it('separa por coluna na ordem do caminho', async () => {
    const { colunasAchados } = await import('./achados')
    const base = { nome: 'X', linkAnuncio: '', linkStl: 'https://printables.com/x', obs: '', criadoEm: '2026-12-10T10:00:00Z', precoCentavos: null, vendidos: '', foto: '', gramas: null, horas: null, produtoId: '' }
    const cols = colunasAchados([{ ...base, id: '1', situacao: 'testando' }, { ...base, id: '2', situacao: 'nova' }])
    expect(cols.map((c) => c.situacao)).toEqual(['nova', 'analisando', 'boa', 'testando', 'catalogo', 'descartada'])
    expect(cols[3].itens.map((a) => a.id)).toEqual(['1'])
  })
})
