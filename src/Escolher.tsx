import { AJUDA } from './ajuda'
import { Fld } from './Campos'
import { filamentLabel, type Filament } from './domain/filament'
import type { UserPrinter } from './domain/printers'

/** Escolha de filamento cadastrado: o mesmo na Calculadora e no Produto. `onNovo` mostra o "+" de cadastro rápido. */
export function EscolherFilamento({ value, onChange, filaments, onNovo }: { value: string; onChange: (id: string) => void; filaments: Filament[]; onNovo?: () => void }) {
  return (
    <Fld label="Filamento cadastrado" info={AJUDA.filamentoCadastrado} plus={onNovo ? { label: 'Cadastrar novo filamento', onClick: onNovo } : undefined}>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Digitar o preço</option>
        {filaments.map((x) => <option key={x.id} value={x.id}>{filamentLabel(x)}</option>)}
      </select>
    </Fld>
  )
}

/** Escolha de impressora cadastrada: a mesma na Calculadora e no Produto. */
export function EscolherImpressora({ value, onChange, printers, onNovo }: { value: string; onChange: (id: string) => void; printers: UserPrinter[]; onNovo?: () => void }) {
  return (
    <Fld label="Minha impressora" info={AJUDA.impressoraCadastrada} plus={onNovo ? { label: 'Cadastrar nova impressora', onClick: onNovo } : undefined}>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Digitar abaixo</option>
        {printers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
      </select>
    </Fld>
  )
}
