// Leitura mínima de .zip no navegador, sem biblioteca: serve para o .gcode.3mf (projeto fatiado), que é um zip
// com Metadata/plate_N.gcode dentro. Só "guardado" (0) e "deflate" (8), que é o que os fatiadores usam.
export interface EntradaZip { nome: string; metodo: number; tamanho: number; dados: Uint8Array }

export function listarZip(buf: ArrayBuffer): EntradaZip[] {
  const v = new DataView(buf); const b = new Uint8Array(buf)
  let fim = -1
  for (let i = b.length - 22; i >= Math.max(0, b.length - 22 - 65535); i--) if (v.getUint32(i, true) === 0x06054b50) { fim = i; break }
  if (fim < 0) return []
  const total = v.getUint16(fim + 10, true)
  let p = v.getUint32(fim + 16, true)
  const dec = new TextDecoder()
  const out: EntradaZip[] = []
  for (let n = 0; n < total && v.getUint32(p, true) === 0x02014b50; n++) {
    const metodo = v.getUint16(p + 10, true); const comp = v.getUint32(p + 20, true); const tamanho = v.getUint32(p + 24, true)
    const ln = v.getUint16(p + 28, true); const le = v.getUint16(p + 30, true); const lc = v.getUint16(p + 32, true)
    const local = v.getUint32(p + 42, true)
    const nome = dec.decode(b.subarray(p + 46, p + 46 + ln))
    const ini = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true)
    out.push({ nome, metodo, tamanho, dados: b.subarray(ini, ini + comp) })
    p += 46 + ln + le + lc
  }
  return out
}

export async function textoDaEntrada(e: EntradaZip): Promise<string> {
  if (e.metodo === 0) return new TextDecoder().decode(e.dados)
  if (e.metodo !== 8) throw new Error(`Compressão ${e.metodo} não suportada`)
  const s = new Blob([e.dados as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  return new Response(s).text()
}

// Placas fatiadas dentro do .gcode.3mf, em ordem (plate_1, plate_2...).
export const placasDoZip = (l: EntradaZip[]) =>
  l.filter((e) => /(^|\/)plate_\d+\.gcode$/i.test(e.nome)).sort((a, b) => Number(/plate_(\d+)/i.exec(a.nome)![1]) - Number(/plate_(\d+)/i.exec(b.nome)![1]))
