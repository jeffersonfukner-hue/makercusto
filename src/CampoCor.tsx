// Campo de cor padrão do app: lista pronta (catálogo, não se altera) + cores da pessoa, com "+ Cadastrar" para criar.
// As cores da pessoa chegam por um pequeno armazém (o App avisa quando mudam), para qualquer tela usar sem repassar props.
import { useState, useSyncExternalStore } from 'react'
import { Combo, Label, QuickAdd } from './Campos'
import { COLORS, mergeOptions } from './domain/catalogo'

type Estado = { cores: string[]; addCor?: (nome: string) => Promise<void> }
let estado: Estado = { cores: [] }
const ouvintes = new Set<() => void>()
/** O App chama quando a lista de cores da pessoa muda. */
export function definirCores(cores: string[], addCor?: (nome: string) => Promise<void>) {
  if (cores.join("|") === estado.cores.join("|") && !!addCor === !!estado.addCor) return
  estado = { cores, addCor }
  ouvintes.forEach((f) => f())
}
const assinar = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f) } }
/** Catálogo + cores da pessoa, sem repetir, em ordem alfabética. */
export function useCores() {
  const e = useSyncExternalStore(assinar, () => estado, () => estado)
  return { opcoes: mergeOptions(COLORS, e.cores), addCor: e.addCor }
}

/** Combo de cor com cadastro rápido. `extras` entra no topo da lista (ex.: filamentos cadastrados na Calculadora). */
export function CampoCor({ id, value, onChange, label = 'Cor', info, missing, placeholder = 'Buscar: preto, azul, dual...', extras = [], onPick, semRotulo }: {
  id: string; value: string; onChange: (v: string) => void; label?: string; info?: string; missing?: boolean; placeholder?: string
  extras?: string[]; onPick?: (v: string) => void; semRotulo?: boolean
}) {
  const { opcoes, addCor } = useCores()
  const [novo, setNovo] = useState<string | null>(null)
  const todas = [...extras, ...opcoes.filter((o) => !extras.includes(o))]
  return (
    <div className="field">
      {!semRotulo && <Label htmlFor={id} info={info}>{label}</Label>}
      <Combo id={id} missing={missing} value={value} onChange={onPick ?? onChange} options={todas} placeholder={placeholder}
        onCreate={addCor ? (typed) => setNovo(typed) : undefined} />
      {novo !== null && addCor && <QuickAdd title="Nova cor" label="Nome da cor" placeholder="Ex.: Verde Musgo Silk" initial={novo}
        onSave={async (n) => { await addCor(n); onChange(n.trim()) }} onClose={() => setNovo(null)} />}
    </div>
  )
}
