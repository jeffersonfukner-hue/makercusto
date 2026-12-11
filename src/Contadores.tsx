// Contadores (11/12/2026): olhinho de acessos no topo e "custos já calculados" na calculadora grátis.
// Só aparecem para o público depois do mínimo (domain/contadores.ts). Não contam no modo demonstração.
import { useEffect, useSyncExternalStore } from 'react'
import { emDemo } from './armazem'
import { contarVisita, diaBrasil, ESPERA_CALCULO_MS, MAX_CALCULOS_SESSAO, MIN_CALCULOS_PUBLICO, MIN_VISITAS_PUBLICO, mostrarPublico } from './domain/contadores'
import { numero } from './format'
import { ICONES } from './Icones'
import { cloud } from './supabase'

type Publico = { visitas: number; calculos: number }
let atual: Publico | null = null
let pedido = false
const ouvintes = new Set<() => void>()
const avisar = () => ouvintes.forEach((f) => f())
const ler = () => { if (!cloud) return; void cloud.contadores.publico().then((p) => { atual = p; avisar() }).catch(() => {}) }
const assinar = (f: () => void) => { ouvintes.add(f); if (!pedido) { pedido = true; ler() } return () => { ouvintes.delete(f) } }
const useContador = () => useSyncExternalStore(assinar, () => atual, () => null)

const guardado = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const guardar = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* navegador sem armazenamento: conta de novo, tudo bem */ } }

/** Conta 1 acesso por navegador por dia (sem conta e com conta à parte). Chamar quando a conta já carregou. */
export function registrarVisita(logado: boolean) {
  if (!cloud || emDemo()) return
  const k = `mc-visita-${logado ? 'conta' : 'sem'}`, hoje = diaBrasil()
  if (!contarVisita(guardado(k), hoje)) return
  guardar(k, hoje)
  void cloud.contadores.visita().then(ler).catch(() => {})
}

/** Conta o cálculo da calculadora grátis quando o resultado fica parado; `chave` = valores do cálculo (null = sem resultado). */
export function useContarCalculo(chave: string | null) {
  useEffect(() => {
    const c = cloud
    if (!chave || !c || emDemo()) return
    const t = window.setTimeout(() => {
      let vistos: string[] = []
      try { vistos = JSON.parse(sessionStorage.getItem('mc-calculos') || '[]') } catch { /* começa vazio */ }
      if (vistos.includes(chave) || vistos.length >= MAX_CALCULOS_SESSAO) return
      try { sessionStorage.setItem('mc-calculos', JSON.stringify([...vistos, chave])) } catch { /* sem armazenamento */ }
      void c.contadores.calculo().then(() => { if (atual) { atual = { ...atual, calculos: atual.calculos + 1 }; avisar() } }).catch(() => {})
    }, ESPERA_CALCULO_MS)
    return () => window.clearTimeout(t)
  }, [chave])
}

/** Olhinho + número de acessos, no topo. Some até passar do mínimo. */
export function OlhoVisitas() {
  const c = useContador()
  if (!c || !mostrarPublico(c.visitas, MIN_VISITAS_PUBLICO)) return null
  return <span className="olhovisitas" title={`${numero(c.visitas, 0)} acessos`} aria-label={`${numero(c.visitas, 0)} acessos`}>{ICONES.olho}<span aria-hidden="true">{numero(c.visitas, 0)}</span></span>
}

/** "Já foram calculados X custos aqui", na calculadora grátis. Some até passar do mínimo. */
export function ContadorCalculos() {
  const c = useContador()
  if (!c || !mostrarPublico(c.calculos, MIN_CALCULOS_PUBLICO)) return null
  return <p className="note contcalc">{ICONES.check}<span>Já foram calculados <strong>{numero(c.calculos, 0)}</strong> custos nesta calculadora.</span></p>
}
