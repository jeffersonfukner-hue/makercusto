// Campo de cor padrão: é o CampoLista de cor (src/CampoLista.tsx). Mantido para as telas que já o usam.
import { CampoLista } from './CampoLista'

export function CampoCor(p: { id: string; value: string; onChange: (v: string) => void; label?: string; info?: string; missing?: boolean; placeholder?: string; extras?: string[]; onPick?: (v: string) => void; opcional?: boolean }) {
  return <CampoLista tipo="cor" {...p} />
}
