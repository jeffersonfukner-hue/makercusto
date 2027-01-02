import { useEffect, useRef, type ReactNode } from 'react'

// Ícones e menu de ícone do app. Um lugar só: trocar aqui muda tudo que usa.
const P = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const
export const ICONES = {
  olho: <svg {...P} width={16} height={16}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="2.8" /></svg>,
  usuario: <svg {...P}><circle cx="12" cy="8" r="3.5" /><path d="M5 20c1.2-3.5 4-5 7-5s5.8 1.5 7 5" /></svg>,
  lua: <svg {...P}><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></svg>,
  sol: <svg {...P}><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></svg>,
  paleta: <svg {...P}><path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-.9 2-1.8 0-1.2-1-1.5-1-2.7 0-1 .8-1.5 1.8-1.5H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8z" /><circle cx="7.5" cy="11" r="1" /><circle cx="10" cy="7" r="1" /><circle cx="15" cy="7.5" r="1" /></svg>,
  lupa: <svg {...P}><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>,
  check: <svg {...P} width={16} height={16}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>,
  // Menu principal (barra de baixo no celular, lateral no computador).
  calculadora: <svg {...P} width={22} height={22}><rect x="5" y="3" width="14" height="18" rx="2.5" /><path d="M8.5 7h7M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5v3M8.5 17.5h.01M12 17.5h.01" /></svg>,
  // Instalar o app (13/12/2026): celular com uma seta para baixo.
  instalar: <svg {...P} width={22} height={22}><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><path d="M12 7v7M9 11.5l3 3 3-3M10.5 18.5h3" /></svg>,
  // Bloquinho de notas (11/12/2026): folha com espiral em cima e linhas.
  notas: <svg {...P} width={22} height={22}><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 2.5v3M12 2.5v3M15 2.5v3M8.5 10h7M8.5 13.5h7M8.5 17h4" /></svg>,
  // Impressora 3D: moldura, mesa e bico.
  impressora: <svg {...P} width={22} height={22}><path d="M4 3h16v18H4z" /><path d="M4 7h16" /><path d="M10 7v4l2 2 2-2V7" /><path d="M7 18h10" /></svg>,
  produtos: <svg {...P} width={22} height={22}><path d="M3.5 8L12 4l8.5 4L12 12 3.5 8z" /><path d="M3.5 8v8L12 20l8.5-4V8" /><path d="M12 12v8" /></svg>,
  pedidos: <svg {...P} width={22} height={22}><path d="M6 3h9l4 4v14H6z" /><path d="M9 11h7M9 15h7M9 7h3" /></svg>,
  painel: <svg {...P} width={22} height={22}><path d="M4 20V10M10 20V4M16 20v-7M21 20H3" /></svg>,
  dicas: <svg {...P} width={22} height={22}><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" /></svg>,
  canais: <svg {...P} width={22} height={22}><path d="M4 8h16l-1.5 12h-13z" /><path d="M9 8a3 3 0 0 1 6 0" /></svg>,
  planos: <svg {...P} width={22} height={22}><path d="M12 3.5l2.5 5.3 5.8.7-4.3 4 1.1 5.8L12 16.5l-5.1 2.8 1.1-5.8-4.3-4 5.8-.7z" /></svg>,
  cadastros: <svg {...P} width={22} height={22}><path d="M4 6h16M4 12h16M4 18h10" /></svg>,
  // Menu novo (10/12/2026): casa (Início), pessoas (Clientes), rolo (Filamentos), banco (Conferir extrato), raio (Lançar).
  casa: <svg {...P} width={22} height={22}><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>,
  clientes: <svg {...P} width={22} height={22}><path d="M16 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1" /><circle cx="9.5" cy="7.5" r="3.5" /><path d="M21 20v-1a4 4 0 0 0-3-3.8M16 4.2a3.5 3.5 0 0 1 0 6.6" /></svg>,
  rolo: <svg {...P} width={22} height={22}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3.5" /></svg>,
  banco: <svg {...P} width={22} height={22}><path d="M3 10l9-6 9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 21h18" /></svg>,
  baixar: <svg {...P} width={22} height={22}><path d="M12 3v12M7 10l5 5 5-5M4 21h16" /></svg>,
  reticencias: <svg {...P} width={22} height={22}><circle cx="5" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="19" cy="12" r="1.2" /></svg>,
  // Ações de linha (lista, tabela, cartão). Um ícone por ação, o mesmo em todas as telas.
  editar: <svg {...P}><path d="M4 20h4L19 9l-4-4L4 16v4z" /><path d="M13.5 6.5l4 4" /></svg>,
  excluir: <svg {...P}><path d="M4 7h16" /><path d="M9 7V4.5h6V7" /><path d="M6 7l1 13h10l1-13" /><path d="M10 11v5.5M14 11v5.5" /></svg>,
  abrir: <svg {...P}><path d="M14 4h6v6" /><path d="M20 4l-8.5 8.5" /><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>,
  duplicar: <svg {...P}><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></svg>,
  fechar: <svg {...P}><path d="M6 6l12 12M18 6L6 18" /></svg>,
  sair: <svg {...P}><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10" /></svg>,
  mais: <svg {...P}><path d="M12 5v14M5 12h14" /></svg>,
  menos: <svg {...P}><path d="M5 12h14" /></svg>,
  arquivo: <svg {...P}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></svg>,
  planilha: <svg {...P}><rect x="3.5" y="4" width="17" height="16" rx="2" /><path d="M3.5 9.5h17M3.5 14.5h17M9.5 4v16" /></svg>,
  mensagem: <svg {...P}><path d="M4.5 19.5l1.2-3.6A7.5 7.5 0 1 1 8.3 18.4z" /><path d="M9 11h.01M12 11h.01M15 11h.01" /></svg>,
  mapa: <svg {...P}><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.4" /></svg>,
  atualizar: <svg {...P}><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" /></svg>,
  desfazer: <svg {...P}><path d="M9 14L4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></svg>,
  caixa: <svg {...P}><path d="M3.5 8L12 4l8.5 4L12 12 3.5 8z" /><path d="M3.5 8v8L12 20l8.5-4V8" /><path d="M12 12v8" /></svg>,
  aro: <svg {...P} width={22} height={22}><ellipse cx="12" cy="8" rx="8" ry="3" /><path d="M4 8v8c0 1.7 3.6 3 8 3s8-1.3 8-3V8" /><path d="M9 14h6" /></svg>,
  placa: <svg {...P} width={22} height={22}><rect x="3" y="5" width="18" height="10" rx="2" /><path d="M7 10h10M6 19h12l-1.5-4h-9Z" /></svg>,
  alfabeto: <svg {...P} width={22} height={22}><path d="M3 13 6.5 4 10 13M4.2 10h4.6M14 4h3.5a2.2 2.2 0 0 1 0 4.5H14Zm0 4.5h4a2.3 2.3 0 0 1 0 4.5h-4ZM12 17a3 3 0 1 0 0 4" /></svg>,
  letra: <svg {...P} width={22} height={22}><path d="M6 20V4h3v6h6V4h3v16h-3v-6H9v6Z" /><path d="M2 13.5c3-2 5 1.5 8 0s6-1.5 12 0" /></svg>,
  imagem: <svg {...P} width={22} height={22}><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="8.5" cy="10" r="1.5" /><path d="M4 17l5-4 3.5 3 3-2.5L20 17" /></svg>,
  chaveiro: <svg {...P} width={22} height={22}><circle cx="6.5" cy="6.5" r="3" /><path d="M8.6 8.6l2 2" /><rect x="10" y="10" width="11" height="9" rx="2" /><circle cx="12.6" cy="12.6" r=".6" /></svg>,
  laboratorio: <svg {...P} width={22} height={22}><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3" /><path d="M7.5 15h9" /></svg>,
  ajustar: <svg {...P} width={22} height={22}><rect x="5" y="13" width="14" height="6" rx="1" /><path d="M8 13V9h8v4" /><path d="M3 9h18" strokeDasharray="2 2" /><path d="M12 3v4M10 5l2 2 2-2" /></svg>,
  palavra: <svg {...P} width={22} height={22}><path d="M3 18V7h4a3 3 0 0 1 0 6H3" /><path d="M11 18V7h5M11 12.5h4M11 18h5" /><path d="M14 15c2-2 4-2 7-3" /></svg>,
  dinheiro: <svg {...P}><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6.5 9.5v.01M17.5 14.5v.01" /></svg>,
} as const
export type IconeId = keyof typeof ICONES

// Botão de ícone discreto, sem contorno.
export function BotaoIcone({ icone, label, onClick }: { icone: ReactNode; label: string; onClick: () => void }) {
  return <button type="button" className="iconbtn" aria-label={label} title={label} onClick={onClick}>{icone}</button>
}

// Ação de linha só com ícone: o nome vai no aria-label e no title (lido pelo leitor de tela e mostrado ao passar o mouse).
// Padrão do app: ação principal com texto (Salvar, Avançar); ações de linha com ícone (editar, excluir, abrir...).
export function Acao({ icone, label, onClick, perigo, disabled }: { icone: IconeId; label: string; onClick: () => void; perigo?: boolean; disabled?: boolean }) {
  return <button type="button" className={`acao${perigo ? ' perigo' : ''}`} aria-label={label} title={label} disabled={disabled} onClick={onClick}>{ICONES[icone]}</button>
}
export function AcaoLink({ icone, label, href }: { icone: IconeId; label: string; href: string }) {
  return <a className="acao" href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>{ICONES[icone]}</a>
}

// Ícone que abre um menu pequeno (tema, conta). Fecha ao escolher uma opção.
export function MenuIcone({ icone, label, children }: { icone: ReactNode; label: string; children: (fechar: () => void) => ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null)
  const fechar = () => ref.current?.removeAttribute('open')
  // Fecha ao tocar fora ou apertar Esc. Não usa onBlur: no Safari do iPad o toque num botão não leva o foco até ele,
  // então o blur fechava o menu antes do clique chegar e a opção (tema, sair) não funcionava.
  useEffect(() => {
    const fora = (e: Event) => { if (ref.current && !ref.current.contains(e.target as Node)) fechar() }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') fechar() }
    document.addEventListener('pointerdown', fora); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', fora); document.removeEventListener('keydown', esc) }
  }, [])
  return (
    <details className="iconmenu" ref={ref}>
      <summary className="iconbtn" aria-label={label} title={label}>{icone}</summary>
      <div className="menu" role="menu">{children(fechar)}</div>
    </details>
  )
}
