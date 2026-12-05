// Mesma pessoa ou empresa como cliente e fornecedor (05/12/2026, opção A do dono): sem tabela nova.
// "Também é fornecedor" copia os dados do cliente para um fornecedor novo (e o contrário). O par é achado pelo documento
// (mesmos números) ou, sem documento nos dois, pelo nome.
import { dadosVazios } from './cadastro'
import { clienteVazio, type Cliente, type ClienteDraft } from './clientes'
import { soDigitos } from './documento'
import { enderecoVazio } from './endereco'
import { supplierVazio, type Supplier, type SupplierDraft } from './supplier'
import { foldText } from './texto'

/** Tela que abre um cadastro ao chegar: "fornecedor:Nome" ou "cliente:Nome". */
export const ABRIR_CADASTRO = 'makercusto:abrir-cadastro'

const mesmo = (docA: string, nomeA: string, docB: string, nomeB: string) => {
  const a = soDigitos(docA), b = soDigitos(docB)
  if (a && b) return a === b
  return !!nomeA.trim() && foldText(nomeA.trim()) === foldText(nomeB.trim())
}
export const fornecedorDoCliente = (c: Cliente, l: Supplier[]) => l.find((s) => mesmo(c.documento, c.nome, s.dados.documento, s.name))
export const clienteDoFornecedor = (s: Supplier, l: Cliente[]) => l.find((c) => mesmo(c.documento, c.nome, s.dados.documento, s.name))

export const fornecedorDe = (c: Cliente): SupplierDraft => ({ ...supplierVazio(), name: c.nome, notes: c.obs.slice(0, 200),
  dados: { ...dadosVazios(), documento: c.documento, telefone: c.telefone, email: c.email, endereco: { ...enderecoVazio(), ...c.endereco } } })
export const clienteDe = (s: Supplier): ClienteDraft => ({ ...clienteVazio(), nome: s.name, obs: s.notes, documento: s.dados.documento, telefone: s.dados.telefone,
  email: s.dados.email, endereco: { ...enderecoVazio(), ...s.dados.endereco } })
