// Cliente que também é fornecedor (e o contrário): linha na ficha com link para o outro cadastro, ou botão que cria o outro com os mesmos dados.
import { useEffect, useRef } from 'react'
import { ABRIR_CADASTRO } from './domain/contatos'
import { foldText } from './domain/texto'
import { ICONES } from './Icones'

type Papel = 'cliente' | 'fornecedor'
const ROTA: Record<Papel, string> = { cliente: '#/clientes', fornecedor: '#/fornecedores' }

/** Leva para a tela do outro papel já com o cadastro aberto. */
export const irPara = (papel: Papel, nome: string) => { try { sessionStorage.setItem(ABRIR_CADASTRO, `${papel}:${nome}`) } catch { /* sem armazenamento */ } location.hash = ROTA[papel] }

/** Na chegada, abre o cadastro pedido pela outra tela (espera a lista carregar). */
export function useAbrirCadastro<T extends { id: string }>(papel: Papel, lista: T[], nome: (x: T) => string, abrir: (id: string) => void) {
  const feito = useRef(false)
  useEffect(() => {
    if (feito.current) return
    let pedido = ''
    try { pedido = sessionStorage.getItem(ABRIR_CADASTRO) ?? '' } catch { return }
    if (!pedido.startsWith(`${papel}:`)) { feito.current = true; return }
    const alvo = lista.find((x) => foldText(nome(x)) === foldText(pedido.slice(papel.length + 1)))
    if (!alvo) return // a lista da nuvem ainda pode chegar
    feito.current = true
    try { sessionStorage.removeItem(ABRIR_CADASTRO) } catch { /* sem armazenamento */ }
    abrir(alvo.id)
  }, [lista]) // eslint-disable-line react-hooks/exhaustive-deps
}

/** Linha da ficha: "Também é fornecedor: Nome (abrir)". Sem par, vazia (a ficha some com a linha). */
export function linhaTambem(papel: Papel, par: { nome: string } | undefined) {
  return { rotulo: `Também é ${papel}`, valor: par ? <a href={ROTA[papel]} onClick={(e) => { e.preventDefault(); irPara(papel, par.nome) }}>{par.nome} (abrir)</a> : '' }
}

/** Botão da ficha que cria o outro cadastro com os mesmos dados. */
export function BotaoTambem({ papel, onCriar }: { papel: Papel; onCriar: () => void }) {
  return <button type="button" onClick={onCriar}>{ICONES.mais}<span>Também é {papel}</span></button>
}
