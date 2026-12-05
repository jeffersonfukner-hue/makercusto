import { describe, expect, it } from 'vitest'
import { gravar, idItem, parseQA, parseRespostas, resumoQA, validarResposta, type RespostaQA } from './qa'

const md = `# Roteiro
Intro que não é seção.

## 1. Sem conta
- [ ] Abrir o app. Aparece o aviso?
- [x] Recarregar a página.

## 3. Cadastros
Para cada tela (Filamentos, Marcas):
- [ ] Cadastrar um item novo.

## Como reportar
Só texto.`

describe('QA no app', () => {
  it('lê seções, notas e perguntas do QA.md', () => {
    const s = parseQA(md)
    expect(s.map((x) => x.titulo)).toEqual(['1. Sem conta', '3. Cadastros'])
    expect(s[0].itens.map((i) => i.texto)).toEqual(['Abrir o app. Aparece o aviso?', 'Recarregar a página.'])
    expect(s[1].nota).toBe('Para cada tela (Filamentos, Marcas):')
  })
  it('id estável e sem acento', () => {
    expect(idItem('1. Sem conta', 'Abrir o app. Aparece o aviso?')).toBe('1-sem-conta-abrir-o-app-aparece-o-aviso')
    expect(idItem('3. Cadastros', 'Ação é já')).toBe('3-cadastros-acao-e-ja')
  })
  it('gravar troca a resposta do item e remove a vazia', () => {
    const r: RespostaQA = { id: 'a', secao: 's', pergunta: 'p', status: 'ok', nota: '' }
    let l = gravar([], r)
    l = gravar(l, { ...r, status: 'falhou', nota: 'botão cortado' })
    expect(l).toEqual([{ ...r, status: 'falhou', nota: 'botão cortado' }])
    expect(gravar(l, { ...r, status: '', nota: '  ' })).toEqual([])
  })
  it('resumo e validação', () => {
    const s = parseQA(md)
    const m = new Map([[s[0].itens[0].id, { id: s[0].itens[0].id, secao: '', pergunta: '', status: 'falhou' as const, nota: 'x' }]])
    expect(resumoQA(s, m)).toMatchObject({ total: 3, ok: 0, falhou: 1, comNota: 1 })
    expect(validarResposta({ id: 'a', secao: '', pergunta: '', status: 'ok', nota: 'x'.repeat(2001) }).length).toBe(1)
    expect(parseRespostas('[{"id":"a","secao":"","pergunta":"","status":"talvez","nota":""}]')).toEqual([])
  })
  it('o roteiro real tem perguntas', async () => {
    const { readFileSync } = await import('node:fs' as string)
    const s = parseQA(readFileSync(new URL('../../docs/QA.md', import.meta.url), 'utf8'))
    expect(s.length).toBeGreaterThan(5)
    const ids = s.flatMap((x) => x.itens.map((i) => i.id))
    expect(new Set(ids).size).toBe(ids.length) // ids não se repetem
  })
})
