// Personalizador (13/12/2026, pedido do dono): nome em relevo em aros de caneca, bases de troféu e outras peças redondas,
// um nome ou vários (lote por mesa), e o .3mf sai pronto para o fatiador. Recurso do Pro, ainda EM TESTES (protótipo).
// O gerador é uma página própria em public/ferramentas/personalizador/ (three.js, roda todo no navegador, sem custo de servidor).
// Aqui ele aparece numa moldura com o aviso de protótipo e o botão de sugestões e problemas (vira ticket na Área administrativa).
// Quando sair dos testes, o gerador passa a usar os componentes do app (docs/DECISOES.md, 13/12/2026).
import { useEffect, useRef, useState } from 'react'
import { ICONES } from './Icones'
import { PedirAjuda, type AssuntoAjuda } from './VersaoApp'

export const NOME_PERSONALIZADOR = 'Personalizador'
const ENDERECO = './ferramentas/personalizador/index.html'

const FEEDBACK: AssuntoAjuda = {
  titulo: `${NOME_PERSONALIZADOR}: sugestão ou problema`,
  chamada: `Ajude a deixar o ${NOME_PERSONALIZADOR} pronto`, vantagens: ['Cada mensagem é lida', 'Versão e tela vão junto'],
  pergunta: 'Conte o que aconteceu ou o que pode melhorar',
  exemplo: 'Ex.: o nome ficou solto no aro cônico com letra de 12 mm, ou: queria um modo para chaveiro',
  origem: NOME_PERSONALIZADOR.toLowerCase(),
  tipos: ['Sugestão de melhoria', 'Problema'],
  recebido: 'Recebido, obrigado! Cada sugestão e problema é lido e ajuda a deixar o Personalizador pronto.',
}

export function Personalizador({ email }: { email: string | null }) {
  const [feedback, setFeedback] = useState(false)
  const moldura = useRef<HTMLIFrameElement>(null)
  // Celular: a moldura cresce com o conteúdo (uma rolagem só, a da página). Computador: altura da tela, com rolagem própria,
  // para a prévia 3D ficar parada ao lado do formulário.
  useEffect(() => {
    const el = moldura.current
    if (!el) return
    let ro: ResizeObserver | null = null
    const ajustar = () => {
      const doc = el.contentDocument
      if (!doc) return
      el.style.height = matchMedia('(min-width: 900px)').matches ? '' : `${doc.documentElement.scrollHeight}px`
    }
    const aoCarregar = () => {
      ro?.disconnect()
      const doc = el.contentDocument
      if (!doc || typeof ResizeObserver === 'undefined') return
      ro = new ResizeObserver(ajustar)
      ro.observe(doc.documentElement)
      ajustar()
    }
    el.addEventListener('load', aoCarregar)
    window.addEventListener('resize', ajustar)
    if (el.contentDocument?.readyState === 'complete') aoCarregar()
    return () => { el.removeEventListener('load', aoCarregar); window.removeEventListener('resize', ajustar); ro?.disconnect() }
  }, [])
  return (
    <>
      <div className="personalizador-aviso" role="note">
        <p><span className="tag selo">Em testes</span> <strong>Protótipo.</strong> O {NOME_PERSONALIZADOR} ainda está sendo testado: confira a prévia e o arquivo no fatiador antes de imprimir em quantidade. Comece por uma peça.</p>
        <button type="button" onClick={() => setFeedback(true)}>{ICONES.mensagem}<span>Sugerir melhoria ou relatar problema</span></button>
      </div>
      <iframe ref={moldura} className="personalizador-moldura" src={ENDERECO} title={`${NOME_PERSONALIZADOR}: gerador de nomes em relevo`} />
      {feedback && <PedirAjuda email={email} assunto={FEEDBACK} onClose={() => setFeedback(false)} />}
    </>
  )
}
