// Menu principal (10/12/2026, quadro "MakerCusto: navegação simplificada", aprovado pelo dono).
// Um lugar só para os itens: o menu lateral (computador), a barra de baixo e a folha "Mais" (celular) e a folha "Lançar" leem daqui.
// Mudou um item aqui, muda nos três.
import { useState, type ReactNode } from 'react'
import { ICONES } from './Icones'
import { Modal } from './Janela'
import { ABRIR_ABA_FIN } from './domain/avisos'

export interface ItemMenu { rota: string; nome: string; icone: ReactNode; aba?: string; selo?: string }
/** Selo ao lado do nome do item (ex.: "Em testes"). Um lugar só para os três menus. */
const Selo = ({ i }: { i: ItemMenu }) => (i.selo ? <span className="tag selo">{i.selo}</span> : null)
export interface GrupoMenu { nome: string; itens: ItemMenu[] }

const I = {
  inicio: { rota: 'inicio', nome: 'Início', icone: ICONES.casa },
  calculadora: { rota: 'calculadora', nome: 'Calculadora', icone: ICONES.calculadora },
  painel: { rota: 'painel', nome: 'Painel', icone: ICONES.painel },
  pedidos: { rota: 'pedidos', nome: 'Pedidos', icone: ICONES.pedidos },
  clientes: { rota: 'clientes', nome: 'Clientes', icone: ICONES.clientes },
  canais: { rota: 'canais', nome: 'Canais de venda', icone: ICONES.canais },
  produto: { rota: 'produto', nome: 'Produtos', icone: ICONES.produtos },
  producao: { rota: 'producao', nome: 'Produção', icone: ICONES.impressora },
  filamentos: { rota: 'filamentos', nome: 'Filamentos', icone: ICONES.rolo },
  financeiro: { rota: 'financeiro', nome: 'Financeiro', icone: ICONES.dinheiro },
  extrato: { rota: 'financeiro', nome: 'Conferir extrato', icone: ICONES.banco, aba: 'bancos' },
} satisfies Record<string, ItemMenu>

/** Itens fixos do menu lateral, por grupo. */
export const MENU_PRINCIPAL: GrupoMenu[] = [
  { nome: '', itens: [I.inicio, I.calculadora, I.painel] },
  { nome: 'Vender', itens: [I.pedidos, I.clientes, I.canais] },
  { nome: 'Produzir', itens: [I.produto, I.producao, I.filamentos] },
  { nome: 'Dinheiro', itens: [I.financeiro, I.extrato] },
]
/** O resto, em "Mais opções" (lateral) e na folha Mais (celular). */
export const MENU_MAIS: GrupoMenu[] = [
  { nome: 'Vender', itens: [
    { rota: 'anuncios', nome: 'Anúncios', icone: ICONES.mensagem },
    { rota: 'achados', nome: 'Achados', icone: ICONES.lupa },
    { rota: 'consignacao', nome: 'Consignação', icone: ICONES.caixa },
    { rota: 'prontos', nome: 'Produtos prontos', icone: ICONES.caixa },
  ] },
  { nome: 'Produzir', itens: [
    { rota: 'personalizador', nome: 'MakerMolde', icone: ICONES.paleta, selo: 'Em testes' },
    { rota: 'estoque', nome: 'Estoque de insumos', icone: ICONES.caixa },
    { rota: 'impressoras', nome: 'Impressoras', icone: ICONES.impressora },
    { rota: 'fornecedores', nome: 'Fornecedores', icone: ICONES.cadastros },
    { rota: 'marcas', nome: 'Marcas', icone: ICONES.cadastros },
    { rota: 'cores', nome: 'Cores e tipos', icone: ICONES.paleta },
  ] },
  { nome: 'Aprender', itens: [
    { rota: 'dicas', nome: 'Dicas', icone: ICONES.dicas },
    { rota: 'ajuda', nome: 'Ajuda', icone: ICONES.mensagem },
    { rota: 'planos', nome: 'Planos', icone: ICONES.planos },
  ] },
]
/** Barra de baixo do celular: Início, Calcular, (Lançar), Pedidos, Mais. */
export const BARRA = [I.inicio, { ...I.calculadora, nome: 'Calcular' }, I.pedidos] as const

/** Layout palco: as telas do menu do topo (computador). O resto fica em Mais. */
export const TOPO = [I.inicio, I.calculadora, I.produto, I.pedidos, I.producao, I.financeiro] as const

/** Celular, folha Mais: os grupos fixos sem o que já está na barra, mais o resto. */
export function gruposMais(fora: readonly ItemMenu[] = BARRA): GrupoMenu[] {
  const naBarra = new Set<string>(fora.map((x) => x.rota))
  const fixos = MENU_PRINCIPAL.map((g) => ({ nome: g.nome || 'Números', itens: g.itens.filter((i) => !naBarra.has(i.rota) || i.aba) }))
  return [...fixos, ...MENU_MAIS].reduce<GrupoMenu[]>((acc, g) => {
    if (!g.itens.length) return acc
    const igual = acc.find((x) => x.nome === g.nome)
    if (igual) igual.itens = [...igual.itens, ...g.itens]; else acc.push({ ...g, itens: [...g.itens] })
    return acc
  }, [])
}

export const hrefDe = (i: ItemMenu) => `#/${i.rota}`
/** Item com aba do Financeiro: guarda a aba antes de trocar de tela. */
export function irPara(i: ItemMenu) { if (i.aba) { try { sessionStorage.setItem(ABRIR_ABA_FIN, i.aba) } catch { /* sem armazenamento */ } } }
export const atualDe = (i: ItemMenu, route: string) => (i.rota === route && !i.aba ? 'page' : undefined)

/** O que dá para lançar de qualquer tela (botão "Lançar algo novo" e o + da barra). */
export const LANCAR: { nome: string; sub: string; icone: ReactNode; href: string; antes?: () => void }[] = [
  { nome: 'Pedido', sub: 'Cliente, itens e prazo', icone: ICONES.pedidos, href: '#/pedidos', antes: () => sessionStorage.setItem('makercusto:novo-pedido', '1') },
  { nome: 'Cálculo de preço', sub: 'Peso, tempo e margem', icone: ICONES.calculadora, href: '#/calculadora' },
  { nome: 'Importar G-code', sub: 'Direto do fatiador', icone: ICONES.baixar, href: '#/calculadora' },
  { nome: 'Produto com partes', sub: 'Várias impressões e cores', icone: ICONES.produtos, href: '#/produto' },
  { nome: 'Impressão na fila', sub: 'O que imprimir e onde', icone: ICONES.impressora, href: '#/producao' },
  { nome: 'Compra de material', sub: 'Filamento e insumos', icone: ICONES.rolo, href: '#/financeiro', antes: () => sessionStorage.setItem(ABRIR_ABA_FIN, 'compras') },
  { nome: 'Gasto ou entrada', sub: 'Contas e dinheiro avulso', icone: ICONES.dinheiro, href: '#/financeiro', antes: () => sessionStorage.setItem(ABRIR_ABA_FIN, 'movimentos') },
]

/** Folha "Lançar algo novo": no celular sobe de baixo; no computador abre ao lado do menu. */
export function FolhaLancar({ onFechar }: { onFechar: () => void }) {
  return (
    <Modal titulo="Lançar algo novo" onClose={onFechar} className="folha" foco="a">
      <div className="folha-lista">
        {LANCAR.map((x) => (
          <a key={x.nome} className="folha-op" href={x.href} onClick={() => { try { x.antes?.() } catch { /* sem armazenamento */ } onFechar() }}>
            {x.icone}<span><strong>{x.nome}</strong><small>{x.sub}</small></span>
          </a>
        ))}
      </div>
      <button type="button" className="folha-fechar" onClick={onFechar}>Fechar</button>
    </Modal>
  )
}

/** Folha "Mais" do celular: tudo o que não está na barra, em grade por grupo. */
export function FolhaMais({ route, onFechar, extra, fora, titulo = 'Mais opções' }: { route: string; onFechar: () => void; extra?: ReactNode; fora?: readonly ItemMenu[]; titulo?: string }) {
  return (
    <Modal titulo={titulo} onClose={onFechar} className="folha folha-mais" foco="a">
      {gruposMais(fora).map((g) => (
        <section key={g.nome} className="folha-grupo" aria-label={g.nome}>
          <h3>{g.nome}</h3>
          <div className="folha-grade">
            {g.itens.map((i) => (
              <a key={i.nome} href={hrefDe(i)} aria-current={atualDe(i, route)} onClick={() => { irPara(i); onFechar() }}>{i.icone}<span>{i.nome}</span><Selo i={i} /></a>
            ))}
          </div>
        </section>
      ))}
      {extra}
      <button type="button" className="folha-fechar" onClick={onFechar}>Fechar</button>
    </Modal>
  )
}

/** Menu lateral (computador) e barra de baixo (celular). As duas existem; o CSS mostra a certa. */
/** `extraMais`: links a mais (no lateral e na folha). `rodapeFolha`: só na folha Mais do celular (a versão, que no computador já fica no rodapé do menu). */
export function MenuPrincipal({ route, extraMais, rodapeFolha }: { route: string; extraMais?: ReactNode; rodapeFolha?: ReactNode }) {
  const [folha, setFolha] = useState<'' | 'lancar' | 'mais'>('')
  const fechar = () => setFolha('')
  const maisAtual = MENU_MAIS.some((g) => g.itens.some((i) => i.rota === route)) ? 'page' : undefined
  return (
    <>
      <div className="menulateral">
        <button type="button" className="lancarbtn" onClick={() => setFolha('lancar')}>{ICONES.mais}<span>Lançar algo novo</span></button>
        {MENU_PRINCIPAL.map((g, n) => (
          <div key={n} className="menugrupo" role="group" aria-label={g.nome || 'Principal'}>
            {g.nome && <span className="menugrupo-nome" aria-hidden="true">{g.nome}</span>}
            {g.itens.map((i) => (
              <a key={i.nome} className="navitem" href={hrefDe(i)} aria-current={atualDe(i, route)} onClick={() => irPara(i)}>{i.icone}<span>{i.nome}</span><Selo i={i} /></a>
            ))}
          </div>
        ))}
        <details className="more" open={maisAtual ? true : undefined}>
          <summary className="navitem" aria-current={maisAtual}>{ICONES.reticencias}<span>Mais opções</span></summary>
          <div className="menu">
            {MENU_MAIS.map((g) => g.itens.map((i) => <a key={i.nome} href={hrefDe(i)} aria-current={atualDe(i, route)}>{i.nome}<Selo i={i} /></a>))}
            {extraMais}
          </div>
        </details>
      </div>
      <div className="barrabaixo">
        {BARRA.slice(0, 2).map((i) => <a key={i.rota} className="navitem" href={hrefDe(i)} aria-current={atualDe(i, route)}>{i.icone}<span>{i.nome}</span></a>)}
        <button type="button" className="navitem barra-lancar" aria-label="Lançar algo novo" onClick={() => setFolha('lancar')}><span className="barra-mais">{ICONES.mais}</span><span>Lançar</span></button>
        <a className="navitem" href={hrefDe(BARRA[2])} aria-current={atualDe(BARRA[2], route)}>{BARRA[2].icone}<span>{BARRA[2].nome}</span></a>
        <button type="button" className="navitem" aria-current={maisAtual} aria-haspopup="dialog" onClick={() => setFolha('mais')}>{ICONES.cadastros}<span>Mais</span></button>
      </div>
      {folha === 'lancar' && <FolhaLancar onFechar={fechar} />}
      {folha === 'mais' && <FolhaMais route={route} onFechar={fechar} extra={<>{extraMais}{rodapeFolha}</>} />}
    </>
  )
}

/** Menu do layout palco: barra solta no topo. No computador, as telas principais e "Mais"; no celular, um botão com o nome da tela que abre todas. */
export function MenuPalco({ route, extra, ferramentas }: { route: string; extra?: ReactNode; ferramentas?: ReactNode }) {
  const [folha, setFolha] = useState<'' | 'lancar' | 'mais' | 'telas'>('')
  const fechar = () => setFolha('')
  const todos = [...MENU_PRINCIPAL, ...MENU_MAIS].flatMap((g) => g.itens)
  const atual = todos.find((i) => i.rota === route && !i.aba)
  const noTopo = TOPO.some((i) => i.rota === route)
  return (
    <>
      <div className="pmenu">
        <a className="pmarca" href="#/inicio" aria-label="MakerCusto, início">MakerCusto</a>
        {TOPO.map((i) => <a key={i.rota} href={hrefDe(i)} aria-current={atualDe(i, route)}>{i.nome}</a>)}
        <button type="button" aria-haspopup="dialog" aria-current={noTopo ? undefined : 'page'} onClick={() => setFolha('mais')}>{noTopo || !atual ? 'Mais' : atual.nome}{ICONES.reticencias}</button>
      </div>
      <button type="button" className="ptela" aria-haspopup="dialog" onClick={() => setFolha('telas')}><span>{atual?.nome ?? 'MakerCusto'}</span><i aria-hidden="true" /></button>
      <button type="button" className="plancar" aria-label="Lançar algo novo" onClick={() => setFolha('lancar')}>{ICONES.mais}<span>Lançar</span></button>
      {folha === 'lancar' && <FolhaLancar onFechar={fechar} />}
      {folha === 'mais' && <FolhaMais route={route} onFechar={fechar} fora={TOPO} extra={extra} />}
      {folha === 'telas' && <FolhaMais route={route} onFechar={fechar} fora={[]} titulo="Telas" extra={<>{ferramentas}{extra}</>} />}
    </>
  )
}
