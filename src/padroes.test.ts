// Guarda dos padrões (docs/PADROES.md): se alguém criar campo fora do padrão, o teste avisa.
import { describe, expect, it } from 'vitest'
import { addMaterial, parseMaterials } from './domain/marca'

const arquivos = import.meta.glob('./*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const telas = Object.entries(arquivos).filter(([f]) => !f.includes('.test.')).map(([f, s]) => [f.slice(2), s] as const)
const fora = (re: RegExp, exceto: string[] = []) => telas.filter(([f, s]) => re.test(s) && !exceto.includes(f)).map(([f]) => f)

describe('padrões de campo', () => {
  it('data só com DateParts (nunca type="date")', () => expect(fora(/type="date"/)).toEqual([]))
  it('tipo de filamento só pela lista padrão (sem select de MATERIALS solto)', () => expect(fora(/MATERIALS\.map/)).toEqual([]))
  it('cor, marca e fornecedor só pelo CampoLista (sem Combo com COLORS/BRANDS)', () => expect(fora(/options=\{(colorOpts|brandOpts|cores|marcas)\}/)).toEqual([]))
  it('janela abre no body (form dentro de form recarregava a página)', () => expect(arquivos['./Janela.tsx']).toContain('createPortal('))
  it('CSS só usa variáveis de cor que existem nos dois temas (fundo branco com letra clara no escuro, 06/12/2026)', () => {
    const css = (import.meta.glob('./styles.css', { query: '?raw', import: 'default', eager: true }) as Record<string, string>)['./styles.css']
    const definidas = new Set([...css.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]))
    const usadas = [...new Set([...css.matchAll(/var\((--[a-z0-9-]+)/g)].map((m) => m[1]))]
    expect(usadas.filter((v) => !definidas.has(v) && !['--navh', '--nav-bg', '--nav-blur'].includes(v))).toEqual([])
  })
})

describe('tipos de filamento da pessoa', () => {
  it('guarda como foi digitado, sem repetir', () => {
    const l = addMaterial([], { name: ' PETG-CF ' }, 'a')
    expect(l[0].name).toBe('PETG-CF')
    expect(() => addMaterial(l, { name: 'petg-cf' }, 'b')).toThrow('já cadastrou')
    expect(parseMaterials(JSON.stringify([...l, { id: 'x', name: '' }]))).toHaveLength(1)
  })
})
