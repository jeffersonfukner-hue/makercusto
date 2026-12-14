// Classificar a linha do extrato (12/12/2026, pedido do dono): junta o que o banco escreveu (forma, quem, CPF/CNPJ)
// com o que já existe no sistema: cliente ou fornecedor com o mesmo CPF/CNPJ ou nome, e a categoria usada da última vez
// com essa mesma pessoa. A pessoa confere e salva ("preencher e eu confirmo").
import type { Cliente } from '../clientes'
import type { Lancamento } from '../financeiro'
import type { Supplier } from '../supplier'
import { foldText } from '../texto'
import { lerDescricao, type FormaMov } from './lerDescricao'

export interface Classificacao { forma: FormaMov; contraparte: string; documento: string; clienteId: string; fornecedorId: string; categoria: string; deOnde: string }

const dig = (s: string) => s.replace(/\D/g, '')
const mesmoNome = (a: string, b: string) => !!a.trim() && foldText(a.trim()) === foldText(b.trim())

export function classificarLinha(descricao: string, entrada: boolean, lancs: Lancamento[], clientes: Cliente[], fornecedores: Supplier[]): Classificacao {
  const lido = lerDescricao(descricao)
  const doc = lido.documento
  const cliente = clientes.find((c) => (doc && dig(c.documento) === doc) || mesmoNome(c.nome, lido.contraparte))
  const fornecedor = fornecedores.find((f) => (doc && dig(f.dados.documento) === doc) || mesmoNome(f.name, lido.contraparte))
  const ent = (l: Lancamento) => l.tipo === 'receita' || l.tipo === 'aporte'
  const anterior = lido.contraparte || doc ? [...lancs].filter((l) => ent(l) === entrada && l.categoria && l.categoria !== 'A classificar'
    && ((doc && l.documento === doc) || mesmoNome(l.contraparte ?? '', lido.contraparte)))
    .sort((a, b) => b.data.localeCompare(a.data))[0] : undefined
  return {
    ...lido,
    clienteId: entrada ? cliente?.id ?? '' : '', fornecedorId: entrada ? '' : fornecedor?.id ?? '',
    categoria: anterior?.categoria ?? '',
    deOnde: anterior ? `como da última vez com ${lido.contraparte || 'este CPF/CNPJ'}` : '',
  }
}

/** Movimentos antigos sem forma, quem e CPF/CNPJ: o que dá para completar lendo a descrição guardada. Não muda categoria nem valor. */
export function completarPeloBanco(lancs: Lancamento[], clientes: Cliente[], fornecedores: Supplier[]): { antes: Lancamento; depois: Lancamento }[] {
  return lancs.flatMap((l) => {
    if ((l.tipo !== 'receita' && l.tipo !== 'despesa') || l.forma || l.contraparte || l.documento || !l.descricao.trim()) return []
    const k = classificarLinha(l.descricao, l.tipo === 'receita', [], clientes, fornecedores)
    if (!k.forma && !k.documento) return [] // sem sinal de texto de banco (Pix, TED, boleto, CNPJ...): pode ser descrição digitada, não mexe
    return [{ antes: l, depois: { ...l, forma: k.forma, contraparte: k.contraparte, documento: k.documento, clienteId: l.clienteId || k.clienteId, fornecedorId: l.fornecedorId || k.fornecedorId } }]
  })
}
