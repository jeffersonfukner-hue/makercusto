// Planos do MakerCusto (aprovados pelo dono em 29/11/2026; plano completo em docs/PLANO_COBRANCA.md).
// Sem conta: só a calculadora. Com conta: Grátis, Comunidade ou Pro. Conta nova ganha 7 dias de Comunidade (teste); o Pro só pago (decisão do dono, 30/11/2026).
// A mesma regra vale no banco (gatilhos em supabase/migrations/20261130100000_planos.sql): a tela só explica.
export type Plano = 'gratis' | 'comunidade' | 'pro'
// destaques: 3 linhas curtas para os cartões (tela Planos e página inicial). A tabela completa é TABELA_PLANOS.
export const PLANOS: { id: Plano; nome: string; resumo: string; destaques: string[] }[] = [
  { id: 'gratis', nome: 'Grátis', resumo: 'Calculadora completa, até 10 produtos guardados e um gostinho do resto, com limite por dia.',
    destaques: ['Calculadora básica e avançada', 'Até 10 produtos, 5 rolos e 1 impressora', 'G-code e Personalizador: 3 por dia'] },
  { id: 'comunidade', nome: 'Comunidade', resumo: 'Tudo para produzir: G-code, produtos com partes, estoque, painel e onde vender. Seus produtos entram na biblioteca de fichas técnicas.',
    destaques: ['Produtos, rolos e impressoras sem limite', 'G-code sem limite e produtos com várias partes', 'Estoque, painel completo e canais de venda'] },
  { id: 'pro', nome: 'Pro', resumo: 'Tudo, sem limite por dia, mais pedidos, clientes, consignação, lucro por canal e controle financeiro. Seus produtos ficam privados.',
    destaques: ['Tudo do Comunidade, sem limite por dia', 'Pedidos, clientes, produção e consignação', 'Financeiro: contas, cartões, sócios e resultado do mês'] },
]
export const nomePlano = (p: Plano) => PLANOS.find((x) => x.id === p)!.nome
const ORDEM: Record<Plano, number> = { gratis: 0, comunidade: 1, pro: 2 }

export type Recurso = 'gcode' | 'estoque' | 'canais' | 'painel' | 'pedidos' | 'financeiro' | 'personalizador'
/** Plano mínimo de cada recurso. */
// 13/12/2026: G-code e Personalizador entram em todos os planos, com limite por dia abaixo do Pro (LIMITE_DIARIO).
export const PLANO_MINIMO: Record<Recurso, Plano> = { gcode: 'gratis', estoque: 'comunidade', canais: 'comunidade', painel: 'comunidade', pedidos: 'pro', financeiro: 'pro', personalizador: 'gratis' }
export const pode = (p: Plano, r: Recurso) => ORDEM[p] >= ORDEM[PLANO_MINIMO[r]]

export type Limite = 'produtos' | 'rolos' | 'impressoras' | 'produtosComPartes' | 'anuncios'
export const LIMITES: Record<Plano, Record<Limite, number>> = {
  gratis: { produtos: 10, rolos: 5, impressoras: 1, produtosComPartes: 1, anuncios: 1 },
  comunidade: { produtos: Infinity, rolos: Infinity, impressoras: Infinity, produtosComPartes: Infinity, anuncios: Infinity },
  pro: { produtos: Infinity, rolos: Infinity, impressoras: Infinity, produtosComPartes: Infinity, anuncios: Infinity },
}
export const limite = (p: Plano, l: Limite) => LIMITES[p][l]

/** Tela de cada rota e o recurso que ela exige (sem recurso: qualquer conta). */
export const RECURSO_DA_ROTA: Record<string, Recurso | undefined> = {
  pedidos: 'pedidos', producao: 'pedidos', clientes: 'pedidos', consignacao: 'pedidos', estoque: 'estoque', prontos: 'estoque', canais: 'canais', financeiro: 'financeiro', // Achados: todas as contas, com limite de leitura por dia
  personalizador: 'personalizador',
}

/** Ações com limite por dia (13/12/2026, aprovado pelo dono). null: sem limite. Igual à função limite_diario do banco. */
export type RecursoDiario = 'personalizador' | 'gcode' | 'anuncio'
export const LIMITE_DIARIO: Record<Plano, Record<RecursoDiario, number | null>> = {
  gratis: { personalizador: 3, gcode: 3, anuncio: 5 },
  comunidade: { personalizador: 10, gcode: null, anuncio: 20 },
  pro: { personalizador: null, gcode: null, anuncio: null },
}
export const NOME_USO: Record<RecursoDiario, { acao: string; plural: string; artigo: 'os' | 'as' }> = {
  personalizador: { acao: 'gerar no Personalizador', plural: 'arquivos do Personalizador', artigo: 'os' },
  gcode: { acao: 'importar G-code', plural: 'importações de G-code', artigo: 'as' },
  anuncio: { acao: 'ler anúncio', plural: 'leituras de anúncio', artigo: 'as' },
}
/** Texto quando passa do limite do dia. */
export const textoLimite = (r: RecursoDiario, limite: number, plano: Plano) =>
  `Você já usou ${NOME_USO[r].artigo} ${limite} ${NOME_USO[r].plural} de hoje no plano ${nomePlano(plano)}. Amanhã libera de novo, ou veja o Pro, que não tem limite.`
/** Contagem depois de usar (só quando tem limite). */
export const textoUsado = (r: RecursoDiario, usados: number, limite: number) => `${NOME_USO[r].plural[0].toUpperCase()}${NOME_USO[r].plural.slice(1)} hoje: ${usados} de ${limite}.`

/** Situação da cobrança (vem do aviso do provedor de pagamento). */
export type Situacao = 'ativa' | 'atrasada' | 'cancelada'
/** Forma de pagamento escolhida no provedor. Cartão e Pix Automático renovam sozinhos. */
/** Sem boleto (decisão do dono, 29/11/2026): leva dias para compensar; Pix libera na hora. */
export type Forma = 'cartao' | 'pix_automatico' | 'pix'
export const NOME_FORMA: Record<Forma, string> = { cartao: 'Cartão de crédito', pix_automatico: 'Pix Automático', pix: 'Pix' }
/** Plano anual: 12 meses pelo preço de 10 (decisão do dono, 29/11/2026). */
export const ANUAL_PAGA_MESES = 10
export const precoAnual = (mensalCentavos: number) => mensalCentavos * ANUAL_PAGA_MESES
/** Preço mensal em centavos (aprovado pelo dono em 30/11/2026). */
export const PRECO_MENSAL: Record<Exclude<Plano, 'gratis'>, number> = { comunidade: 1490, pro: 2990 }
export const renovaSozinho = (f: Forma | null) => f === 'cartao' || f === 'pix_automatico'
/** Dias depois do vencimento em que o plano pago continua liberado (hipótese, docs/PLANO_COBRANCA.md). */
export const TOLERANCIA_DIAS = 5

export interface Assinatura {
  plano: Plano; efetivo: Plano; testeAte: string | null; validoAte: string | null
  situacao?: Situacao; forma?: Forma | null
}
export const SEM_ASSINATURA: Assinatura = { plano: 'gratis', efetivo: 'gratis', testeAte: null, validoAte: null }
const DIA = 86_400_000
/** Fim do plano pago: validade mais a tolerância (cancelada não tem tolerância). Nulo = sem prazo. */
export function fimPago(a: Pick<Assinatura, 'validoAte' | 'situacao'>): number | null {
  if (!a.validoAte) return null
  return Date.parse(a.validoAte) + (a.situacao === 'cancelada' ? 0 : TOLERANCIA_DIAS * DIA)
}
/** Dias do teste da conta nova e o plano liberado nele. */
export const TESTE_DIAS = 7
export const PLANO_TESTE: Plano = 'comunidade'
/** Plano em vigor: pago dentro da validade (com tolerância); senão, Comunidade durante o teste; senão, Grátis. Igual à função plano_efetivo do banco. */
export function planoEfetivo(a: Pick<Assinatura, 'plano' | 'testeAte' | 'validoAte' | 'situacao'>, agora = new Date()): Plano {
  const fim = fimPago(a)
  if (a.plano !== 'gratis' && (fim === null || fim > agora.getTime())) return a.plano
  if (a.testeAte && Date.parse(a.testeAte) > agora.getTime()) return PLANO_TESTE
  return 'gratis'
}
/** Em teste: dentro do prazo do teste e sem plano pago valendo. */
export const emTeste = (a: Assinatura, agora = new Date()) => !!a.testeAte && Date.parse(a.testeAte) > agora.getTime() && planoEfetivo({ ...a, testeAte: null }, agora) === 'gratis'
export const diasRestantes = (iso: string | null, agora = new Date()) => (iso ? Math.max(0, Math.ceil((Date.parse(iso) - agora.getTime()) / 86_400_000)) : 0)

const dia = (ms: number) => new Date(ms).toISOString().slice(0, 10).split('-').reverse().slice(0, 2).join('/')
const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios.replace('N', String(n)))
/** O que fazer no aviso: assinar, pagar a cobrança em aberto ou trocar o cartão. */
export type AcaoAviso = 'planos' | 'pagar' | 'cartao'
export interface AvisoAssinatura { nivel: 'info' | 'alerta'; texto: string; acao: AcaoAviso }
/** Aviso do topo sobre teste, vencimento, atraso e cancelamento. Nulo: nada a avisar. */
export function avisoAssinatura(a: Assinatura | null, agora = new Date()): AvisoAssinatura | null {
  if (!a) return null
  const t = agora.getTime()
  if (emTeste(a, agora)) {
    const d = diasRestantes(a.testeAte, agora)
    if (d <= 1) return { nivel: 'alerta', texto: 'Último dia do teste do plano Comunidade. Assine para continuar com G-code, estoque e painel.', acao: 'planos' }
    if (d <= 3) return { nivel: 'alerta', texto: `Teste do plano Comunidade: ${plural(d, 'falta 1 dia', 'faltam N dias')}. Depois, a conta segue no Grátis.`, acao: 'planos' }
    return { nivel: 'info', texto: `Teste do plano Comunidade: faltam ${d} dias.`, acao: 'planos' }
  }
  if (a.plano === 'gratis' || !a.validoAte) return null
  const vence = Date.parse(a.validoAte), fim = fimPago(a)!
  if (fim <= t) return null // já voltou ao Grátis
  if (a.situacao === 'cancelada') return { nivel: 'info', texto: `Assinatura cancelada. O plano ${nomePlano(a.plano)} segue até ${dia(vence)}.`, acao: 'planos' }
  if (a.situacao === 'atrasada' || vence <= t) {
    if (a.forma === 'cartao') return { nivel: 'alerta', texto: `Não conseguimos cobrar seu cartão. O plano continua até ${dia(fim)}.`, acao: 'cartao' }
    return { nivel: 'alerta', texto: `Pagamento pendente. O plano continua até ${dia(fim)}.`, acao: 'pagar' }
  }
  const d = Math.ceil((vence - t) / DIA)
  if (!renovaSozinho(a.forma ?? null) && d <= 3) return { nivel: 'info', texto: `Sua assinatura vence ${d <= 1 ? 'amanhã' : `em ${d} dias`}.`, acao: 'pagar' }
  return null
}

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
  { recurso: 'Importar G-code do fatiador (com a ficha de impressão)', gratis: '3 por dia', comunidade: 'Sem limite', pro: 'Sem limite' },
  { recurso: 'Painel: respostas de produção e margens', gratis: 'Só o resumo', comunidade: 'Sim', pro: 'Sim' },
  { recurso: 'Estoque de insumos e produtos prontos', gratis: 'Não', comunidade: 'Sim', pro: 'Sim' },
  { recurso: 'Anúncios para Mercado Livre e Shopee (prompt pronto para IA)', gratis: '1 produto, para testar', comunidade: 'Sem limite', pro: 'Sem limite' },
  { recurso: 'Canais de venda e onde vender', gratis: 'Não', comunidade: 'Sim', pro: 'Sim' },
  { recurso: 'Pedidos, clientes e consignação', gratis: 'Não', comunidade: 'Não', pro: 'Sim' },
  { recurso: 'Controle financeiro: despesas, contas fixas e resultado do mês', gratis: 'Não', comunidade: 'Não', pro: 'Sim' },
  { recurso: 'Personalizador: nome em relevo em aros, troféus, chaveiros e outras peças, em lote (em testes)', gratis: '3 arquivos por dia', comunidade: '10 arquivos por dia', pro: 'Sem limite' },
  { recurso: 'Achados: ler anúncio do Mercado Livre (link ou atalho do navegador)', gratis: '5 por dia', comunidade: '20 por dia', pro: 'Sem limite' },
  { recurso: 'Seus produtos na biblioteca de fichas técnicas (em breve)', gratis: '-', comunidade: 'Sim, só a parte técnica (3 privados)', pro: 'Só os que você publicar' },
]
