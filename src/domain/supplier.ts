// Fornecedores: de onde vêm filamentos e insumos.
import { foldText, titleCase } from './texto'
import { checar, mensagens, type Falta } from './faltas'
import { dadosVazios, faltasDados, lerDados, normalizarDados, type DadosEmpresa } from './cadastro'
export interface Supplier { id: string; name: string; site: string; notes: string; dados: DadosEmpresa }
export const supplierVazio = (): SupplierDraft => ({ name: '', site: '', notes: '', dados: dadosVazios() })
export type SupplierDraft = Omit<Supplier, 'id'>
export const MAX_SUPPLIERS = 50

export function faltasSupplier(d: SupplierDraft): Falta[] {
  const l: Falta[] = []; const e = checar(l)
  e('name', !d.name.trim(), 'Dê um nome ao fornecedor.')
  e('name', d.name.trim().length > 60, 'Nome com até 60 letras.')
  e('site', d.site.length > 120, 'Site com até 120 letras.')
  e('notes', d.notes.length > 200, 'Observações com até 200 letras.')
  return [...l, ...faltasDados(d.dados)]
}
export const validateSupplier = (d: SupplierDraft): string[] => mensagens(faltasSupplier(d))

export function addSupplier(list: Supplier[], d: SupplierDraft, id: string): Supplier[] {
  const e = validateSupplier(d)
  if (e.length) throw new Error(e[0])
  if (list.length >= MAX_SUPPLIERS) throw new Error(`Limite de ${MAX_SUPPLIERS} fornecedores. Exclua algum.`)
  if (list.some((s) => foldText(s.name).trim() === foldText(d.name).trim())) throw new Error('Já existe um fornecedor com esse nome.')
  return ordenarSuppliers([...list, { id, ...normalizarSupplier(d) }])
}
export const normalizarSupplier = (d: SupplierDraft): SupplierDraft => ({ name: titleCase(d.name.trim()), site: d.site.trim(), notes: d.notes.trim(), dados: normalizarDados(d.dados) })
export const ordenarSuppliers = (l: Supplier[]) => [...l].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))

/** Fornecedor do aparelho ou da nuvem. Dado antigo, com "contato" em texto livre, vira o responsável. */
export function lerSupplier(x: any): Supplier | null {
  if (!x || typeof x.id !== 'string' || typeof x.name !== 'string' || typeof x.site !== 'string' || typeof x.notes !== 'string') return null
  const dados = x.dados ? lerDados(x.dados) : { ...dadosVazios(), responsavel: typeof x.contact === 'string' ? x.contact.slice(0, 60) : '' }
  const s: Supplier = { id: x.id, name: x.name, site: x.site, notes: x.notes, dados }
  return validateSupplier(s).length === 0 ? s : null
}

export function parseSuppliers(raw: string | null): Supplier[] {
  if (!raw) return []
  try { const d = JSON.parse(raw); return Array.isArray(d) ? d.map(lerSupplier).filter((s): s is Supplier => !!s).slice(0, MAX_SUPPLIERS) : [] } catch { return [] }
}
