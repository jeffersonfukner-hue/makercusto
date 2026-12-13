// Área administrativa (07/12/2026): tipos e contas puras do painel de decisão. Regras em docs/PLANO_ADMIN.md.
export interface SemanaUso { ini: string; cadastros: number; ativos: number; ativaram: number; voltaram_s2: number; voltaram_s4: number; erros: number }
export interface ResumoAdmin {
  ativacao: string; total_usuarios: number; ativos_7d: number; semanas: SemanaUso[]
  areas: { tela: string; pessoas: number }[]; acoes: { evento: string; vezes: number; pessoas: number }[]
  versoes: { versao: string; pessoas: number }[]; planos: Record<string, number>; tickets_abertos: number
}
export interface UsuarioAdmin { userId: string; email: string; criadoEm: string; ultimoUso: string | null; plano: string; origem: string; areas: string[]; acoes30d: number }
export type StatusTicket = 'aberto' | 'respondendo' | 'resolvido'
export interface Ticket { id: string; userId: string; email: string; texto: string; tela: string; versao: string; aparelho: string; status: StatusTicket; nota: string; criadoEm: string }
export interface ConfigSistema { whatsappSuporte: string; aviso: { texto: string; ate: string | null }; ativacao: string; lancamentoAte: string | null }

export const CONFIG_PADRAO: ConfigSistema = { whatsappSuporte: '5543998650196', aviso: { texto: '', ate: null }, ativacao: 'produto_salvo', lancamentoAte: null }

export const ROTULO_EVENTO: Record<string, string> = {
  produto_salvo: 'Salvou produto', pedido_criado: 'Criou pedido', producao_registrada: 'Registrou produção', extrato_importado: 'Importou extrato',
  movimento_lancado: 'Lançou movimento', dica_aberta: 'Abriu dica', ajuda_pedida: 'Pediu ajuda', erro_salvar: 'Erro ao salvar', calculou: 'Calculou',
}
export const EVENTOS_ATIVACAO = ['produto_salvo', 'pedido_criado', 'producao_registrada', 'movimento_lancado'] as const
export const ROTULO_TELA: Record<string, string> = {
  calculadora: 'Calculadora', produto: 'Produto', pedidos: 'Pedidos', producao: 'Produção', painel: 'Painel', financeiro: 'Financeiro', canais: 'Canais',
  dicas: 'Dicas', achados: 'Achados', clientes: 'Clientes', filamentos: 'Filamentos', impressoras: 'Impressoras', estoque: 'Estoque', prontos: 'Prontos',
  consignacao: 'Consignação', planos: 'Planos', ajuda: 'Ajuda', perfil: 'Perfil', inicio: 'Início',
}

export const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : null)

/** Ativação e retenção das semanas que já fecharam o prazo (7 dias para ativar; 2 e 4 semanas para voltar). */
export function taxas(semanas: SemanaUso[], hoje = new Date()) {
  const fechou = (ini: string, dias: number) => new Date(`${ini}T00:00:00`).getTime() + dias * 86_400_000 <= hoje.getTime()
  const soma = (l: SemanaUso[], k: keyof SemanaUso) => l.reduce((t, s) => t + Number(s[k]), 0)
  const a = semanas.filter((s) => fechou(s.ini, 14)); const r2 = semanas.filter((s) => fechou(s.ini, 14)); const r4 = semanas.filter((s) => fechou(s.ini, 28))
  return {
    ativacao: pct(soma(a, 'ativaram'), soma(a, 'cadastros')),
    retencao2: pct(soma(r2, 'voltaram_s2'), soma(r2, 'cadastros')),
    retencao4: pct(soma(r4, 'voltaram_s4'), soma(r4, 'cadastros')),
  }
}

export const diasDesde = (iso: string | null, hoje = new Date()) => (iso ? Math.floor((hoje.getTime() - new Date(iso).getTime()) / 86_400_000) : null)
/** Sumiu: já usou e não volta há 14 dias ou mais. */
export const sumiu = (u: UsuarioAdmin, hoje = new Date()) => { const d = diasDesde(u.ultimoUso, hoje); return d !== null && d >= 14 }

const csvCel = (x: string | number) => { const t = String(x); return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t }
/** Planilha da lista de usuários (separador ";", abre direto no Excel em português). */
export function usuariosCsv(l: UsuarioAdmin[], hoje = new Date()): string {
  const cab = ['E-mail', 'Cadastro', 'Último uso', 'Dias sem usar', 'Plano', 'Áreas (30 dias)', 'Ações (30 dias)']
  const linhas = l.map((u) => [u.email, u.criadoEm.slice(0, 10), u.ultimoUso?.slice(0, 10) ?? '', diasDesde(u.ultimoUso, hoje) ?? '', u.plano,
    u.areas.map((a) => ROTULO_TELA[a] ?? a).join(', '), u.acoes30d])
  return '﻿' + [cab, ...linhas].map((r) => r.map(csvCel).join(';')).join('\n')
}

export function configDe(linhas: { chave: string; valor: unknown }[]): ConfigSistema {
  const v = Object.fromEntries(linhas.map((l) => [l.chave, l.valor]))
  const zap = typeof v.whatsapp_suporte === 'string' ? v.whatsapp_suporte.replace(/\D/g, '') : ''
  const av = v.aviso && typeof v.aviso === 'object' ? (v.aviso as { texto?: unknown; ate?: unknown }) : {}
  return {
    whatsappSuporte: zap || CONFIG_PADRAO.whatsappSuporte,
    aviso: { texto: typeof av.texto === 'string' ? av.texto.slice(0, 300) : '', ate: typeof av.ate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(av.ate) ? av.ate : null },
    ativacao: typeof v.ativacao === 'string' && (EVENTOS_ATIVACAO as readonly string[]).includes(v.ativacao) ? v.ativacao : CONFIG_PADRAO.ativacao,
    lancamentoAte: lancamentoDe(v.periodo_lancamento),
  }
}
/** O aviso aparece se tem texto e ainda não passou do dia final. */
export const avisoAtivo = (c: ConfigSistema, hojeIso: string) => !!c.aviso.texto.trim() && (!c.aviso.ate || c.aviso.ate >= hojeIso)

/** WhatsApp com DDI: aceita "43 99865-0196" e completa o 55. */
export function normalizarWhats(t: string): string {
  const d = t.replace(/\D/g, '')
  return d.length === 10 || d.length === 11 ? `55${d}` : d
}

/** Lista de espera (11/12/2026): "site" é o e-mail da página inicial (sem conta); "fundador" é a conta Google em Planos > Fundadores do Pro. */
export type OrigemEspera = 'site' | 'fundador'
export type LinhaEspera = { origem: OrigemEspera; chave: string; email: string; criadoEm: string; ordem: number | null }
/** Uma pessoa por e-mail, mesmo que esteja nas duas listas. `desde` é a entrada mais antiga. */
export type PessoaEspera = { email: string; desde: string; site: LinhaEspera | null; fundador: LinhaEspera | null }

export function juntarEspera(linhas: LinhaEspera[]): PessoaEspera[] {
  const m = new Map<string, PessoaEspera>()
  for (const l of linhas) {
    const k = l.email.trim().toLowerCase() || `sem-email:${l.chave}`
    const p = m.get(k) ?? { email: l.email.trim().toLowerCase(), desde: l.criadoEm, site: null, fundador: null }
    p[l.origem] = l
    if (l.criadoEm < p.desde) p.desde = l.criadoEm
    m.set(k, p)
  }
  return [...m.values()].sort((a, b) => b.desde.localeCompare(a.desde))
}

export const ondeEntrou = (p: PessoaEspera) => [p.site && 'Página inicial', p.fundador && `Fundadores${p.fundador.ordem ? ` (nº ${p.fundador.ordem})` : ''}`].filter(Boolean).join(' e ')

export function esperaCsv(l: PessoaEspera[]): string {
  const cab = ['E-mail', 'Desde', 'Onde entrou']
  return '﻿' + [cab, ...l.map((p) => [p.email, p.desde.slice(0, 10), ondeEntrou(p)])].map((r) => r.map(csvCel).join(';')).join('\n')
}
/** Período de lançamento (13/12/2026): último dia em que toda conta usa como Pro (config "periodo_lancamento"). */
function lancamentoDe(v: unknown): string | null {
  const ate = v && typeof v === 'object' ? (v as { ate?: unknown }).ate : null
  return typeof ate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(ate) ? ate : null
}
export const emLancamento = (c: ConfigSistema, hojeIso: string) => !!c.lancamentoAte && c.lancamentoAte >= hojeIso
