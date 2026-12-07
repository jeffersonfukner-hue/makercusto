// Versão do app ao lado do Sair (07/12/2026). Um toque abre o WhatsApp do suporte com a versão, a tela e o aparelho.
import { useState } from 'react'
import { aparelhoCurto, mensagemSuporte, SUPORTE_WHATSAPP, versaoApp } from './domain/suporte'

export function VersaoApp({ email, className = '' }: { email?: string | null; className?: string }) {
  const [msg, setMsg] = useState('')
  const { versao, commit } = versaoApp()
  const abrir = async () => {
    const instalado = typeof matchMedia !== 'undefined' && matchMedia('(display-mode: standalone)').matches
    const texto = mensagemSuporte({ versao, commit, tela: location.hash.replace(/^#\/?/, ''), aparelho: aparelhoCurto(navigator.userAgent, instalado), email })
    if (SUPORTE_WHATSAPP) { window.open(`https://wa.me/${SUPORTE_WHATSAPP}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener'); return }
    try { await navigator.clipboard.writeText(texto); setMsg('Versão copiada') } catch { setMsg(`Versão ${versao}`) }
    setTimeout(() => setMsg(''), 2500)
  }
  return (
    <button type="button" className={`versao ${className}`} onClick={() => void abrir()} title="Versão do app. Toque para pedir ajuda pelo WhatsApp com a versão." aria-label={`Versão ${versao}. Pedir ajuda pelo WhatsApp`}>
      <span aria-live="polite">{msg || `v${versao}`}</span>
    </button>
  )
}
