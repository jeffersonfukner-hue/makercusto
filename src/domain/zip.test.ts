import { describe, expect, it } from 'vitest'
import { listarZip, placasDoZip, textoDaEntrada } from './zip'

// Monta um zip simples (sem zip64) com entradas guardadas ou comprimidas, como os fatiadores fazem.
const deflate = async (raw: Uint8Array) => new Uint8Array(await new Response(new Blob([raw as BlobPart]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())
async function zip(arqs: { nome: string; texto: string; deflate?: boolean }[]): Promise<ArrayBuffer> {
  const enc = new TextEncoder(); const partes: Uint8Array[] = []; const central: Uint8Array[] = []; let off = 0
  for (const a of arqs) {
    const nome = enc.encode(a.nome); const raw = enc.encode(a.texto); const dados = a.deflate ? await deflate(raw) : raw
    const h = new DataView(new ArrayBuffer(30))
    h.setUint32(0, 0x04034b50, true); h.setUint16(8, a.deflate ? 8 : 0, true); h.setUint32(18, dados.length, true); h.setUint32(22, raw.length, true); h.setUint16(26, nome.length, true)
    partes.push(new Uint8Array(h.buffer), nome, dados)
    const c = new DataView(new ArrayBuffer(46))
    c.setUint32(0, 0x02014b50, true); c.setUint16(10, a.deflate ? 8 : 0, true); c.setUint32(20, dados.length, true); c.setUint32(24, raw.length, true); c.setUint16(28, nome.length, true); c.setUint32(42, off, true)
    central.push(new Uint8Array(c.buffer), nome)
    off += 30 + nome.length + dados.length
  }
  const tam = central.reduce((s, x) => s + x.length, 0)
  const e = new DataView(new ArrayBuffer(22))
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, arqs.length, true); e.setUint16(10, arqs.length, true); e.setUint32(12, tam, true); e.setUint32(16, off, true)
  const tudo = [...partes, ...central, new Uint8Array(e.buffer)]
  const out = new Uint8Array(tudo.reduce((s, x) => s + x.length, 0)); let p = 0
  for (const x of tudo) { out.set(x, p); p += x.length }
  return out.buffer
}

describe('zip (.gcode.3mf)', () => {
  it('acha as placas em ordem e lê guardado e comprimido', async () => {
    const l = listarZip(await zip([
      { nome: '3D/3dmodel.model', texto: '<model/>' },
      { nome: 'Metadata/plate_2.gcode', texto: '; placa 2\nG1 E1', deflate: true },
      { nome: 'Metadata/plate_1.gcode', texto: '; placa 1\nG1 E1' },
      { nome: 'Metadata/plate_1.gcode.md5', texto: 'x' },
    ]))
    expect(l.length).toBe(4)
    const p = placasDoZip(l)
    expect(p.map((e) => e.nome)).toEqual(['Metadata/plate_1.gcode', 'Metadata/plate_2.gcode'])
    expect(await textoDaEntrada(p[0])).toContain('placa 1')
    expect(await textoDaEntrada(p[1])).toContain('placa 2')
  })
  it('arquivo que não é zip: lista vazia', () => {
    expect(listarZip(new TextEncoder().encode('; só gcode').buffer as ArrayBuffer)).toEqual([])
  })
})
