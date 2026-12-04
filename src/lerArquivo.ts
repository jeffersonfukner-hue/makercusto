// Lê arquivos no próprio aparelho (nada vai para servidor): texto de PDF em linhas, com as células separadas por " | ".
// O leitor de PDF (pdf.js) só é baixado quando alguém importa um arquivo.
export async function linhasDoPdf(arquivo: File): Promise<string[]> {
  const pdfjs = await import('pdfjs-dist')
  const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  pdfjs.GlobalWorkerOptions.workerSrc = worker
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()), verbosity: 0 }).promise
  const out: string[] = []
  for (let p = 1; p <= doc.numPages; p++) {
    const tc = await (await doc.getPage(p)).getTextContent()
    // Junta os pedaços de texto que estão na mesma altura (mesma linha), da esquerda para a direita.
    const linhas = new Map<number, { x: number; s: string }[]>()
    for (const it of tc.items) {
      if (!('str' in it) || !it.str.trim()) continue
      const y = Math.round(it.transform[5] / 2)
      const l = linhas.get(y) ?? []
      l.push({ x: it.transform[4], s: it.str.trim() })
      linhas.set(y, l)
    }
    for (const y of [...linhas.keys()].sort((a, b) => b - a)) out.push(linhas.get(y)!.sort((a, b) => a.x - b.x).map((i) => i.s).join(' | '))
  }
  return out
}

/** Texto de um comprovante: PDF pelo texto que ele já tem; foto pela leitura de texto (OCR) no próprio navegador, sem custo. */
export async function textoDoComprovante(a: File): Promise<string> {
  if (a.type === 'application/pdf' || /\.pdf$/i.test(a.name)) return (await linhasDoPdf(a)).join('\n')
  const { createWorker } = await import('tesseract.js')
  const w = await createWorker('por')
  try { return (await w.recognize(a)).data.text } finally { await w.terminate() }
}
