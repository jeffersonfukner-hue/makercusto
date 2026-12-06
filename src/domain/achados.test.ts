import { describe, expect, it } from 'vitest'
import { addAchado, chaveAnuncio, codigoML, filtrarAchados, normalizarLink, parseAchados, siteDoLink, tituloAchado, validarAchado, type AchadoDraft } from './achados'

const d = (x: Partial<AchadoDraft>): AchadoDraft => ({ nome: '', linkAnuncio: '', linkStl: '', obs: '', situacao: 'nova', ...x })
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
    expect(tituloAchado(d({ linkAnuncio: ML }))).toBe('Mercado Livre MLB4123456789')
    expect(tituloAchado(d({ linkStl: 'https://makerworld.com/x' }))).toBe('STL no MakerWorld')
    const l = addAchado(addAchado([], d({ nome: 'Suporte Alexa', linkAnuncio: ML }), 'a', '2026-12-06T10:00:00Z'),
      d({ nome: 'Vaso', linkStl: 'https://printables.com/x', situacao: 'boa' }), 'b', '2026-12-06T11:00:00Z')
    expect(filtrarAchados(l, 'alexa', 'todas').map((x) => x.id)).toEqual(['a'])
    expect(filtrarAchados(l, 'printables', 'todas').map((x) => x.id)).toEqual(['b'])
    expect(filtrarAchados(l, '', 'boa').map((x) => x.id)).toEqual(['b'])
    expect(parseAchados(JSON.stringify([...l, { id: 'x' }])).length).toBe(2)
    expect(parseAchados('lixo')).toEqual([])
  })
})
