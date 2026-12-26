// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'

const abrir = async (guardado?: string) => {
  vi.resetModules(); localStorage.clear()
  if (guardado) localStorage.setItem('makercusto.layout', guardado)
  return import('./Layout')
}
describe('layout palco e clássico', () => {
  beforeEach(() => { document.documentElement.dataset.layout = '' })
  it('quem nunca escolheu fica no clássico e não vê o botão', async () => {
    const l = await abrir(); l.acessoAoLayout({ dono: false, lab: false })
    expect([l.layoutAtual(), l.podeTrocarLayout()]).toEqual(['classico', false])
  })
  it('o dono começa no palco, volta ao clássico e a escolha dele vale na próxima visita', async () => {
    const l = await abrir(); l.acessoAoLayout({ dono: true })
    expect(document.documentElement.dataset.layout).toBe('palco')
    l.trocarLayout('classico')
    const depois = await import('./Layout'); depois.acessoAoLayout({ dono: true })
    expect([depois.layoutAtual(), localStorage.getItem('makercusto.layout')]).toEqual(['classico', 'classico'])
  })
  it('o sócio do Laboratório vê o botão, mas começa no clássico', async () => {
    const l = await abrir(); l.acessoAoLayout({ dono: false }); l.acessoAoLayout({ lab: true })
    expect([l.layoutAtual(), l.podeTrocarLayout()]).toEqual(['classico', true])
  })
  it('sem conta, ou com outra conta no mesmo aparelho, volta ao clássico', async () => {
    const l = await abrir('palco'); expect(l.layoutAtual()).toBe('palco')
    l.acessoAoLayout({ bloqueado: true }); expect(l.layoutAtual()).toBe('classico')
    l.acessoAoLayout({ bloqueado: false }); l.acessoAoLayout({ dono: false }); l.acessoAoLayout({ lab: false })
    expect([l.layoutAtual(), l.podeTrocarLayout()]).toEqual(['classico', false])
  })
})
