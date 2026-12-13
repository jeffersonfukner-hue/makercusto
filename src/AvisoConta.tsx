import { useEffect, useState } from 'react'
import { entrarDemo, sairDemo } from './armazem'
import { useConfigSistema } from './configSistema'
import { avisoAtivo, emLancamento } from './domain/admin'

const KEY = 'makercusto.avisoConta'
export const REABRIR = 'makercusto:avisoconta-reabrir'
const lido = () => { try { return sessionStorage.getItem(KEY) === '1' } catch { return false } }

/** Aviso para todos, escrito pelo dono em Área administrativa > Configurações (07/12/2026). Fecha até mudar o texto. */
export function AvisoSistema() {
  const cfg = useConfigSistema()
  const chave = `makercusto.avisoSistema:${cfg.aviso.texto}`
  const [fechado, setFechado] = useState(false)
  useEffect(() => { try { setFechado(localStorage.getItem(chave) === '1') } catch { setFechado(false) } }, [chave])
  if (fechado || !avisoAtivo(cfg, new Date().toLocaleDateString('sv-SE'))) return null
  return (
    <div className="avisoconta sistema" role="status">
      <span>{cfg.aviso.texto}</span>
      <button type="button" className="linkish" onClick={() => { try { localStorage.setItem(chave, '1') } catch { /* sem armazenamento */ } setFechado(true) }}>Fechar</button>
    </div>
  )
}

/** Período de lançamento (13/12/2026): todos os recursos liberados até a data que o dono define. Fecha por aparelho. */
export function FaixaLancamento() {
  const cfg = useConfigSistema()
  const chave = `makercusto.lancamento:${cfg.lancamentoAte}`
  const [fechado, setFechado] = useState(false)
  useEffect(() => { try { setFechado(localStorage.getItem(chave) === '1') } catch { setFechado(false) } }, [chave])
  if (fechado || !cfg.lancamentoAte || !emLancamento(cfg, new Date().toLocaleDateString('sv-SE'))) return null
  const [a, m, d] = cfg.lancamentoAte.split('-')
  return (
    <div className="avisoconta sistema lancamento" role="status">
      <span><b>Lançamento:</b> todos os recursos do MakerCusto estão liberados para você até {d}/{m}/{a}. Aproveite para testar tudo.</span>
      <a href="#/planos">Ver planos</a>
      <button type="button" className="linkish" onClick={() => { try { localStorage.setItem(chave, '1') } catch { /* sem armazenamento */ } setFechado(true) }}>Fechar</button>
    </div>
  )
}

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
