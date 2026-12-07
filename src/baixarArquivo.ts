// Baixar um arquivo sem prender o app no celular (07/12/2026): no iPhone, com o app na tela de início,
// abrir um arquivo leva a uma tela sem botão de voltar. No celular usamos a folha de compartilhar
// (Salvar em Arquivos, mandar por WhatsApp...); no computador, o download de sempre.
export type ResultadoBaixar = 'compartilhado' | 'baixado' | 'cancelado'

const ehToque = () => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches

export async function baixarArquivo(conteudo: BlobPart, nome: string, tipo: string): Promise<ResultadoBaixar> {
  const arquivo = new File([conteudo], nome, { type: tipo })
  const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { canShare?: (d: ShareData) => boolean }) : undefined
  if (ehToque() && nav?.share && nav.canShare?.({ files: [arquivo] })) {
    try { await nav.share({ files: [arquivo], title: nome }); return 'compartilhado' } catch (e) { if ((e as Error).name === 'AbortError') return 'cancelado' }
  }
  const url = URL.createObjectURL(arquivo)
  const a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
  return 'baixado'
}
