import { armazem } from './armazem'
import { useEffect, useState } from 'react'
import { MAX_REGISTROS, parseRegistros, type Registro } from './domain/consumo'

export type ApiRegistros = { list: () => Promise<Registro[]>; add: (r: Omit<Registro, 'id'>) => Promise<Registro>; remove: (id: string) => Promise<void>
  doMes?: (mes: string) => Promise<Registro[]> } | null
const CHAVE = 'makercusto:producoes'
const ler = () => { try { return parseRegistros(armazem.getItem(CHAVE)) } catch { return [] } }
const gravar = (l: Registro[]) => { try { armazem.setItem(CHAVE, JSON.stringify(l)) } catch { /* sem espaço: segue sem histórico */ } }
/** Erro de banco sem a tabela `producoes` (migração ainda não aplicada): o histórico continua no aparelho. */
export const SEM_TABELA = 'sem-tabela-producoes'

// Uma subida por vez (o modo de desenvolvimento do React roda o efeito duas vezes).
let subindo: Promise<void> | null = null
async function subirLocais(api: NonNullable<ApiRegistros>) {
  const fila = [...ler()].reverse() // mais antigo primeiro
  if (!fila.length) return
  gravar([])
  for (let i = 0; i < fila.length; i++) {
    const { id: _id, ...sem } = fila[i]
    try { await api.add(sem) } catch (e) { gravar(fila.slice(i).reverse()); throw e } // volta só o que não subiu
  }
}

/**
 * Histórico de produções. Com conta, fica na nuvem; sem conta (ou sem a tabela no banco), neste aparelho.
 * Ao entrar na conta, o que estava só no aparelho sobe sozinho para a nuvem (e sai do aparelho).
 */
export function useRegistros(api: ApiRegistros) {
  const [nuvem, setNuvem] = useState<NonNullable<ApiRegistros> | null>(null)
  const [regs, setRegs] = useState<Registro[]>(ler)
  const [erro, setErro] = useState('')
  useEffect(() => {
    setNuvem(null); setRegs(ler())
    if (!api) return
    let vivo = true
    ;(async () => {
      try {
        await api.list() // confere se a tabela existe antes de mexer no que está no aparelho
        subindo ??= subirLocais(api).finally(() => { subindo = null })
        await subindo
        const l = await api.list()
        if (vivo) { setNuvem(api); setRegs(l); setErro('') }
      } catch (e) {
        if (!vivo) return
        setRegs(ler()) // fica no aparelho
        if ((e as Error).message !== SEM_TABELA) setErro((e as Error).message)
      }
    })()
    return () => { vivo = false }
  }, [api])
  return {
    regs, erro, naNuvem: !!nuvem,
    async adicionar(r: Omit<Registro, 'id'>) {
      if (nuvem) { const novo = await nuvem.add(r); setRegs((l) => [novo, ...l].slice(0, MAX_REGISTROS)); return }
      const l = [{ ...r, id: String(Date.now()) }, ...regs].slice(0, MAX_REGISTROS); setRegs(l); gravar(l)
    },
    async remover(id: string) {
      if (nuvem) await nuvem.remove(id)
      const l = regs.filter((x) => x.id !== id); setRegs(l); if (!nuvem) gravar(l)
    },
  }
}
