// Registro de uso enxuto (área administrativa, 07/12/2026). Só com conta; nunca guarda conteúdo (cálculos, clientes, valores).
// Telas e "entrou" contam uma vez por dia; ações, no máximo uma por minuto do mesmo tipo. Falha de rede não atrapalha o app.
import { versaoApp } from './domain/suporte'

export type Evento = 'entrou' | 'tela' | 'produto_salvo' | 'pedido_criado' | 'producao_registrada' | 'extrato_importado' | 'movimento_lancado'
  | 'dica_aberta' | 'ajuda_pedida' | 'erro_salvar' | 'calculou'
type Enviar = (e: { evento: Evento; tela: string | null; versao: string }) => Promise<void>

let enviar: Enviar | null = null
const vistos = new Map<string, number>()

/** O App liga o registro quando a pessoa entra na conta e desliga quando sai. */
export function configurarRegistro(fn: Enviar | null) { enviar = fn; vistos.clear() }

export function registrar(evento: Evento, tela: string | null = null, agora = Date.now()) {
  if (!enviar) return
  const dia = new Date(agora).toISOString().slice(0, 10)
  const porDia = evento === 'tela' || evento === 'entrou'
  const chave = porDia ? `${evento}:${tela ?? ''}:${dia}` : evento
  const ult = vistos.get(chave)
  if (porDia ? ult !== undefined : ult !== undefined && agora - ult < 60_000) return
  if (porDia) { try { const k = `makercusto:ev:${chave}`; if (localStorage.getItem(k)) { vistos.set(chave, agora); return } localStorage.setItem(k, '1') } catch { /* sem armazenamento */ } }
  vistos.set(chave, agora)
  void enviar({ evento, tela: tela ? tela.slice(0, 40) : null, versao: versaoApp().versao }).catch(() => {})
}
