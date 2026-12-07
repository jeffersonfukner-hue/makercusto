// Botão de atualizar (símbolo de recarregar) no topo: aparece no app instalado e, em qualquer lugar, quando há versão nova.
import { useEffect, useState } from 'react'
import { appInstalado, atualizarApp, haNovaVersao } from './atualizar'
import { ICONES } from './Icones'

export function BotaoAtualizar() {
  const [nova, setNova] = useState(false)
  useEffect(() => {
    let vivo = true
    const ver = () => { void haNovaVersao().then((n) => { if (vivo) setNova(n) }) }
    ver()
    const vis = () => { if (document.visibilityState === 'visible') ver() }
    document.addEventListener('visibilitychange', vis)
    const t = setInterval(ver, 10 * 60 * 1000)
    return () => { vivo = false; document.removeEventListener('visibilitychange', vis); clearInterval(t) }
  }, [])
  if (!nova && !appInstalado()) return null
  const label = nova ? 'Versão nova disponível: toque para atualizar' : 'Atualizar o app'
  return (
    <button type="button" className={`iconbtn atualizar${nova ? ' nova' : ''}`} aria-label={label} title={label} onClick={() => void atualizarApp()}>
      {ICONES.atualizar}{nova && <span className="pontonovo" aria-hidden="true" />}
    </button>
  )
}
