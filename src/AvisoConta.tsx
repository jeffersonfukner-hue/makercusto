import { useEffect, useState } from 'react'

const KEY = 'makercusto.avisoConta'
export const REABRIR = 'makercusto:avisoconta-reabrir'
const lido = () => { try { return sessionStorage.getItem(KEY) === '1' } catch { return false } }

/** Aviso discreto para quem usa sem conta: os dados ficam só neste navegador. Some ao fechar, até a próxima visita. */
export function AvisoConta({ onEntrar }: { onEntrar: () => void }) {
  const [fechado, setFechado] = useState(lido)
  // Reabre o aviso (ex.: ao salvar o primeiro item sem conta), mesmo que a pessoa o tenha fechado antes.
  useEffect(() => {
    const abrir = () => { try { sessionStorage.removeItem(KEY) } catch { /* ignora */ } setFechado(false) }
    addEventListener(REABRIR, abrir)
    return () => removeEventListener(REABRIR, abrir)
  }, [])
  if (fechado) return null
  const fechar = () => { try { sessionStorage.setItem(KEY, '1') } catch { /* vale só até recarregar */ } setFechado(true) }
  return (
    <div className="avisoconta" role="note">
      <span>Sem conta, seus dados ficam só neste navegador e se perdem se você limpar os dados dele. Para guardar de verdade, <button type="button" className="linkish" onClick={onEntrar}>entre com Google</button>.</span>
      <button type="button" className="iconbtn x" aria-label="Fechar aviso" title="Fechar" onClick={fechar}>×</button>
    </div>
  )
}
