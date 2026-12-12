import { describe, expect, it } from 'vitest'
import { juntarNotas, lerCopiaLocal, ordenar, planoNovaNota, tituloNota, type Nota } from './notas'

let k = 0
const id = () => `n${++k}`
const nota = (i: string, texto: string, em: string, criadaEm = em): Nota => ({ id: i, texto, em, criadaEm })

describe('notas rápidas com histórico', () => {
  it('lê os formatos antigos como uma nota', () => {
    expect(lerCopiaLocal(null, id)).toEqual([])
    expect(lerCopiaLocal('ligar para o Jean', id)).toEqual([{ id: 'n1', texto: 'ligar para o Jean', criadaEm: '', em: '' }])
    expect(lerCopiaLocal(JSON.stringify({ texto: 'a', em: '2026-12-12T02:00:00Z' }), id)[0]).toMatchObject({ texto: 'a', em: '2026-12-12T02:00:00Z' })
    expect(lerCopiaLocal(JSON.stringify({ texto: '', em: 'x' }), id)).toEqual([])
    const lista = [nota('a', 'velha', '2026-01-01'), nota('b', 'nova', '2026-02-01'), { lixo: 1 }]
    expect(lerCopiaLocal(JSON.stringify(lista), id).map((n) => n.id)).toEqual(['b', 'a'])
  })
  it('junta aparelho e conta pela cópia mais nova de cada nota', () => {
    const conta = [nota('a', 'conta A', '2026-12-12T02:00'), nota('b', 'conta B', '2026-12-12T02:00')]
    const local = [nota('a', 'aparelho A', '2026-12-12T03:00'), nota('b', 'aparelho B velho', '2026-12-12T01:00'), nota('c', 'só no aparelho', '2026-12-12T01:30'), nota('d', '', '2026-12-12T04:00')]
    const r = juntarNotas(local, conta)
    expect(r.notas.map((n) => n.texto)).toEqual(['aparelho A', 'conta B', 'só no aparelho'])
    expect(r.enviar.map((n) => n.id).sort()).toEqual(['a', 'c'])
  })
  it('nova nota: com 20, apaga a mais antiga; nota vazia é reaproveitada', () => {
    const vinte = Array.from({ length: 20 }, (_, i) => nota(`x${i}`, `nota ${i}`, `2026-12-${String(i + 1).padStart(2, '0')}`))
    expect(planoNovaNota(vinte.slice(0, 5), 'x0')).toEqual({ reaproveita: false, apaga: null })
    expect(planoNovaNota(vinte, 'x3').apaga?.id).toBe('x0')
    expect(planoNovaNota([...vinte.slice(1), nota('v', ' ', '2026-12-30')], 'v')).toEqual({ reaproveita: true, apaga: null })
    expect(ordenar(vinte)[0].id).toBe('x19')
  })
  it('título pela primeira linha', () => {
    expect(tituloNota('  Ligar Jean\nsegunda linha')).toBe('Ligar Jean')
    expect(tituloNota('   ')).toBe('Nota vazia')
  })
})
