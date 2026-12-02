// Armazenamento local do app. Na demonstração, tudo fica só na memória (começa com o exemplo de demo.ts e some ao recarregar),
// para a demo nunca mexer nos dados de quem usa o app neste aparelho. Fora da demo, é o localStorage de sempre.
import { dadosDemo } from './demo'

const FLAG = 'makercusto:demo'
export const emDemo = (): boolean => { try { return sessionStorage.getItem(FLAG) === '1' } catch { return false } }

let memoria: Map<string, string> | null = null
const mem = () => (memoria ??= new Map(Object.entries(dadosDemo())))

export const armazem = {
  getItem: (k: string): string | null => (emDemo() ? mem().get(k) ?? null : localStorage.getItem(k)),
  setItem: (k: string, v: string): void => { if (emDemo()) mem().set(k, v); else localStorage.setItem(k, v) },
  removeItem: (k: string): void => { if (emDemo()) mem().delete(k); else localStorage.removeItem(k) },
}

/** Entra na demonstração (só nesta aba) e abre o Painel. */
export function entrarDemo(rota = '#/painel') {
  try { sessionStorage.setItem(FLAG, '1') } catch { return }
  location.hash = rota; location.reload()
}
/** Sai da demonstração e volta ao app normal (com a conta da pessoa, se ela tiver). */
export function sairDemo() {
  try { sessionStorage.removeItem(FLAG) } catch { /* ignora */ }
  location.hash = '#/'; location.reload()
}
