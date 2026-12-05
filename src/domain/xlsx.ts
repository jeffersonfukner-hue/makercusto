// Planilha .xlsx mínima, sem biblioteca (só planos gratuitos e app leve): uma aba, textos, números, moeda, porcentagem e negrito.
// O arquivo é um ZIP sem compressão com os XML do formato Office Open XML.
export type Cel = { t: string; negrito?: boolean } | { n: number; formato?: 'moeda' | 'pct' | 'num'; negrito?: boolean } | null

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const coluna = (i: number) => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26) } return s }
// Estilos: 0 normal, 1 negrito, 2 moeda, 3 moeda negrito, 4 pct, 5 pct negrito, 6 número, 7 número negrito
const estilo = (c: Exclude<Cel, null>) => {
  const b = c.negrito ? 1 : 0
  if ('t' in c) return b
  return (c.formato === 'moeda' ? 2 : c.formato === 'pct' ? 4 : 6) + b
}

function folha(linhas: Cel[][], larguras: number[]): string {
  const rows = linhas.map((l, r) => `<row r="${r + 1}">${l.map((c, i) => {
    if (!c) return ''
    const ref = `${coluna(i)}${r + 1}`
    return 't' in c ? `<c r="${ref}" t="inlineStr" s="${estilo(c)}"><is><t xml:space="preserve">${esc(c.t)}</t></is></c>` : `<c r="${ref}" s="${estilo(c)}"><v>${c.n}</v></c>`
  }).join('')}</row>`).join('')
  const cols = larguras.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>${cols}</cols><sheetData>${rows}</sheetData></worksheet>`
}

const ESTILOS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;R$&quot; #,##0.00;[Red]-&quot;R$&quot; #,##0.00"/><numFmt numFmtId="165" formatCode="0.0%"/></numFmts>
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="8"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>
<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>
<xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="4" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`

export function planilha(aba: string, linhas: Cel[][], larguras: number[]): Uint8Array {
  const nomeAba = esc(aba.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Planilha')
  return zip([
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${nomeAba}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', ESTILOS],
    ['xl/worksheets/sheet1.xml', folha(linhas, larguras)],
  ])
}

// ZIP "stored" (sem compressão): cabeçalho local + dados por arquivo, depois o diretório central.
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 } return t })()
const crc32 = (d: Uint8Array) => { let c = 0xffffffff; for (const b of d) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
function zip(arquivos: [string, string][]): Uint8Array {
  const enc = new TextEncoder(); const partes: Uint8Array[] = []; const central: Uint8Array[] = []; let pos = 0
  const u16 = (v: DataView, o: number, x: number) => v.setUint16(o, x, true), u32 = (v: DataView, o: number, x: number) => v.setUint32(o, x, true)
  for (const [nome, texto] of arquivos) {
    const n = enc.encode(nome), d = enc.encode(texto), c = crc32(d)
    const h = new Uint8Array(30 + n.length); const v = new DataView(h.buffer)
    u32(v, 0, 0x04034b50); u16(v, 4, 20); u16(v, 6, 0x0800); u16(v, 8, 0); u32(v, 14, c); u32(v, 18, d.length); u32(v, 22, d.length); u16(v, 26, n.length); h.set(n, 30)
    const ch = new Uint8Array(46 + n.length); const cv = new DataView(ch.buffer)
    u32(cv, 0, 0x02014b50); u16(cv, 4, 20); u16(cv, 6, 20); u16(cv, 8, 0x0800); u32(cv, 16, c); u32(cv, 20, d.length); u32(cv, 24, d.length); u16(cv, 28, n.length); u32(cv, 42, pos); ch.set(n, 46)
    partes.push(h, d); central.push(ch); pos += h.length + d.length
  }
  const tamCentral = central.reduce((s, x) => s + x.length, 0)
  const fim = new Uint8Array(22); const fv = new DataView(fim.buffer)
  u32(fv, 0, 0x06054b50); u16(fv, 8, arquivos.length); u16(fv, 10, arquivos.length); u32(fv, 12, tamCentral); u32(fv, 16, pos)
  const out = new Uint8Array(pos + tamCentral + 22); let o = 0
  for (const x of [...partes, ...central, fim]) { out.set(x, o); o += x.length }
  return out
}
