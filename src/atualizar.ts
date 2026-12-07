// Atualizar o app (07/12/2026, pedido do dono): no app instalado na tela de início não há botão de recarregar.
// O build publica versao.json; se o commit de lá for outro, há versão nova. Atualizar limpa os caches e recarrega.
import { versaoApp } from './domain/suporte'

export async function haNovaVersao(): Promise<boolean> {
  try {
    const r = await fetch(`./versao.json?t=${Date.now()}`, { cache: 'no-store' })
    if (!r.ok) return false
    const v = (await r.json()) as { commit?: string }
    return !!v.commit && v.commit !== versaoApp().commit
  } catch { return false }
}

export async function atualizarApp() {
  try { if ('caches' in window) for (const k of await caches.keys()) await caches.delete(k) } catch { /* sem cache */ }
  try { for (const r of (await navigator.serviceWorker?.getRegistrations?.()) ?? []) await r.unregister() } catch { /* sem service worker */ }
  location.replace(`${location.pathname}?v=${Date.now()}${location.hash}`)
}

export const appInstalado = () => typeof matchMedia !== 'undefined' && (matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true)
