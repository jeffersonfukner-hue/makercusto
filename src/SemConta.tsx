// Sem conta, o MakerCusto é só a calculadora (cálculo rápido, sem salvar). As outras telas mostram um EXEMPLO fixo
// do que a pessoa ganha ao entrar, nunca os dados dela (decisão do dono, 29/11/2026; plano em docs/PLANO_COBRANCA.md).
import type { ReactNode } from 'react'
import { entrarDemo } from './armazem'
import { Tabela } from './Tabela'
import { CANAIS_SUGERIDOS, precoParaMargem, recebeItem } from './domain/canais'
import { money } from './format'
import type { Assinatura, Situacao } from './domain/planos'
import type { VagaFundador } from './domain/fundadores'

/** Para testar a tela sem conta num ambiente sem login configurado (só vale quando não há Supabase). */
export const simulandoSemConta = () => { try { return localStorage.getItem('makercusto:simular-sem-conta') === '1' } catch { return false } }

/** Para testar um plano sem login configurado (Grátis ou Comunidade). Só restringe: o padrão sem login é o Pro. */
export const simulandoPlano = (): 'gratis' | 'comunidade' | null => { try { const v = localStorage.getItem('makercusto:simular-plano'); return v === 'gratis' || v === 'comunidade' ? v : null } catch { return null } }

/** Para ver os avisos da cobrança sem login configurado: teste, vence, atrasada ou cancelada (plano Comunidade pago com Pix). */
export function simulandoAssinatura(agora = Date.now()): Assinatura | null {
  let v: string | null = null
  try { v = localStorage.getItem('makercusto:simular-cobranca') } catch { /* sem armazenamento */ }
  const em = (dias: number) => new Date(agora + dias * 86_400_000).toISOString()
  if (v === 'teste') return { plano: 'gratis', efetivo: 'comunidade', testeAte: em(3), validoAte: null }
  const pago = (validoAte: string, situacao: Situacao): Assinatura => ({ plano: 'comunidade', efetivo: 'comunidade', testeAte: null, validoAte, situacao, forma: 'pix' })
  if (v === 'vence') return pago(em(2), 'ativa')
  if (v === 'atrasada') return pago(em(-2), 'atrasada')
  if (v === 'cancelada') return pago(em(12), 'cancelada')
  return null
}

/** Para ver os Fundadores sem login configurado: fundador, lista (na fila, posição 3) ou livre (restam 37). */
export function simulandoFundador(): VagaFundador | null {
  let v: string | null = null
  try { v = localStorage.getItem('makercusto:simular-fundador') } catch { /* sem armazenamento */ }
  const base: VagaFundador = { vagas: 100, ocupadas: 63, fundador: false, naLista: false, posicao: 1, pode: true, precoMensal: 1990, precoAnual: 19900 }
  if (v === 'fundador') return { ...base, fundador: true, pode: false }
  if (v === 'lista') return { ...base, ocupadas: 100, naLista: true, posicao: 3, pode: false }
  if (v === 'livre') return base
  return null
}

/** Telas que funcionam sem conta. */
export const ROTAS_LIVRES = ['calculadora', 'dicas', 'planos', 'ajuda'] as const

export function ChamadaConta({ titulo, texto, onEntrar }: { titulo: string; texto: string; onEntrar?: () => void }) {
  return (
    <div className="chamadaconta">
      <strong>{titulo}</strong>
      <p>{texto}</p>
      {onEntrar && <button type="button" className="primary" onClick={onEntrar}>Entrar com Google (grátis)</button>}
      <button type="button" onClick={() => entrarDemo(location.hash || '#/painel')}>Ver a demonstração</button>
    </div>
  )
}

type Conteudo = { titulo: string; resumo: string; itens: string[]; exemplo?: ReactNode }
const produtosExemplo = [
  { n: 'Caneca Flamengo', partes: '4 partes · 3 cores', custo: 2380, preco: 8900, margem: 0.62 },
  { n: 'Chaveiro Nossa Senhora', partes: '1 parte · 2 cores', custo: 310, preco: 1500, margem: 0.68 },
  { n: 'Suporte de Fone', partes: '2 partes · 1 cor', custo: 1240, preco: 4500, margem: 0.55 },
]
const pedidosExemplo = [
  { n: '#12 · Ana Souza', etapa: 'Pronto', itens: '10 × Chaveiro Nossa Senhora', total: 15000, receber: 7500 },
  { n: '#13 · Loja Da Bia', etapa: 'Em produção', itens: '2 × Caneca Flamengo', total: 17800, receber: 17800 },
  { n: '#14 · João Lima', etapa: 'Entregue', itens: '1 × Suporte de Fone', total: 4500, receber: 0 },
]
function ExemploCanais() {
  const custo = 600; const margem = 40
  const linhas = CANAIS_SUGERIDOS.filter((c) => c.tipo !== 'loja').map((c, i) => { const canal = { id: String(i), ...c }; const p = precoParaMargem(canal, custo, margem); return { nome: c.nome, p, rec: p === null ? null : recebeItem(canal, p) } })
  return (
    <>
      <p className="note">Exemplo: chaveiro com custo de R$ 6,00 e 40% de margem.</p>
      <Tabela chave={(x) => x.nome} linhas={linhas} colunas={[
        { titulo: 'Canal', cel: (x) => x.nome }, { titulo: 'Preço para 40% de margem', cel: (x) => (x.p === null ? '-' : <strong>{money(x.p)}</strong>) },
        { titulo: 'Você recebe', cel: (x) => (x.rec === null ? '-' : money(x.rec)) }]} />
    </>
  )
}
const CADASTROS: Conteudo = {
  titulo: 'Seus cadastros', resumo: 'Rolos com o preço que você pagou, marcas, cores, fornecedores, impressoras, estoque de insumos e de produtos prontos, e clientes.',
  itens: ['O custo muda quando o preço do rolo muda', 'Desconto automático do filamento e dos insumos ao produzir', 'Aviso de estoque baixo'],
}
const CONTEUDO: Record<string, Conteudo> = {
  personalizador: { titulo: 'Personalizador (em testes)', resumo: 'Coloque nomes em relevo em bases de troféu, peças redondas, chaveiros e outras peças e baixe o .3mf pronto para o fatiador.',
    itens: ['Nome em volta do seu próprio modelo redondo (.3mf ou .stl)', 'Chaveiro com forma pronta (retângulo, coração, estrela...) ou a sua imagem', 'Vários nomes de uma vez, separados por mesa de impressão', 'Peça e nome como partes separadas, para escolher uma cor para cada'] },
  produto: { titulo: 'Produto com partes', resumo: 'Caneca com 4 impressões, várias cores e itens comprados: o custo fecha de ponta a ponta.',
    itens: ['Importe o G-code do fatiador e as partes se preenchem sozinhas', 'Placa com objetos diferentes vira uma parte para cada um', 'Purga e torre de cada cor separadas'],
    exemplo: <Tabela chave={(x) => x.n} linhas={produtosExemplo} colunas={[{ titulo: 'Produto salvo', cel: (x) => x.n }, { titulo: 'Partes', cel: (x) => x.partes },
      { titulo: 'Custo por peça', cel: (x) => money(x.custo) }, { titulo: 'Preço', cel: (x) => money(x.preco) }, { titulo: 'Margem', cel: (x) => `${Math.round(x.margem * 100)}%` }]} /> },
  pedidos: { titulo: 'Pedidos', resumo: 'Do orçamento à entrega: itens, prazo, quanto entra, quanto já foi pago e o lucro de cada pedido.',
    itens: ['Aviso de pedido atrasado', 'Lucro real, já sem as taxas do canal', 'WhatsApp do cliente com a mensagem pronta'],
    exemplo: <Tabela chave={(x) => x.n} linhas={pedidosExemplo} colunas={[{ titulo: 'Pedido', cel: (x) => x.n }, { titulo: 'Etapa', cel: (x) => x.etapa }, { titulo: 'Itens', cel: (x) => x.itens },
      { titulo: 'Total', cel: (x) => money(x.total) }, { titulo: 'A receber', cel: (x) => (x.receber ? money(x.receber) : 'Pago') }]} /> },
  canais: { titulo: 'Canais de venda', resumo: 'Quanto sobra em cada canal (venda direta, Mercado Livre, Shopee, TikTok Shop e lojas) e o preço certo para cada um.',
    itens: ['Aviso de zona morta: preço em que você recebe menos que um pouco abaixo', 'Taxas de cada canal no lucro do pedido', 'Vendas e lucro por canal no mês'], exemplo: <ExemploCanais /> },
  achados: { titulo: 'Achados', resumo: 'Guarde os links de anúncios que chamaram a atenção e o link do STL do mesmo produto, para analisar depois se vale produzir.',
    itens: ['Cole o link do Mercado Livre, Shopee ou outro marketplace', 'Link do MakerWorld, Printables ou outro site de STL ao lado', 'Quem é da sua equipe também guarda links na mesma lista'] },
  anuncios: { titulo: 'Anúncios', resumo: 'Título, descrição e fotos de cada produto para o Mercado Livre e a Shopee, com o pedido para a IA já montado com o seu custo e as taxas do canal.',
    itens: ['Prompt pronto para colar no Claude ou em outra IA, sem custo extra', 'O app separa título, descrição e fotos da resposta', 'Título dentro do limite de cada canal'] },
  consignacao: { titulo: 'Consignação', resumo: 'Peças que você deixa em lojas: o que está em cada loja, quando é o acerto e quanto você recebe.',
    itens: ['Acerto com vendidas e devolvidas', 'Aviso de acerto vencido e de peça parada', 'O que vendeu entra nos seus pedidos'] },
  painel: { titulo: 'Painel', resumo: 'Respostas de produção: quantas peças em N dias, quantas impressoras precisa, quanto filamento comprar, quando a impressora se paga.',
    itens: ['Margem e lucro por hora de máquina de cada produto', 'Registro de produção que desconta o filamento dos rolos', 'Histórico de produções'] },
  financeiro: { titulo: 'Financeiro', resumo: 'O dinheiro real do mês: o que entrou dos pedidos, o que saiu e quanto sobrou para você.',
    itens: ['Compras de filamento entram sozinhas', 'Contas fixas do mês com aviso de atrasada', 'Retirada (pró-labore) separada das despesas'] },
  filamentos: CADASTROS, marcas: CADASTROS, cores: CADASTROS, fornecedores: CADASTROS, estoque: CADASTROS, impressoras: CADASTROS, clientes: CADASTROS, prontos: CADASTROS,
}
const PADRAO: Conteudo = { titulo: 'Disponível com conta', resumo: 'Esta área guarda os seus dados, então precisa de uma conta.', itens: [] }

/** Tela bloqueada sem conta: o que a área faz, um exemplo fixo e o botão para entrar. */
export function TelaBloqueada({ rota, onEntrar, plano }: { rota: string; onEntrar?: () => void; plano?: string }) {
  const c = CONTEUDO[rota] ?? PADRAO
  return (
    <section className="bloqueada">
      <h1>{c.titulo}</h1>
      <p className="lead">{c.resumo}</p>
      {c.itens.length > 0 && <ul>{c.itens.map((i) => <li key={i}>{i}</li>)}</ul>}
      {c.exemplo && <div className="card2 exemplo"><span className="chip">Exemplo</span><p className="note">Só para demonstração: dados fictícios, para você ver como fica quando tiver os seus.</p>{c.exemplo}</div>}
      {plano ? (
        <div className="chamadaconta"><strong>Disponível no plano {plano}</strong><p>O seu plano atual não inclui esta área. Veja o que cada plano libera.</p><a className="btnlink" href="#/planos">Ver planos</a></div>
      ) : <ChamadaConta titulo="Entre para usar" texto="Sem conta, o MakerCusto é só a calculadora, para um cálculo rápido. Com a conta Google você salva seus cálculos e abre as outras áreas. Alguns recursos são dos planos pagos." onEntrar={onEntrar} />}
      <p><a href="#/calculadora">Voltar para a calculadora</a></p>
    </section>
  )
}
