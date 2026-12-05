import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import tarefasMd from '../docs/TAREFAS.md?raw'
import { parseQA } from './domain/qa'
import { AreaDono, TesteGuiado } from './TesteGuiado'

describe('Área do dono', () => {
  it('abre em Tarefas, com a de ganhar dinheiro (afiliados) no topo', () => {
    const s = parseQA(tarefasMd)
    expect(s[0].titulo).toContain('Ganhar dinheiro')
    expect(s[0].itens.some((i) => i.texto.includes('Mercado Livre'))).toBe(true)
    const h = renderToString(<AreaDono api={null} />)
    for (const t of ['Tarefas', 'Teste guiado', 'Ganhar dinheiro', 'Feito', 'Travei', 'Falta fazer']) expect(h).toContain(t)
  })
  it('tarefas e teste guiado usam ids diferentes (mesma tabela)', async () => {
    const qa = parseQA((await import('../docs/QA.md?raw')).default).flatMap((x) => x.itens.map((i) => i.id))
    const tf = parseQA(tarefasMd).flatMap((x) => x.itens.map((i) => i.id))
    expect(tf.filter((id) => qa.includes(id))).toEqual([])
    expect(new Set(tf).size).toBe(tf.length)
    expect(tf.every((id) => id.length <= 120)).toBe(true)
  })
  it('o teste guiado continua com os textos de antes', () => {
    const h = renderToString(<TesteGuiado api={null} />)
    for (const t of ['Funcionou', 'Com problema', 'Faltam responder']) expect(h).toContain(t)
  })
})
