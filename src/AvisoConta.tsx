import { useEffect, useState } from 'react'
import { entrarDemo, sairDemo } from './armazem'

const KEY = 'makercusto.avisoConta'
export const REABRIR = 'makercusto:avisoconta-reabrir'
const lido = () => { try { return sessionStorage.getItem(KEY) === '1' } catch { return false } }

/** Faixa da demonstração: deixa claro que é um exemplo e que nada é salvo. */
export function AvisoDemo() {
  return (
    <div className="avisoconta demo" role="note">
      <span><strong>Demonstração:</strong> uma oficina de exemplo, com todos os recursos. Pode mexer à vontade: nada é salvo e, ao recarregar, volta ao exemplo.</span>
      <button type="button" className="linkish" onClick={sairDemo}>Sair da demonstração</button>
    </div>
  )
}

/** Aviso discreto para quem usa sem conta: só a calculadora, sem salvar. Some ao fechar, até a próxima visita. */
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
      <span>Sem conta, você usa a calculadora para um cálculo rápido, sem salvar. Para guardar seus cálculos e usar as outras áreas, <button type="button" className="linkish" onClick={onEntrar}>entre com Google</button> (grátis). Ou <button type="button" className="linkish" onClick={() => entrarDemo()}>veja a demonstração</button>.</span>
      <button type="button" className="iconbtn x" aria-label="Fechar aviso" title="Fechar" onClick={fechar}>×</button>
    </div>
  )
}
