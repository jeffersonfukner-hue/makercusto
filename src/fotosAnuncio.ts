// Fotos dos anúncios (27/12/2026). A foto é reduzida no próprio aparelho antes de subir, para caber no plano gratuito.
// Com conta: Storage (cloud.fotosAnuncio). Na demonstração: a imagem fica na memória (data:).
import { useEffect, useRef, useState } from 'react'
import { fundoBranco, tamanhoFoto, type ImagemAnuncio } from './domain/anuncios'

export interface FotosApi { enviar(foto: Blob): Promise<string>; baixar(id: string): Promise<Blob>; remover(id: string): Promise<void> }

const PESO_MAXIMO = 400_000 // bytes; o Storage recusa acima de 600 KB

export const fotosLocais: FotosApi = {
  enviar: (foto) => new Promise((ok, erro) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => erro(new Error('Não foi possível ler a foto.')); r.readAsDataURL(foto) }),
  baixar: async (id) => (await fetch(id)).blob(),
  remover: async () => {},
}

/** Reduz, passa para JPG (fundo transparente vira branco) e lê se o fundo é branco. */
export async function prepararFoto(arquivo: File): Promise<{ foto: Blob; dados: Omit<ImagemAnuncio, 'id'> }> {
  let bmp: ImageBitmap
  try { bmp = await createImageBitmap(arquivo) } catch { throw new Error(`Não consegui abrir "${arquivo.name}". Use uma foto JPG, PNG ou WebP.`) }
  const { l, a } = tamanhoFoto(bmp.width, bmp.height)
  const tela = document.createElement('canvas'); tela.width = l; tela.height = a
  const c = tela.getContext('2d', { willReadFrequently: true })!
  c.fillStyle = '#fff'; c.fillRect(0, 0, l, a); c.imageSmoothingQuality = 'high'; c.drawImage(bmp, 0, 0, l, a); bmp.close()
  const branco = fundoBranco(c.getImageData(0, 0, l, a).data, l, a)
  let foto: Blob | null = null
  for (const q of [0.86, 0.76, 0.64, 0.5]) { foto = await new Promise<Blob | null>((ok) => tela.toBlob(ok, 'image/jpeg', q)); if (foto && foto.size <= PESO_MAXIMO) break }
  if (!foto) throw new Error(`Não consegui preparar "${arquivo.name}".`)
  return { foto, dados: { l, a, branco } }
}

export interface FotoPronta { url: string; blob: Blob }
/** Baixa as fotos uma vez e guarda enquanto a tela está aberta: a prévia e o "Baixar fotos" usam as mesmas. */
export function useFotos(ids: string[], api: FotosApi) {
  const guardadas = useRef(new Map<string, FotoPronta>())
  const [, atualizar] = useState(0)
  const [falhou, setFalhou] = useState(false)
  const chave = ids.join('|')
  useEffect(() => {
    let vivo = true
    const faltam = ids.filter((id) => !guardadas.current.has(id))
    if (!faltam.length) { setFalhou(false); return }
    void Promise.allSettled(faltam.map(async (id) => {
      const blob = await api.baixar(id)
      if (!vivo || guardadas.current.has(id)) return
      guardadas.current.set(id, { blob, url: URL.createObjectURL(blob) }); atualizar((n) => n + 1)
    })).then((r) => { if (vivo) setFalhou(r.some((x) => x.status === 'rejected')) })
    return () => { vivo = false }
  }, [chave, api]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const m = guardadas.current; return () => { m.forEach((f) => URL.revokeObjectURL(f.url)); m.clear() } }, [])
  return { foto: (id: string | undefined) => (id ? guardadas.current.get(id) : undefined), falhou }
}
