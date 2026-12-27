// Baixar um arquivo sem prender o app no celular (07/12/2026): no iPhone, com o app na tela de início,
// abrir um arquivo leva a uma tela sem botão de voltar. No celular usamos a folha de compartilhar
// (Salvar em Arquivos, mandar por WhatsApp...); no computador, o download de sempre.
export type ResultadoBaixar = 'compartilhado' | 'baixado' | 'cancelado'

const ehToque = () => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches

export const baixarArquivo = (conteudo: BlobPart, nome: string, tipo: string): Promise<ResultadoBaixar> => baixarArquivos([new File([conteudo], nome, { type: tipo })])

/** Um ou vários arquivos de uma vez. Chamar direto no toque, com os arquivos já prontos: o iPhone recusa a folha de compartilhar se demorar. */
export async function baixarArquivos(arquivos: File[]): Promise<ResultadoBaixar> {
  const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { canShare?: (d: ShareData) => boolean }) : undefined
  if (ehToque() && nav?.share && nav.canShare?.({ files: arquivos })) {
    try { await nav.share({ files: arquivos, title: arquivos[0].name }); return 'compartilhado' } catch (e) { if ((e as Error).name === 'AbortError') return 'cancelado' }
  }
  for (const [i, arquivo] of arquivos.entries()) {
    if (i) await new Promise((r) => setTimeout(r, 250)) // o navegador ignora downloads colados um no outro
    const url = URL.createObjectURL(arquivo)
    const a = document.createElement('a'); a.href = url; a.download = arquivo.name; document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }
  return 'baixado'
}
