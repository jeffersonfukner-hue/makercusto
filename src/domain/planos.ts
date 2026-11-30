// Planos do MakerCusto (aprovados pelo dono em 29/11/2026; plano completo em docs/PLANO_COBRANCA.md).
// Sem conta: só a calculadora. Com conta: Grátis, Comunidade ou Pro. Conta nova ganha 14 dias de Pro (teste).
// A mesma regra vale no banco (gatilhos em supabase/migrations/20261130100000_planos.sql): a tela só explica.
export type Plano = 'gratis' | 'comunidade' | 'pro'
export const PLANOS: { id: Plano; nome: string; resumo: string }[] = [
  { id: 'gratis', nome: 'Grátis', resumo: 'Calculadora completa e até 10 produtos guardados.' },
  { id: 'comunidade', nome: 'Comunidade', resumo: 'Tudo para produzir: G-code, produtos com partes, estoque, painel e onde vender. Seus produtos entram na biblioteca de fichas técnicas.' },
  { id: 'pro', nome: 'Pro', resumo: 'Tudo, mais pedidos, clientes, consignação e lucro por canal. Seus produtos ficam privados.' },
]
export const nomePlano = (p: Plano) => PLANOS.find((x) => x.id === p)!.nome
const ORDEM: Record<Plano, number> = { gratis: 0, comunidade: 1, pro: 2 }

export type Recurso = 'gcode' | 'estoque' | 'canais' | 'painel' | 'pedidos'
/** Plano mínimo de cada recurso. */
export const PLANO_MINIMO: Record<Recurso, Plano> = { gcode: 'comunidade', estoque: 'comunidade', canais: 'comunidade', painel: 'comunidade', pedidos: 'pro' }
export const pode = (p: Plano, r: Recurso) => ORDEM[p] >= ORDEM[PLANO_MINIMO[r]]

export type Limite = 'produtos' | 'rolos' | 'impressoras' | 'produtosComPartes'
export const LIMITES: Record<Plano, Record<Limite, number>> = {
  gratis: { produtos: 10, rolos: 5, impressoras: 1, produtosComPartes: 1 },
  comunidade: { produtos: Infinity, rolos: Infinity, impressoras: Infinity, produtosComPartes: Infinity },
  pro: { produtos: Infinity, rolos: Infinity, impressoras: Infinity, produtosComPartes: Infinity },
}
export const limite = (p: Plano, l: Limite) => LIMITES[p][l]

/** Tela de cada rota e o recurso que ela exige (sem recurso: qualquer conta). */
export const RECURSO_DA_ROTA: Record<string, Recurso | undefined> = {
  pedidos: 'pedidos', clientes: 'pedidos', consignacao: 'pedidos', estoque: 'estoque', prontos: 'estoque', canais: 'canais',
}

export interface Assinatura { plano: Plano; efetivo: Plano; testeAte: string | null; validoAte: string | null }
export const SEM_ASSINATURA: Assinatura = { plano: 'gratis', efetivo: 'gratis', testeAte: null, validoAte: null }
/** Plano em vigor: pago dentro da validade; senão, Pro durante o teste; senão, Grátis. Igual à função plano_efetivo do banco. */
export function planoEfetivo(a: Pick<Assinatura, 'plano' | 'testeAte' | 'validoAte'>, agora = new Date()): Plano {
  if (a.plano !== 'gratis' && (!a.validoAte || Date.parse(a.validoAte) > agora.getTime())) return a.plano
  if (a.testeAte && Date.parse(a.testeAte) > agora.getTime()) return 'pro'
  return 'gratis'
}
export const emTeste = (a: Assinatura, agora = new Date()) => planoEfetivo({ ...a, testeAte: null }, agora) !== 'pro' && planoEfetivo(a, agora) === 'pro' && !!a.testeAte
export const diasRestantes = (iso: string | null, agora = new Date()) => (iso ? Math.max(0, Math.ceil((Date.parse(iso) - agora.getTime()) / 86_400_000)) : 0)

/** Contagem de produtos como o banco faz: nomes diferentes (versões do mesmo nome contam uma vez). */
export const contarProdutos = (nomes: string[]) => new Set(nomes.map((n) => n.trim().toLowerCase())).size
/** Pode guardar mais um produto com este nome? Versão nova de um nome que já existe sempre pode. */
export function cabeProduto(p: Plano, nomesExistentes: string[], nome: string, qual: Limite = 'produtos') {
  const ja = nomesExistentes.some((n) => n.trim().toLowerCase() === nome.trim().toLowerCase())
  return ja || contarProdutos(nomesExistentes) < limite(p, qual)
}

/** Tabela da tela Planos (mesma da seção 3 do plano). */
export const TABELA_PLANOS: { recurso: string; gratis: string; comunidade: string; pro: string }[] = [
  { recurso: 'Calculadora básica e avançada', gratis: 'Sim', comunidade: 'Sim', pro: 'Sim' },
  { recurso: 'Produtos guardados', gratis: 'Até 10', comunidade: 'Sem limite', pro: 'Sem limite' },
  { recurso: 'Rolos e impressoras cadastrados', gratis: '5 rolos, 1 impressora', comunidade: 'Sem limite', pro: 'Sem limite' },
  { recurso: 'Produto com várias partes', gratis: '1 produto', comunidade: 'Sem limite', pro: 'Sem limite' },
  { recurso: 'Importar G-code do fatiador', gratis: 'Não', comunidade: 'Sim', pro: 'Sim' },
  { recurso: 'Painel: respostas de produção e margens', gratis: 'Só o resumo', comunidade: 'Sim', pro: 'Sim' },
  { recurso: 'Estoque de insumos e produtos prontos', gratis: 'Não', comunidade: 'Sim', pro: 'Sim' },
  { recurso: 'Canais de venda e onde vender', gratis: 'Não', comunidade: 'Sim', pro: 'Sim' },
  { recurso: 'Pedidos, clientes e consignação', gratis: 'Não', comunidade: 'Não', pro: 'Sim' },
  { recurso: 'Seus produtos na biblioteca de fichas técnicas (em breve)', gratis: '-', comunidade: 'Sim, só a parte técnica (3 privados)', pro: 'Só os que você publicar' },
]
