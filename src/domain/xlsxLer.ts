// Ler planilha .xlsx no navegador, sem biblioteca: ZIP (DecompressionStream "deflate-raw") e os XML da primeira aba.
// Devolve as linhas como listas de células (texto ou número), na ordem das colunas (A, B, C...).
export type CelLida = string | number | null

async function inflar(d: Uint8Array): Promise<Uint8Array> {
  const ds = new DecompressionStream('deflate-raw')
  const out = new Response(new Blob([d as BlobPart]).stream().pipeThrough(ds))
  return new Uint8Array(await out.arrayBuffer())
}

/** Arquivos de dentro do ZIP (lidos pelo diretório central, que tem os tamanhos certos). */
export async function lerZip(buf: Uint8Array): Promise<Map<string, Uint8Array>> {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
  let fim = -1
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 70000); i--) if (v.getUint32(i, true) === 0x06054b50) { fim = i; break }
  if (fim < 0) throw new Error('O arquivo não é uma planilha .xlsx válida.')
  const total = v.getUint16(fim + 10, true); let p = v.getUint32(fim + 16, true)
  const dec = new TextDecoder(); const out = new Map<string, Uint8Array>()
  for (let k = 0; k < total; k++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error('Planilha danificada (diretório do ZIP).')
    const metodo = v.getUint16(p + 10, true), tam = v.getUint32(p + 20, true)
    const nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), loc = v.getUint32(p + 42, true)
    const nome = dec.decode(buf.subarray(p + 46, p + 46 + nl))
    const ini = loc + 30 + v.getUint16(loc + 26, true) + v.getUint16(loc + 28, true)
    const dados = buf.subarray(ini, ini + tam)
    if (/^xl\/(sharedStrings|workbook)\.xml$|^xl\/worksheets\/sheet\d+\.xml$|^xl\/_rels\/workbook\.xml\.rels$/.test(nome)) out.set(nome, metodo === 0 ? dados : await inflar(dados))
    p += 46 + nl + xl + cl
  }
  return out
}

const desc = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&amp;/g, '&')
const textos = (xml: string) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => desc(m[1])).join('')
const colunaIdx = (ref: string) => { const l = ref.replace(/\d+/g, ''); let n = 0; for (const c of l) n = n * 26 + (c.charCodeAt(0) - 64); return n - 1 }

/** Linhas da primeira aba. */
export async function lerPlanilha(buf: Uint8Array): Promise<CelLida[][]> {
  const z = await lerZip(buf)
  const dec = new TextDecoder()
  const shared = z.has('xl/sharedStrings.xml') ? [...dec.decode(z.get('xl/sharedStrings.xml')).matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textos(m[1])) : []
  const nomeAba = [...z.keys()].filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort()[0]
  if (!nomeAba) throw new Error('A planilha não tem nenhuma aba.')
  const xml = dec.decode(z.get(nomeAba))
  const linhas: CelLida[][] = []
  for (const r of xml.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>/g)) {
    const num = Number(/\br="(\d+)"/.exec(r[1])?.[1] ?? linhas.length + 1) - 1
    const lin: CelLida[] = []
    for (const c of r[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const at = c[1]; const corpo = c[2] ?? ''
      const ref = /\br="([A-Z]+\d+)"/.exec(at)?.[1]; const t = /\bt="(\w+)"/.exec(at)?.[1]
      const vv = /<v>([\s\S]*?)<\/v>/.exec(corpo)?.[1]
      let val: CelLida = null
      if (t === 's' && vv !== undefined) val = shared[Number(vv)] ?? ''
      else if (t === 'inlineStr') val = textos(corpo)
      else if (t === 'str' || t === 'b' || t === 'e') val = vv !== undefined ? desc(vv) : null
      else if (vv !== undefined) val = Number(vv)
      lin[ref ? colunaIdx(ref) : lin.length] = val
    }
    linhas[num] = Array.from(lin, (x) => x ?? null)
  }
  return Array.from(linhas, (x) => x ?? [])
}
