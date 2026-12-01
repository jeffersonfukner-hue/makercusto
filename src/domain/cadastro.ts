// Dados de empresa (fornecedor e loja): CNPJ, responsável, telefone, e-mail e endereço completo. Um bloco só para os dois.
import { checar, type Falta } from './faltas'
import { enderecoVazio, faltasEndereco, lerEndereco, normalizarEndereco, temEndereco, type Endereco } from './endereco'
import { erroDocumento, formatarDocumento, soDigitos } from './documento'
import { titleCase } from './texto'

export interface DadosEmpresa { documento: string; responsavel: string; telefone: string; email: string; endereco: Endereco }
export const dadosVazios = (): DadosEmpresa => ({ documento: '', responsavel: '', telefone: '', email: '', endereco: enderecoVazio() })

export const emailOk = (s: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s)

/** Telefone e e-mail: o mesmo teste em clientes, fornecedores e lojas. Campos sem prefixo (`telefone`, `email`). */
export function faltasContato(telefone: string, email: string): Falta[] {
  const l: Falta[] = []; const e = checar(l)
  e('telefone', telefone.trim().length > 30, 'Telefone com até 30 caracteres.')
  e('telefone', !!telefone.trim() && soDigitos(telefone).length < 8, 'Telefone incompleto: confira o número.')
  e('email', email.trim().length > 120 || (!!email.trim() && !emailOk(email.trim())), 'E-mail inválido.')
  return l
}

/** O que está errado nos dados da empresa. Campos: documento, responsavel, telefone, email, end-cep... */
export function faltasDados(d: DadosEmpresa): Falta[] {
  const l: Falta[] = []; const e = checar(l)
  const doc = erroDocumento(d.documento, 'cpf-cnpj')
  e('documento', !!doc, doc ?? '')
  e('responsavel', d.responsavel.trim().length > 60, 'Responsável com até 60 letras.')
  return [...l, ...faltasContato(d.telefone, d.email), ...faltasEndereco(d.endereco)]
}

export const normalizarDados = (d: DadosEmpresa): DadosEmpresa => ({
  documento: soDigitos(d.documento) ? formatarDocumento(d.documento) : '', responsavel: titleCase(d.responsavel.trim()),
  telefone: d.telefone.trim(), email: d.email.trim().toLowerCase(), endereco: normalizarEndereco(d.endereco),
})

/** Lê de qualquer objeto (nuvem, aparelho, dado antigo): o que faltar vira vazio. */
export function lerDados(x: unknown): DadosEmpresa {
  const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>
  const s = (k: string, max: number) => (typeof o[k] === 'string' ? (o[k] as string).slice(0, max) : '')
  return { documento: s('documento', 18), responsavel: s('responsavel', 62), telefone: s('telefone', 32), email: s('email', 122), endereco: lerEndereco(o.endereco) }
}

export const temDados = (d: DadosEmpresa) => !!(d.documento.trim() || d.responsavel.trim() || d.telefone.trim() || d.email.trim() || temEndereco(d.endereco))
