import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buscarFaq, idPergunta, parseFaq, pedacos } from './faq'

const FAQ = parseFaq(readFileSync(resolve(process.cwd(), 'docs/AJUDA.md'), 'utf8'))

describe('Ajuda (perguntas e respostas)', () => {
  it('lê assuntos e perguntas do docs/AJUDA.md, com ids únicos e resposta', () => {
    const ps = FAQ.flatMap((a) => a.perguntas)
    expect(FAQ.length).toBeGreaterThanOrEqual(3)
    expect(new Set(ps.map((p) => p.id)).size).toBe(ps.length)
    expect(ps.every((p) => p.resposta.length > 0)).toBe(true)
  })
  it('busca sem acento acha "desfazer importação"', () => {
    const r = buscarFaq(FAQ, 'desfazer importacao').flatMap((a) => a.perguntas.map((p) => p.pergunta))
    expect(r.some((p) => p.startsWith('Importei o extrato errado'))).toBe(true)
  })
  it('links usados nas telas existem', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/ConferirExtrato.tsx'), 'utf8')
    const ids = new Set(FAQ.flatMap((a) => a.perguntas.map((p) => p.id)))
    const usados = [...src.matchAll(/linkAjuda\('([^']+)'\)/g)].map((m) => idPergunta(m[1]))
    expect(usados.length).toBeGreaterThan(0)
    expect(usados.filter((u) => !ids.has(u))).toEqual([])
  })
  it('negrito vira pedaço forte', () => expect(pedacos('a **b** c')).toEqual([{ forte: false, texto: 'a ' }, { forte: true, texto: 'b' }, { forte: false, texto: ' c' }]))
})
