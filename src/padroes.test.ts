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
})

describe('tipos de filamento da pessoa', () => {
  it('guarda como foi digitado, sem repetir', () => {
    const l = addMaterial([], { name: ' PETG-CF ' }, 'a')
    expect(l[0].name).toBe('PETG-CF')
    expect(() => addMaterial(l, { name: 'petg-cf' }, 'b')).toThrow('já cadastrou')
    expect(parseMaterials(JSON.stringify([...l, { id: 'x', name: '' }]))).toHaveLength(1)
  })
})
