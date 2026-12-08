// Configurações do sistema que o dono muda na área administrativa (WhatsApp do suporte, aviso para todos, ativação).
// Lidas uma vez por abertura do app; sem nuvem (ou se falhar), valem os padrões.
import { useEffect, useState } from 'react'
import { CONFIG_PADRAO, configDe, type ConfigSistema } from './domain/admin'
import { cloud } from './supabase'

let atual: ConfigSistema = CONFIG_PADRAO
let carregando: Promise<void> | null = null
const ouvintes = new Set<(c: ConfigSistema) => void>()

export function recarregarConfig(): Promise<void> {
  if (!cloud) return Promise.resolve()
  carregando = cloud.admin.config().then((l) => { atual = configDe(l); ouvintes.forEach((f) => f(atual)) }).catch(() => {})
  return carregando
}
export const configAtual = () => atual

export function useConfigSistema(): ConfigSistema {
  const [c, setC] = useState(atual)
  useEffect(() => {
    ouvintes.add(setC)
    if (!carregando) void recarregarConfig()
    return () => { ouvintes.delete(setC) }
  }, [])
  return c
}
