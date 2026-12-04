import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { definirListaDoUso, useLista, type TipoLista } from './CampoLista'

function Opcoes({ tipo }: { tipo: TipoLista }) {
  const { opcoes, add } = useLista(tipo)
  return <p>{opcoes.join('|')}{add ? '#add' : ''}</p>
}
const ver = (tipo: TipoLista) => renderToString(<Opcoes tipo={tipo} />)

describe('listas que nascem do uso', () => {
  it('categoria do estoque: pronta do app + as usadas, sem repetir, com "+"', () => {
    definirListaDoUso('categoriaEstoque', ['Canecas', 'ímãs', ''])
    const html = ver('categoriaEstoque')
    expect(html).toContain('Canecas'); expect(html).toContain('Argolas e chaveiros'); expect(html).toContain('#add')
    expect(html.match(/ímãs/gi)?.length).toBe(1) // "ímãs" usado = "Ímãs" da lista pronta
  })
  it('o "+" guarda o nome novo até o registro ser salvo', async () => {
    definirListaDoUso('insumo', ['Copo De Alumínio'])
    const { add } = (() => { let r: ReturnType<typeof useLista> | undefined; const C = () => { r = useLista('insumo'); return null }; renderToString(<C />); return r! })()
    await add!('Argola')
    expect(ver('insumo')).toContain('Argola')
    definirListaDoUso('insumo', ['Copo De Alumínio', 'Argola']) // salvou: agora vem dos dados, sem repetir
    expect(ver('insumo').match(/Argola/g)?.length).toBe(1)
  })
})
