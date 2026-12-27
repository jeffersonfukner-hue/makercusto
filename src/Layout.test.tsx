// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'

const abrir = async ({ escolha, sessao = true }: { escolha?: string; sessao?: boolean } = {}) => {
  vi.resetModules(); localStorage.clear()
  if (escolha) localStorage.setItem('makercusto.layout', escolha)
  if (sessao) localStorage.setItem('sb-teste-auth-token', '{}')
  return import('./Layout')
}
describe('layout palco e clássico', () => {
  it('toda conta usa o palco, e quem não é dono nem sócio não vê o botão de voltar', async () => {
    const l = await abrir(); expect(document.documentElement.dataset.layout).toBe('palco')
    l.acessoAoLayout({ bloqueado: false, dono: false, lab: false })
    expect([l.layoutAtual(), l.podeTrocarLayout()]).toEqual(['palco', false])
  })
  it('dono e sócio começam no palco, podem voltar, e a escolha vale na próxima visita', async () => {
    for (const quem of [{ dono: true, lab: false }, { dono: false, lab: true }]) {
      const l = await abrir(); l.acessoAoLayout({ bloqueado: false, ...quem })
      expect([l.layoutAtual(), l.podeTrocarLayout()]).toEqual(['palco', true])
      l.trocarLayout('classico'); vi.resetModules()
      const depois = await import('./Layout'); depois.acessoAoLayout({ bloqueado: false, ...quem })
      expect(depois.layoutAtual()).toBe('classico')
    }
  })
  it('sem conta fica no clássico, sem piscar, e entrar na conta leva ao palco', async () => {
    const l = await abrir({ sessao: false }); expect([l.layoutAtual(), l.podeTrocarLayout()]).toEqual(['classico', false])
    l.acessoAoLayout({ bloqueado: false }); expect(l.layoutAtual()).toBe('palco')
    l.acessoAoLayout({ bloqueado: true }); expect(l.layoutAtual()).toBe('classico')
  })
  it('escolha antiga não prende outra conta no mesmo aparelho', async () => {
    const l = await abrir({ escolha: 'classico' }); l.acessoAoLayout({ bloqueado: false, dono: false, lab: false })
    expect([l.layoutAtual(), l.podeTrocarLayout()]).toEqual(['palco', false])
  })
})
