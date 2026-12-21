// Limites do Laboratório: o que está em src/lab não alcança o banco nem muda o visual do sistema atual. Arquivo da frente App.
import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import Lab from './lab'
import { TELAS } from './lab/telas'
import { telaDoLab } from './Laboratorio'
import type { DadosLab } from './contratoLab'

const codigo = Object.entries(import.meta.glob('./lab/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>)
const css = Object.entries(import.meta.glob('./lab/**/*.css', { query: '?raw', import: 'default', eager: true }) as Record<string, string>)

/** Seletores e nomes de animação que valeriam fora do Laboratório. */
export function foraDoLab(texto: string): string[] {
  const ruins: string[] = []
  const pilha: string[] = []
  let atual = ''
  for (const c of texto.replace(/\/\*[\s\S]*?\*\//g, '')) {
    if (c === '{') {
      const sel = atual.trim(); atual = ''
      const dentro = pilha.some((x) => x === 'regra' || x === 'quadros')
      if (/^@(-webkit-)?keyframes/.test(sel)) { if (!/\slab-/.test(sel)) ruins.push(sel); pilha.push('quadros') }
      else if (/^@font-face/.test(sel)) pilha.push('regra')
      else if (sel.startsWith('@')) pilha.push(dentro ? 'regra' : 'grupo')
      else { if (!dentro) ruins.push(...sel.split(/,(?![^(]*\))/).map((s) => s.trim()).filter((s) => !/^(\[data-[^\]]+\]\s+|:root\[[^\]]+\]\s+)?\.lab(?![a-z0-9_])/i.test(s))); pilha.push('regra') }
    } else if (c === '}') { pilha.pop(); atual = '' } else if (c === ';') { if (/^@import/.test(atual.trim())) ruins.push(atual.trim()); atual = '' } else atual += c
  }
  return ruins
}

describe('limites do Laboratório', () => {
  it('não fala com o banco nem com o armazenamento: os dados vêm de contratoLab', () => {
    const proibido = /supabase|['"](\.\.\/)+(cloud|storage|armazem|useList|useRegistros|App|contratoLab\.js)['"]|localStorage|indexedDB|dangerouslySetInnerHTML/
    expect(codigo.filter(([, s]) => proibido.test(s.replace(/\/\/.*$/gm, ''))).map(([f]) => f)).toEqual([])
  })
  it('todo CSS começa com .lab', () => expect(css.flatMap(([f, s]) => foraDoLab(s).map((x) => `${f}: ${x}`))).toEqual([]))
  it('a conferência do CSS pega o que vazaria', () => {
    expect(foraDoLab('.lab-x { color: red } .lab .y, h1 { a: b } @media (min-width: 1px) { body { a: b } .lab p { a: b } } @keyframes pisca { from { a: b } } @keyframes lab-ok { to { a: b } }')).toEqual(['h1', 'body', '@keyframes pisca'])
    expect(foraDoLab('.labfaixa { a: b } .label { a: b }')).toEqual(['.labfaixa', '.label'])
  })
  it('endereços: sem repetir, e a tela sai do #', () => {
    expect(new Set(TELAS.map((t) => t.id)).size).toBe(TELAS.length)
    expect([telaDoLab('#/laboratorio'), telaDoLab('#/laboratorio/calculadora?x=1'), telaDoLab('#/laboratorio/produto/')]).toEqual(['', 'calculadora', 'produto'])
  })
  it('todas as telas abrem numa conta vazia', () => {
    const lista = { items: [], msg: '', add: async () => {}, update: async () => {}, updateMany: async () => {}, remove: async () => {}, online: false, localCount: 0, importLocal: async () => {}, setMsg: () => {} }
    const dados = { nome: '', email: null, plano: 'gratis', hoje: '2026-12-21', linhas: [], produtos: [], partes: [], calculos: [], rolos: [], canais: [], imposto: { tipo: 'nenhum' },
      salvarCalculo: async () => {}, listas: new Proxy({}, { get: () => lista }) } as unknown as DadosLab
    for (const t of ['', ...TELAS.map((x) => x.id)]) expect(renderToString(<Lab dados={dados} tela={t} />).length).toBeGreaterThan(20)
  })
})
