import { useCallback, useEffect, useRef, useState } from 'react'
import { salvando } from './salvamento'

// Lista que vive na nuvem quando a pessoa está logada e no navegador quando não está.
// `localCount` mostra quantos itens ficaram só no navegador, e `importLocal` os envia para a nuvem.
export interface CloudApi<T, D> { list(): Promise<T[]>; save(d: D): Promise<void>; remove(id: string): Promise<void>; update?(id: string, t: T): Promise<void> }
export function useList<T extends { id: string }, D>(o: {
  read: () => T[]; write: (l: T[]) => void; user: string | null
  api: CloudApi<T, D> | null; addLocal: (l: T[], d: D, id: string) => T[]; toDraft: (t: T) => D
  nome?: string // o que é salvo, para o aviso de andamento (ex.: "produto")
}) {
  const oque = o.nome ?? 'registro'
  const [items, setItemsState] = useState<T[]>(o.read)
  // Lista mais recente, para várias gravações seguidas (ex.: adicionar 5 canais de uma vez) não usarem a lista antiga.
  const atual = useRef(items)
  const setItems = (l: T[]) => { atual.current = l; setItemsState(l) }
  const [local, setLocal] = useState<T[]>(o.read)
  const [msg, setMsg] = useState('')
  const online = !!(o.user && o.api)

  const reload = useCallback(async () => {
    if (!(o.user && o.api)) { setItems(o.read()); return }
    try { setItems(await o.api.list()); setMsg('') } catch (e) { setMsg((e as Error).message) }
  }, [o.user, o.api]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void reload(); setLocal(o.read()) }, [reload]) // eslint-disable-line react-hooks/exhaustive-deps

  // Recarrega a lista depois de gravar; falha aqui vira erro do salvamento (o registro pode ter ido, a lista não veio).
  const recarregar = async () => { if (!(o.user && o.api)) return; setItems(await o.api.list()); setMsg('') }
  const add = (d: D) => salvando(`Salvando ${oque}`, async (passo) => {
    if (online) {
      passo('Gravando na nuvem'); await o.api!.save(d)
      passo('Atualizando a lista'); await recarregar(); return
    }
    passo('Gravando neste aparelho')
    const next = o.addLocal(atual.current, d, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
    setItems(next); o.write(next)
  })
  // Aceita um id ou vários (ex.: todas as versões de um produto) e grava uma vez só.
  const remove = async (ids: string | string[]) => {
    const list = Array.isArray(ids) ? ids : [ids]
    try {
      await salvando(`Excluindo ${oque}`, async (passo) => {
        if (!online) { passo('Apagando neste aparelho'); const next = atual.current.filter((x) => !list.includes(x.id)); setItems(next); o.write(next); return }
        passo(list.length > 1 ? `Apagando ${list.length} na nuvem` : 'Apagando na nuvem'); for (const id of list) await o.api!.remove(id)
        passo('Atualizando a lista'); await recarregar()
      })
    } catch (e) { setMsg((e as Error).message) }
  }
  // Troca um item inteiro (ex.: nova quantidade em estoque).
  // `lancar`: devolve o erro para quem chamou (ex.: editar compra mostra o erro no formulário e para antes de mexer no resto).
  const update = async (next: T, opc: { lancar?: boolean } = {}) => {
    try {
      await salvando(`Salvando ${oque}`, async (passo) => {
        if (!online) { passo('Gravando neste aparelho'); const l = atual.current.map((x) => (x.id === next.id ? next : x)); setItems(l); o.write(l); return }
        passo('Gravando na nuvem'); await o.api!.update?.(next.id, next)
        passo('Atualizando a lista'); await recarregar()
      })
    } catch (e) { if (opc.lancar) throw e; setMsg((e as Error).message) }
  }
  const importLocal = async () => {
    if (!online) return
    let sent = 0
    try {
      for (const t of [...local].reverse()) { await o.api!.save(o.toDraft(t)); sent++ }
      o.write([]); setLocal([]); setMsg(`${sent} enviados para a nuvem.`)
    } catch (e) {
      const rest = local.slice(0, local.length - sent); o.write(rest); setLocal(rest); setMsg((e as Error).message)
    }
    await reload()
  }
  // Troca vários itens de uma vez (um só salvamento local, uma só recarga na nuvem).
  const updateMany = async (next: T[]) => {
    if (!next.length) return
    try {
      await salvando(`Salvando ${next.length > 1 ? `${next.length} itens` : oque}`, async (passo) => {
        if (!online) { passo('Gravando neste aparelho'); const l = atual.current.map((x) => next.find((n) => n.id === x.id) ?? x); setItems(l); o.write(l); return }
        passo('Gravando na nuvem'); for (const n of next) await o.api!.update?.(n.id, n)
        passo('Atualizando a lista'); await recarregar()
      })
    } catch (e) { setMsg((e as Error).message) }
  }
  return { items, msg, add, remove, update, updateMany, online, localCount: online ? local.length : 0, importLocal, setMsg }
}
