// Prévia do anúncio (27/12/2026, desenho aprovado pelo dono): como ele fica aberto no celular e na lista de busca de cada canal.
// Aproximada de propósito: a ordem dos blocos é a do canal, sem logo. O que só o canal sabe (frete, notas, parcelas) fica tracejado.
import type { ReactNode } from 'react'
import type { CanalAnuncio, FichaAnuncio, TextoAnuncio } from './domain/anuncios'

export interface DadosPrevia { canal: CanalAnuncio; ficha: FichaAnuncio; texto: TextoAnuncio; preco: string; foto?: string; capa?: string; pos: number; total: number; produto: string }

const DoCanal = ({ children }: { children: ReactNode }) => <p className="pv-canal">{children}</p>
const Falta = ({ children }: { children: ReactNode }) => <span className="pv-falta">{children}</span>
const Foto = ({ url, alt, total, pos }: { url?: string; alt: string; total: number; pos: number }) => (
  <div className="pv-foto">{url ? <img src={url} alt={alt} /> : <span>{total ? 'Carregando a foto' : 'Sua foto entra aqui'}</span>}{total > 0 && <b>{pos}/{total}</b>}</div>
)
const Dados = ({ ficha }: { ficha: FichaAnuncio }) => (
  <dl className="pv-dados">
    <div><dt>Material e cores</dt><dd>{ficha.material.trim() || <Falta>Preencha na Ficha</Falta>}</dd></div>
    <div><dt>Medidas</dt><dd>{ficha.medidas.trim() || <Falta>Preencha na Ficha</Falta>}</dd></div>
  </dl>
)

export function PreviaAberto(p: DadosPrevia) {
  const titulo = p.texto.titulo.trim() || <Falta>Seu título</Falta>
  const descricao = <p className="pv-desc">{p.texto.descricao.trim() || <Falta>Sua descrição</Falta>}</p>
  const foto = <Foto url={p.foto} alt={`Foto ${p.pos} de ${p.produto}`} total={p.total} pos={p.pos} />
  if (p.canal === 'Mercado Livre') return (
    <div className="previa pv-ml">
      <div className="pv-topo" aria-hidden="true"><span>Buscar produtos</span></div>
      <div className="pv-corpo"><small>Novo</small><p className="pv-titulo">{titulo}</p></div>
      {foto}
      <div className="pv-corpo">
        <p className="pv-preco">{p.preco}</p>
        <DoCanal>Parcelas, prazo de entrega e frete</DoCanal>
        <span className="pv-botao">Comprar agora</span><span className="pv-botao claro">Adicionar ao carrinho</span>
        <DoCanal>Dados e reputação da sua loja</DoCanal>
        <p className="pv-sub">Características</p><Dados ficha={p.ficha} />
        <p className="pv-sub">Descrição</p>{descricao}
      </div>
    </div>
  )
  return (
    <div className="previa pv-sh">
      {foto}
      <div className="pv-corpo">
        <p className="pv-preco">{p.preco}</p><p className="pv-titulo">{titulo}</p>
        <DoCanal>Notas, vendidos, frete e cupons</DoCanal><DoCanal>Dados da sua loja</DoCanal>
        <p className="pv-sub">Detalhes do produto</p><Dados ficha={p.ficha} />
        <p className="pv-sub">Descrição</p>{descricao}
      </div>
      <div className="pv-rodape"><span>Carrinho</span><span className="pv-botao">Comprar agora</span></div>
    </div>
  )
}

export function PreviaBusca(p: DadosPrevia) {
  return (
    <div className={`previa pv-busca ${p.canal === 'Mercado Livre' ? 'pv-ml' : 'pv-sh'}`}>
      <Foto url={p.capa} alt={`Capa de ${p.produto}`} total={0} pos={1} />
      <div><p className="pv-titulo">{p.texto.titulo.trim() || <Falta>Seu título</Falta>}</p><p className="pv-preco">{p.preco}</p><DoCanal>{p.canal === 'Mercado Livre' ? 'Parcelas e frete' : 'Notas e vendidos'}</DoCanal></div>
    </div>
  )
}
