// Clientes: quem compra. Só o necessário para atender e entregar (nome, contato e endereço), sem dado sensível.
import { checar, mensagens, type Falta } from './faltas'
import { enderecoVazio, faltasEndereco, lerEndereco, normalizarEndereco, type Endereco } from './endereco'
import { foldText, titleCase } from './texto'
import { erroDocumento, formatarDocumento, soDigitos } from './documento'
import { faltasContato } from './cadastro'

export interface Cliente { id: string; nome: string; telefone: string; email: string; documento: string; endereco: Endereco; obs: string }
export type ClienteDraft = Omit<Cliente, 'id'>
export const MAX_CLIENTES = 500
export const clienteVazio = (): ClienteDraft => ({ nome: '', telefone: '', email: '', documento: '', endereco: enderecoVazio(), obs: '' })

export function faltasCliente(d: ClienteDraft): Falta[] {
  const l: Falta[] = []; const e = checar(l)
  e('nome', !d.nome.trim(), 'Dê o nome do cliente.')
  e('nome', d.nome.trim().length > 60, 'Nome com até 60 letras.')
  const doc = erroDocumento(d.documento, 'cpf-cnpj')
  e('documento', !!doc, doc ?? '')
  e('obs', d.obs.length > 300, 'Observações com até 300 letras.')
  return [...l, ...faltasContato(d.telefone, d.email), ...faltasEndereco(d.endereco)]
}
export const validarCliente = (d: ClienteDraft) => mensagens(faltasCliente(d))

export const normalizarCliente = (d: ClienteDraft): ClienteDraft => ({
  nome: titleCase(d.nome.trim()), telefone: d.telefone.trim(), email: d.email.trim().toLowerCase(), documento: soDigitos(d.documento) ? formatarDocumento(d.documento) : '', endereco: normalizarEndereco(d.endereco), obs: d.obs.trim(),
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

/** Cliente vindo do aparelho ou da nuvem. Dado antigo, com só a cidade, ganha o endereço com a cidade. */
export function lerCliente(x: any): Cliente | null {
  if (!x || typeof x.id !== 'string' || !['nome', 'telefone', 'email', 'obs'].every((k) => typeof x[k] === 'string')) return null
  const endereco = x.endereco ? lerEndereco(x.endereco) : { ...enderecoVazio(), cidade: typeof x.cidade === 'string' ? x.cidade : '' }
  const c: Cliente = { id: x.id, nome: x.nome, telefone: x.telefone, email: x.email, documento: typeof x.documento === 'string' ? x.documento : '', endereco, obs: x.obs }
  return validarCliente(c).length === 0 ? c : null
}
export function parseClientes(raw: string | null): Cliente[] {
  try { const d = JSON.parse(raw ?? '[]'); return Array.isArray(d) ? ordenarClientes(d.map(lerCliente).filter((c): c is Cliente => !!c)).slice(0, MAX_CLIENTES) : [] } catch { return [] }
}
