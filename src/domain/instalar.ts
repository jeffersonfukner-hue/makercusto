// Instalar o app (13/12/2026, pedido do dono): quem usa pelo navegador vê o botão "Instalar app" no topo.
// Aqui só a regra: qual é o aparelho e o navegador, e o passo a passo de cada um. Sem rede, testável.
export type Sistema = 'ios' | 'android' | 'windows' | 'mac' | 'outro'
export type Navegador = 'safari' | 'chrome' | 'edge' | 'firefox' | 'samsung' | 'outro'

/** iPadOS se apresenta como Mac: com tela de toque é iPad. */
export function sistemaDoAparelho(ua: string, toques = 0): Sistema {
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && toques > 1)) return 'ios'
  if (/Android/i.test(ua)) return 'android'
  if (/Windows/i.test(ua)) return 'windows'
  if (/Macintosh|Mac OS X/i.test(ua)) return 'mac'
  return 'outro'
}

export function navegadorDoAparelho(ua: string): Navegador {
  if (/SamsungBrowser/i.test(ua)) return 'samsung'
  if (/Edg(e|A|iOS)?\//i.test(ua)) return 'edge'
  if (/Firefox|FxiOS/i.test(ua)) return 'firefox'
  if (/Chrome|CriOS/i.test(ua)) return 'chrome'
  if (/Safari/i.test(ua)) return 'safari'
  return 'outro'
}

export const NOME_SISTEMA: Record<Exclude<Sistema, 'outro'>, string> = { ios: 'iPhone e iPad', android: 'Android', windows: 'Windows', mac: 'Mac' }

/** Passo a passo para o sistema e o navegador. "aviso" explica quando o navegador não instala. */
export function passosInstalar(s: Sistema, n: Navegador): { passos: string[]; aviso?: string } {
  if (s === 'ios') {
    const onde = n === 'safari' ? 'Toque no botão Compartilhar (o quadrado com a seta para cima), na barra de baixo.'
      : 'Toque no botão Compartilhar (o quadrado com a seta para cima), ao lado do endereço do site.'
    return { passos: [onde, 'Role a lista e toque em "Adicionar à Tela de Início".', 'Confira o nome MakerCusto e toque em "Adicionar".', 'Pronto: abra pelo ícone na tela de início.'],
      aviso: n === 'safari' || n === 'chrome' ? undefined : 'Se não achar a opção, abra o site no Safari e faça por lá.' }
  }
  if (s === 'android') {
    if (n === 'samsung') return { passos: ['Toque no menu (as três linhas, embaixo à direita).', 'Toque em "Adicionar página a" e escolha "Tela inicial".', 'Confirme em "Adicionar".'] }
    if (n === 'firefox') return { passos: ['Toque no menu (os três pontinhos).', 'Toque em "Instalar" ou "Adicionar à tela inicial".', 'Confirme.'] }
    return { passos: ['Toque no menu (os três pontinhos, em cima à direita).', 'Toque em "Instalar app" (em alguns aparelhos aparece "Adicionar à tela inicial").', 'Confirme em "Instalar".', 'Pronto: o MakerCusto fica na lista de apps e na tela inicial.'] }
  }
  if (s === 'mac' && n === 'safari') return { passos: ['No menu do topo da tela, clique em "Arquivo".', 'Clique em "Adicionar ao Dock".', 'Confira o nome e clique em "Adicionar".', 'Pronto: o MakerCusto abre pelo Dock e pelo Launchpad.'] }
  if (s === 'mac' || s === 'windows') {
    if (n === 'firefox' || n === 'outro') return { passos: [], aviso: 'Este navegador não instala sites como app. Abra o MakerCusto no Chrome ou no Edge e clique em "Instalar app" de novo.' }
    if (n === 'edge') return { passos: ['Clique no ícone de instalar na barra de endereço (quadradinhos com um +). Se não aparecer, abra o menu (os três pontinhos).', 'Vá em "Aplicativos" e clique em "Instalar este site como um aplicativo".', 'Confirme em "Instalar".'] }
    return { passos: ['Clique no ícone de instalar na barra de endereço (um monitor com uma seta para baixo), à direita.', 'Se não aparecer, abra o menu (os três pontinhos) e vá em "Transmitir, salvar e compartilhar" e depois "Instalar página como app" (ou "Instalar MakerCusto").', 'Confirme em "Instalar".', `Pronto: o MakerCusto abre numa janela própria${s === 'windows' ? ' e fica no menu Iniciar' : ' e fica no Launchpad'}.`] }
  }
  return { passos: ['Abra o menu do navegador.', 'Procure "Instalar app" ou "Adicionar à tela inicial".', 'Confirme.'], aviso: 'Se não achar a opção, use o Chrome (computador e Android) ou o Safari (iPhone e iPad).' }
}
