// Botão "Aa" (23/12/2026, dono): troca maiúsculas e minúsculas do texto já digitado. A regra mora em `domain/texto.ts`.
// O app usa pelo `CaixaTexto` (Campos.tsx); o MakerMolde e a tela antiga da caneca usam pelo `montarCaixa` (__makercustoCaixa).
import { mudarCaixa, OPCOES_CAIXA, type Caixa } from './domain/texto'

type Campo = HTMLInputElement | HTMLTextAreaElement
/** Texto de antes da primeira troca, para "Voltar como estava". Vale até a pessoa digitar de novo. */
export type MemoriaCaixa = { antes: string; depois: string }
export const VOLTAR = 'voltar'
export const TITULO_CAIXA = 'Maiúsculas e minúsculas'

// Escreve como se a pessoa tivesse digitado: a tela (React ou não) recebe o mesmo aviso de sempre.
function escrever(campo: Campo, texto: string) {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(campo), 'value')!.set!.call(campo, texto)
  campo.dispatchEvent(new (campo.ownerDocument.defaultView as Window & typeof globalThis).Event('input', { bubbles: true }))
}

export function trocarCaixa(campo: Campo, opcao: string, memoria: MemoriaCaixa | null): MemoriaCaixa | null {
  const atual = campo.value
  const valida = memoria?.depois === atual ? memoria : null
  if (opcao === VOLTAR) { if (valida) escrever(campo, valida.antes); return null }
  const max = campo.maxLength
  const novo = mudarCaixa(atual, opcao as Caixa)
  const depois = max > 0 ? novo.slice(0, max) : novo
  if (depois === atual) return valida
  escrever(campo, depois)
  return { antes: valida?.antes ?? atual, depois }
}

/** O mesmo botão para páginas fora do React. `aoAbrir` roda antes da troca (ex.: guardar o passo do desfazer). */
export function montarCaixa(campo: Campo, rotulo: string, aoAbrir?: () => void): HTMLSelectElement {
  const doc = campo.ownerDocument, sel = doc.createElement('select')
  sel.className = 'caixatexto'; sel.title = TITULO_CAIXA; sel.setAttribute('aria-label', `${TITULO_CAIXA}: ${rotulo}`)
  const opcao = (value: string, texto: string) => { const o = doc.createElement('option'); o.value = value; o.textContent = texto; sel.append(o); return o }
  opcao('', 'Aa').hidden = true
  for (const o of OPCOES_CAIXA) opcao(o.value, o.label)
  opcao(VOLTAR, 'Voltar como estava')
  let memoria: MemoriaCaixa | null = null
  sel.addEventListener('change', () => { const v = sel.value; sel.value = ''; aoAbrir?.(); memoria = trocarCaixa(campo, v, memoria) })
  return sel
}
