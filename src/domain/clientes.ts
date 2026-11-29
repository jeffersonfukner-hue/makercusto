// Clientes: quem compra. Só o necessário para atender e entregar (nome e contato), sem dado sensível.
import { checar, mensagens, type Falta } from './faltas'
import { foldText, titleCase } from './texto'

export interface Cliente { id: string; nome: string; telefone: string; email: string; cidade: string; obs: string }
export type ClienteDraft = Omit<Cliente, 'id'>
export const MAX_CLIENTES = 500
export const clienteVazio = (): ClienteDraft => ({ nome: '', telefone: '', email: '', cidade: '', obs: '' })

const emailOk = (s: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s)
export function faltasCliente(d: ClienteDraft): Falta[] {
  const l: Falta[] = []; const e = checar(l)
  e('nome', !d.nome.trim(), 'Dê o nome do cliente.')
  e('nome', d.nome.trim().length > 60, 'Nome com até 60 letras.')
  e('telefone', d.telefone.trim().length > 30, 'Telefone com até 30 caracteres.')
  e('telefone', !!d.telefone.trim() && digitos(d.telefone).length < 8, 'Telefone incompleto: confira o número.')
  e('email', d.email.trim().length > 120 || (!!d.email.trim() && !emailOk(d.email.trim())), 'E-mail inválido.')
  e('cidade', d.cidade.trim().length > 60, 'Cidade com até 60 letras.')
  e('obs', d.obs.length > 300, 'Observações com até 300 letras.')
  return l
}
export const validarCliente = (d: ClienteDraft) => mensagens(faltasCliente(d))

export const normalizarCliente = (d: ClienteDraft): ClienteDraft => ({
  nome: titleCase(d.nome.trim()), telefone: d.telefone.trim(), email: d.email.trim().toLowerCase(), cidade: titleCase(d.cidade.trim()), obs: d.obs.trim(),
})

export const ordenarClientes = (l: Cliente[]) => [...l].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))

export function addCliente(l: Cliente[], d: ClienteDraft, id: string): Cliente[] {
  const e = validarCliente(d)
  if (e.length) throw new Error(e[0])
  if (l.length >= MAX_CLIENTES) throw new Error(`Limite de ${MAX_CLIENTES} clientes. Exclua algum.`)
  const n = normalizarCliente(d)
  if (l.some((c) => foldText(c.nome) === foldText(n.nome) && digitos(c.telefone) === digitos(n.telefone))) throw new Error('Esse cliente já está cadastrado.')
  return ordenarClientes([...l, { id, ...n }])
}

export const digitos = (s: string) => s.replace(/\D/g, '')
// Link do WhatsApp: número brasileiro sem o 55 ganha o 55. Sem número válido, nada.
export function linkWhatsApp(tel: string): string | null {
  let d = digitos(tel)
  if (d.length < 10) return null
  if (d.length <= 11) d = `55${d}`
  return `https://wa.me/${d}`
}

const ehCliente = (x: any): x is Cliente => !!x && typeof x.id === 'string' && ['nome', 'telefone', 'email', 'cidade', 'obs'].every((k) => typeof x[k] === 'string') && validarCliente(x).length === 0
export function parseClientes(raw: string | null): Cliente[] {
  try { const d = JSON.parse(raw ?? '[]'); return Array.isArray(d) ? ordenarClientes(d.filter(ehCliente)).slice(0, MAX_CLIENTES) : [] } catch { return [] }
}
