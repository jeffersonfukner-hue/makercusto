import { AJUDA } from './ajuda'
import { Fld } from './Campos'
import { useMemo } from 'react'
import { filamentLabel, type Filament } from './domain/filament'
import { vigencias } from './domain/consumo'
import type { UserPrinter } from './domain/printers'

/** Escolha de filamento cadastrado: o mesmo na Calculadora e no Produto. `onNovo` mostra o "+" de cadastro rápido. */
// O rolo cujo preço vale agora para a cor (o que está sendo gasto) aparece marcado.
export function EscolherFilamento({ value, onChange, filaments, onNovo, label = 'Filamento cadastrado' }: { value: string; onChange: (id: string) => void; filaments: Filament[]; onNovo?: () => void; label?: string }) {
  const vig = useMemo(() => vigencias(filaments), [filaments])
  return (
    <Fld label={label} info={AJUDA.filamentoCadastrado} plus={onNovo ? { label: 'Cadastrar novo filamento', onClick: onNovo } : undefined}>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Escolher da lista (opcional)</option>
        {filaments.map((x) => <option key={x.id} value={x.id}>{filamentLabel(x)}{vig.get(x.id) === 'agora' ? ' · vale agora' : ''}</option>)}
      </select>
    </Fld>
  )
}

/** Escolha de impressora cadastrada: a mesma na Calculadora e no Produto. */
export function EscolherImpressora({ value, onChange, printers, onNovo }: { value: string; onChange: (id: string) => void; printers: UserPrinter[]; onNovo?: () => void }) {
  return (
    <Fld label="Minha impressora" info={AJUDA.impressoraCadastrada} plus={onNovo ? { label: 'Cadastrar nova impressora', onClick: onNovo } : undefined}>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Escolher da lista (opcional)</option>
        {printers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
      </select>
    </Fld>
  )
}
