// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { abrirEntrada, agrupar, busca, fotoDo3mf, indiceZip, juntar, licenca, nomeLimpo, sugerirCategoria, temMarca } from '../public/ferramentas/makermolde/pasta.js'
import { inflateSync, strFromU8, strToU8, zipSync } from '../public/ferramentas/personalizador/lib/fflate.js'

describe('MakerMolde: Minha pasta', () => {
  it('lê a foto de dentro do 3MF sem abrir o arquivo inteiro', async () => {
    const b = new Blob([zipSync({ '3D/3dmodel.model': strToU8('x'.repeat(5000)), 'Metadata/plate_2.png': strToU8('dois'), 'Metadata/plate_1.png': strToU8('foto da mesa 1') })])
    const e = fotoDo3mf(await indiceZip(b)); expect(e.nome).toBe('Metadata/plate_1.png')
    expect(strFromU8(await abrirEntrada(b, e, (x) => inflateSync(x)))).toBe('foto da mesa 1')
    await expect(indiceZip(new Blob(['nada']))).rejects.toThrow()
  })
  it('limpa o nome, sugere categoria e reconhece marca', () => {
    expect(nomeLimpo('Dog+Paw_v2 (1).3mf')).toBe('Dog Paw v2'); expect(nomeLimpo('chaveiro-articulado-cruz.3mf')).toBe('Chaveiro articulado cruz')
    expect(sugerirCategoria('Natal/helixtree.3mf')).toBe('🎄 Natal'); expect(sugerirCategoria('x/Heart+Key+Ring+Spinner.3mf')).toBe('🔑 Chaveiros'); expect(sugerirCategoria('a/zzz.stl')).toBe('❓ Sem nome')
    expect(temMarca('CANECAS/Grêmio Logo v1')).toBe(true); expect(temMarca('caixa-de-joias')).toBe(false)
    expect(licenca('Standard Digital File License')).toBe('Só uso pessoal'); expect(licenca('BY-NC-SA')).toBe('Não pode vender'); expect(licenca('BY')).toBe('Pode vender com crédito')
  })
  it('junta as partes do conjunto e separa as cópias', () => {
    const a = (caminho) => ({ caminho, nome: caminho.split('/').pop() }), cat = { 'n/corpo.stl': { conj: 'Gnomo' }, 'n/tudo.3mf': { conj: 'Gnomo', cat: 'Natal' }, 'b/cao.3mf': { rep: 'a/cao.3mf' } }
    const g = agrupar(['n/corpo.stl', 'n/tudo.3mf', 'a/cao.3mf', 'b/cao.3mf'].map(a), cat)
    expect(g).toHaveLength(3); expect(g[0]).toMatchObject({ nome: 'Gnomo', cat: 'Natal' }); expect(g[0].capa.caminho).toBe('n/tudo.3mf'); expect(g.filter((x) => x.rep)).toHaveLength(1)
    expect(busca(g[0], 'natál corpo')).toBe(true); expect(busca(g[0], 'carro')).toBe(false)
  })
  it('o aviso de venda vem do catálogo ou do nome do arquivo', () => {
    const [a, b, c] = agrupar(['SEM LICENÇA - Polvo.3mf', 'Flamengo.3mf', 'MARCA - Sonic.3mf'].map((n) => ({ caminho: n, nome: n })), { 'MARCA - Sonic.3mf': { aviso: '', etapa: '1 À venda' } })
    expect(a).toMatchObject({ nome: 'Polvo', aviso: 'licenca' }); expect(b.aviso).toBe('marca'); expect(c).toMatchObject({ aviso: '', etapa: '1 À venda' })
  })
  it('guardar só mexe no que a pessoa mudou', () => {
    const r = juntar({ pecas: { a: { nome: 'A novo', dec: 'fica' }, b: { nome: 'B' } } }, { a: { nome: 'A velho' }, b: { nome: 'B', dec: 'sai' } }, ['b'])
    expect(r.pecas).toEqual({ a: { nome: 'A novo', dec: 'fica' }, b: { nome: 'B', dec: 'sai' } }); expect(juntar(null, { c: { dec: 'fica' } }, ['c']).pecas.c.dec).toBe('fica')
  })
})
