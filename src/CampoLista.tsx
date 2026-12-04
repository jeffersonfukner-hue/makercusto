// Campos de lista padrão do app (docs/PADROES.md): cor, marca, fornecedor, tipo de filamento, categorias e insumo.
// Cada um é UMA lista: a pronta do app (não se altera) + a da pessoa (uma tabela só), com "+ Cadastrar" para criar na hora.
// As listas da pessoa chegam por um pequeno armazém (o App avisa quando mudam), para qualquer tela usar sem repassar props.
import { useState, useSyncExternalStore } from 'react'
import { Combo, Label, QuickAdd } from './Campos'
import { BRANDS, COLORS, mergeOptions } from './domain/catalogo'
import { MATERIALS } from './domain/filament'
import { CATEGORIAS } from './domain/financeiro'
import { CATEGORIAS_ESTOQUE } from './domain/supply'
import { foldText, titleCase } from './domain/texto'

export type TipoLista = 'cor' | 'marca' | 'fornecedor' | 'material' | 'categoriaEstoque' | 'categoriaDespesa' | 'insumo'
type Lista = { nomes: string[]; add?: (nome: string) => Promise<void> }
const PRONTAS: Record<TipoLista, readonly string[]> = {
  cor: COLORS, marca: BRANDS, fornecedor: [], material: MATERIALS, categoriaEstoque: CATEGORIAS_ESTOQUE, categoriaDespesa: CATEGORIAS, insumo: [],
}
const TEXTOS: Record<TipoLista, { rotulo: string; titulo: string; label: string; ex: string; busca: string }> = {
  cor: { rotulo: 'Cor', titulo: 'Nova cor', label: 'Nome da cor', ex: 'Ex.: Verde Musgo Silk', busca: 'Buscar: preto, azul, dual...' },
  marca: { rotulo: 'Marca', titulo: 'Nova marca', label: 'Nome da marca', ex: 'Ex.: Voolt3D', busca: 'Buscar ou digitar a marca' },
  fornecedor: { rotulo: 'Fornecedor', titulo: 'Novo fornecedor', label: 'Nome do fornecedor', ex: 'Ex.: Masterprint', busca: 'Buscar ou digitar' },
  material: { rotulo: 'Tipo de filamento', titulo: 'Novo tipo de filamento', label: 'Tipo', ex: 'Ex.: PETG-CF', busca: 'PLA, PETG, ABS...' },
  categoriaEstoque: { rotulo: 'Categoria', titulo: 'Nova categoria', label: 'Nome da categoria', ex: 'Ex.: Canecas', busca: 'Buscar ou digitar' },
  categoriaDespesa: { rotulo: 'Categoria', titulo: 'Nova categoria', label: 'Nome da categoria', ex: 'Ex.: Embalagem', busca: 'Buscar ou digitar' },
  insumo: { rotulo: 'Insumo', titulo: 'Novo insumo', label: 'Nome do insumo', ex: 'Ex.: Argola de chaveiro', busca: 'Buscar no estoque ou digitar' },
}

const vazio = (): Record<TipoLista, Lista> => ({ cor: { nomes: [] }, marca: { nomes: [] }, fornecedor: { nomes: [] }, material: { nomes: [] }, categoriaEstoque: { nomes: [] }, categoriaDespesa: { nomes: [] }, insumo: { nomes: [] } })
let estado = vazio()
const ouvintes = new Set<() => void>()
/** O App chama quando uma lista da pessoa muda. */
export function definirLista(tipo: TipoLista, nomes: string[], add?: (nome: string) => Promise<void>) {
  const a = estado[tipo]
  if (nomes.join('|') === a.nomes.join('|') && !!add === !!a.add) return
  estado = { ...estado, [tipo]: { nomes, add } }
  ouvintes.forEach((f) => f())
}
const assinar = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f) } }

// Listas que nascem do uso (categorias, insumos): não têm tabela própria. A lista da pessoa é o que ela já salvou
// nos registros; o "+" guarda o nome novo só até ela salvar o registro, aí ele passa a vir dos dados.
const bases: Partial<Record<TipoLista, string[]>> = {}
const novos: Partial<Record<TipoLista, string[]>> = {}
/** O App chama com os nomes já usados nos registros (ex.: categorias dos itens do estoque). */
export function definirListaDoUso(tipo: TipoLista, usados: string[]) {
  bases[tipo] = usados
  const extra = (novos[tipo] ?? []).filter((n) => !usados.some((u) => foldText(u) === foldText(n)))
  definirLista(tipo, [...usados.filter((u) => u.trim()), ...extra], async (nome) => { novos[tipo] = [...(novos[tipo] ?? []), nome]; definirListaDoUso(tipo, bases[tipo] ?? []) })
}
/** Lista pronta + a da pessoa, sem repetir, em ordem alfabética (tipo de filamento: os do app primeiro). */
export function useLista(tipo: TipoLista) {
  const e = useSyncExternalStore(assinar, () => estado, () => estado)[tipo]
  const opcoes = tipo === 'material' ? [...PRONTAS.material, ...e.nomes.filter((n) => !PRONTAS.material.some((m) => m.toLowerCase() === n.toLowerCase()))]
    : mergeOptions([...PRONTAS[tipo]], e.nomes)
  return { opcoes, add: e.add }
}

/** Combo de lista com cadastro rápido. `extras` entra no topo (ex.: filamentos cadastrados na Calculadora). */
export function CampoLista({ tipo, id, value, onChange, label, info, missing, placeholder, extras = [], onPick, opcional }: {
  tipo: TipoLista; id: string; value: string; onChange: (v: string) => void; label?: string; info?: string; missing?: boolean; placeholder?: string
  extras?: string[]; onPick?: (v: string) => void; opcional?: boolean
}) {
  const { opcoes, add } = useLista(tipo)
  const tx = TEXTOS[tipo]
  const [novo, setNovo] = useState<string | null>(null)
  const todas = [...extras, ...opcoes.filter((o) => !extras.includes(o))]
  return (
    <div className="field">
      <Label htmlFor={id} info={info} plus={add ? { label: `Cadastrar: ${tx.rotulo.toLowerCase()}`, onClick: () => setNovo(value) } : undefined}>
        {label ?? tx.rotulo}{opcional ? ' (opcional)' : ''}
      </Label>
      <Combo id={id} missing={missing} value={value} onChange={onPick ?? onChange} options={todas} placeholder={placeholder ?? tx.busca}
        onCreate={add ? (typed) => setNovo(typed) : undefined} />
      {novo !== null && add && <QuickAdd title={tx.titulo} label={tx.label} placeholder={tx.ex} initial={novo}
        onSave={async (n) => {
          // Mesmo jeito de gravar das listas: nomes com inicial maiúscula (tipo de filamento fica como digitado: PLA+, PETG-CF).
          const nome = tipo === 'material' ? n.trim() : titleCase(n.trim())
          const ja = todas.find((o) => foldText(o) === foldText(nome))
          if (!ja) await add(nome)
          onChange(ja ?? nome)
        }} onClose={() => setNovo(null)} />}
    </div>
  )
}
