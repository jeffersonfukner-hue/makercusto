// Tab pula de campo em campo (pedido do dono, 29/11/2026). Vale para o app inteiro, sem mudar nenhuma tela.
// Estando num campo, Tab vai ao próximo campo do mesmo formulário e Shift+Tab ao anterior, sem parar nos
// botões do meio ("i", "+", Personalizar...). Depois do último campo, o Tab segue normal (chega ao Salvar).
// Fora de um campo (num botão, no menu) o Tab também é o normal: nada fica inalcançável pelo teclado.
import { useEffect } from 'react'

const CAMPO = 'input:not([type=hidden]):not([type=range]):not([type=button]):not([type=submit]):not([type=reset]):not([disabled]):not([readonly]), select:not([disabled]):not(.caixatexto), textarea:not([disabled]):not([readonly])'

export const ehCampo = (el: Element | null): el is HTMLElement => !!el && el.matches(CAMPO)

// Área onde o Tab circula: a janela aberta, o formulário, a aba ou a tela.
const area = (el: HTMLElement) => el.closest<HTMLElement>('[role=dialog]') ?? el.closest<HTMLElement>('form') ?? el.closest<HTMLElement>('[data-tab]') ?? el.closest<HTMLElement>('main') ?? document.body

const visivel = (el: HTMLElement) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'

/** Próximo campo (ou anterior) na ordem da tela; undefined se o atual é o último (ou o primeiro). Função pura para teste. */
export function vizinho<T>(lista: T[], atual: T, voltar: boolean): T | undefined {
  const i = lista.indexOf(atual)
  if (i < 0) return undefined
  return lista[voltar ? i - 1 : i + 1]
}

export function useTabEntreCampos() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Option+I (Mac) ou Alt+I: abre ou fecha a ajuda "i" do campo onde o cursor está.
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyI' && ehCampo(document.activeElement)) {
        const i = document.activeElement.closest('.field, fieldset')?.querySelector<HTMLButtonElement>('.ibtn')
        if (i) { e.preventDefault(); i.click() }
        return
      }
      // Option+M (Mac) ou Alt+M: vai ao "Aa" (maiúsculas e minúsculas) do campo onde o cursor está.
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyM' && ehCampo(document.activeElement)) {
        const aa = document.activeElement.closest('.field')?.querySelector<HTMLSelectElement>('.caixatexto')
        if (aa) { e.preventDefault(); aa.focus() }
        return
      }
      if (e.key !== 'Tab' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return
      const atual = document.activeElement
      if (!ehCampo(atual)) return
      // Lista de sugestões aberta (Combo): o Tab fecha a lista e segue normal.
      if (atual.getAttribute('aria-expanded') === 'true') return
      const campos = [...area(atual).querySelectorAll<HTMLElement>(CAMPO)].filter(visivel)
      const alvo = vizinho(campos, atual as HTMLElement, e.shiftKey)
      if (!alvo) return
      e.preventDefault()
      alvo.focus()
      if (alvo instanceof HTMLInputElement && alvo.type !== 'checkbox' && alvo.type !== 'radio') alvo.select()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
}
