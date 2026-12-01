// Endereço completo (clientes e lojas). Um bloco só, usado em todos os cadastros. Todos os campos são opcionais,
// mas o que for preenchido precisa estar certo (CEP com 8 números, UF da lista).
import { checar, type Falta } from './faltas'
import { titleCase } from './texto'

export interface Endereco { cep: string; rua: string; numero: string; complemento: string; bairro: string; cidade: string; uf: string }
export const enderecoVazio = (): Endereco => ({ cep: '', rua: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '' })
export const CAMPOS_ENDERECO = ['cep', 'rua', 'numero', 'complemento', 'bairro', 'cidade', 'uf'] as const

export const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'] as const
const LIMITE: Record<keyof Endereco, number> = { cep: 9, rua: 120, numero: 10, complemento: 60, bairro: 60, cidade: 60, uf: 2 }

const so = (s: string) => s.replace(/\D/g, '')
/** CEP com máscara 00000-000 (aceita digitado com ou sem traço). */
export const formatarCep = (s: string) => { const d = so(s).slice(0, 8); return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d }

/** O que está errado no endereço; `prefixo` separa os campos quando há mais de um bloco na tela. */
export function faltasEndereco(e: Endereco, prefixo = 'end'): Falta[] {
  const l: Falta[] = []; const f = checar(l)
  const c = (k: keyof Endereco) => `${prefixo}-${k}`
  f(c('cep'), !!e.cep.trim() && so(e.cep).length !== 8, 'CEP com 8 números (ex.: 86400-000).')
  f(c('uf'), !!e.uf.trim() && !(UFS as readonly string[]).includes(e.uf.trim().toUpperCase()), 'Escolha o estado (UF) da lista.')
  for (const k of CAMPOS_ENDERECO) if (k !== 'cep' && k !== 'uf') f(c(k), e[k].trim().length > LIMITE[k], `${ROTULO[k]} com até ${LIMITE[k]} caracteres.`)
  return l
}
const ROTULO: Record<keyof Endereco, string> = { cep: 'CEP', rua: 'Rua', numero: 'Número', complemento: 'Complemento', bairro: 'Bairro', cidade: 'Cidade', uf: 'UF' }

export const normalizarEndereco = (e: Endereco): Endereco => ({
  cep: formatarCep(e.cep), rua: titleCase(e.rua.trim()), numero: e.numero.trim(), complemento: e.complemento.trim(),
  bairro: titleCase(e.bairro.trim()), cidade: titleCase(e.cidade.trim()), uf: e.uf.trim().toUpperCase(),
})

/** Lê um endereço de qualquer objeto (dado antigo, nuvem): o que faltar vira vazio. */
export function lerEndereco(x: unknown): Endereco {
  const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>
  const e = enderecoVazio()
  for (const k of CAMPOS_ENDERECO) if (typeof o[k] === 'string') e[k] = (o[k] as string).slice(0, LIMITE[k] + 2)
  return e
}

export const temEndereco = (e: Endereco) => CAMPOS_ENDERECO.some((k) => e[k].trim() !== '')

/** Uma linha: "Rua X, 123, apto 2 · Centro · Jacarezinho/PR · 86400-000". */
export function resumoEndereco(e: Endereco): string {
  const rua = [e.rua, e.numero, e.complemento].filter((x) => x.trim()).join(', ')
  const cidade = [e.cidade, e.uf].filter((x) => x.trim()).join('/')
  return [rua, e.bairro.trim(), cidade, e.cep.trim()].filter(Boolean).join(' · ')
}

/** Link do endereço no mapa (Google Maps), quando há rua ou cidade. */
export function linkMapa(e: Endereco): string | null {
  if (!e.rua.trim() && !e.cidade.trim()) return null
  const q = [e.rua, e.numero, e.bairro, e.cidade, e.uf, e.cep].filter((x) => x.trim()).join(', ')
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
}

/** Resposta do ViaCEP (viacep.com.br/ws/CEP/json/) para o endereço. Nulo se o CEP não existe. */
export function deViaCep(r: unknown): Partial<Endereco> | null {
  const o = (r && typeof r === 'object' ? r : null) as Record<string, unknown> | null
  if (!o || o.erro) return null
  const s = (k: string) => (typeof o[k] === 'string' ? (o[k] as string) : '')
  return { rua: s('logradouro'), bairro: s('bairro'), cidade: s('localidade'), uf: s('uf') }
}
