// Personalizador (13/12/2026, pedido do dono): nome em relevo em aros de caneca, bases de troféu e outras peças redondas,
// um nome ou vários (lote por mesa), e o .3mf sai pronto para o fatiador. Recurso do Pro, ainda EM TESTES (protótipo).
// O gerador é uma página própria em public/ferramentas/personalizador/ (three.js, roda todo no navegador, sem custo de servidor).
// Aqui ele aparece numa moldura com o aviso de protótipo e o botão de sugestões e problemas (vira ticket na Área administrativa).
// 14/12/2026: a entrada mostra as modalidades em botões grandes (mesmo componente do Início); cada uma tem endereço próprio
// (#/personalizador?m=chaveiro) e abre o gerador com ?modo=... . Modalidade nova = mais uma linha em MODALIDADES.
// Quando sair dos testes, o gerador passa a usar os componentes do app (docs/DECISOES.md, 13/12/2026).
import { useEffect, useRef, useState } from 'react'
import { GradeAtalhos, type Atalho } from './GradeAtalhos'
import { ICONES } from './Icones'
import { PedirAjuda, type AssuntoAjuda } from './VersaoApp'
import { cloud } from './supabase'
import { nomeSugeridoAro } from './domain/perfisPersonalizador'

export const NOME_PERSONALIZADOR = 'Personalizador'
const ENDERECO = './ferramentas/personalizador/index.html'

const FEEDBACK: AssuntoAjuda = {
  titulo: `${NOME_PERSONALIZADOR}: sugestão ou problema`,
  chamada: `Ajude a deixar o ${NOME_PERSONALIZADOR} pronto`, vantagens: ['Cada mensagem é lida', 'Versão e tela vão junto'],
  pergunta: 'Conte o que aconteceu ou o que pode melhorar',
  exemplo: 'Ex.: o nome ficou solto no aro cônico com letra de 12 mm, ou: queria uma modalidade para plaquinha de mesa',
  origem: NOME_PERSONALIZADOR.toLowerCase(),
  tipos: ['Sugestão de melhoria', 'Problema'],
  recebido: 'Recebido, obrigado! Cada sugestão e problema é lido e ajuda a deixar o Personalizador pronto.',
}

export type Modalidade = 'redondas' | 'chaveiro' | 'palavra' | 'ajustar'
export const MODALIDADES: (Atalho & { chave: Modalidade })[] = [
  { chave: 'redondas', nome: 'Peças redondas', sub: 'Aro de caneca, base de troféu, copo', icone: ICONES.aro, href: '#/personalizador?m=redondas' },
  { chave: 'chaveiro', nome: 'Chaveiro', sub: 'Forma pronta ou sua imagem, com furo', icone: ICONES.chaveiro, href: '#/personalizador?m=chaveiro' },
  { chave: 'palavra', nome: 'Palavra decorativa', sub: 'Palavra grande de letras encostadas com frase em relevo', icone: ICONES.palavra, href: '#/personalizador?m=palavra' },
  { chave: 'ajustar', nome: 'Ajustar peça', sub: 'Cortar, aplainar, esticar ou engrossar a base de um STL', icone: ICONES.ajustar, href: '#/personalizador?m=ajustar' },
]
export const modalidadeDoEndereco = (hash: string): Modalidade | null => {
  const m = new URLSearchParams(hash.split('?')[1] ?? '').get('m')
  return MODALIDADES.find((x) => x.chave === m)?.chave ?? null
}

export function Personalizador({ email }: { email: string | null }) {
  const [feedback, setFeedback] = useState(false)
  const [modalidade, setModalidade] = useState(() => modalidadeDoEndereco(location.hash))
  useEffect(() => {
    const ler = () => setModalidade(modalidadeDoEndereco(location.hash))
    addEventListener('hashchange', ler)
    return () => removeEventListener('hashchange', ler)
  }, [])
  const atual = MODALIDADES.find((x) => x.chave === modalidade)
  // Perfis na conta: o gerador (na moldura) usa por aqui. Sem conta ou sem nuvem, não aparece a opção de salvar.
  useEffect(() => {
    const w = window as unknown as { __makercustoPerfis?: unknown }
    const nuvem = cloud
    if (!nuvem || !email) { delete w.__makercustoPerfis; return }
    w.__makercustoPerfis = {
      listar: (tipo: string) => nuvem.perfisPersonalizador.list(tipo),
      salvar: (tipo: string, nome: string, dados: Record<string, unknown>) => nuvem.perfisPersonalizador.save(tipo, nome, dados),
      excluir: (id: string) => nuvem.perfisPersonalizador.remove(id),
      sugerirNome: nomeSugeridoAro,
    }
    return () => { delete w.__makercustoPerfis }
  }, [email])
  return (
    <>
      <div className="personalizador-aviso" role="note">
        <p><span className="tag selo">Em testes</span> <strong>Protótipo.</strong> O {NOME_PERSONALIZADOR} ainda está sendo testado: confira a prévia e o arquivo no fatiador antes de imprimir em quantidade. Comece por uma peça.</p>
        <button type="button" onClick={() => setFeedback(true)}>{ICONES.mensagem}<span>Sugerir melhoria ou relatar problema</span></button>
      </div>
      {atual ? (
        <>
          <p className="personalizador-volta"><a className="botao" href="#/personalizador">← Modalidades</a> <strong>{atual.nome}</strong></p>
          <Moldura modalidade={atual.chave} titulo={atual.nome} />
        </>
      ) : (
        <section className="inicio-bloco" aria-labelledby="personalizador-escolha">
          <h2 id="personalizador-escolha">O que você quer personalizar?</h2>
          <GradeAtalhos itens={MODALIDADES} />
          <p className="note">Mais modalidades entram aqui com o tempo. Tem uma ideia? Use "Sugerir melhoria".</p>
        </section>
      )}
      {feedback && <PedirAjuda email={email} assunto={{ ...FEEDBACK, origem: [FEEDBACK.origem, atual?.chave].filter(Boolean).join(' / ') }} onClose={() => setFeedback(false)} />}
    </>
  )
}

// Moldura do gerador. Celular: cresce com o conteúdo (uma rolagem só, a da página). Computador: altura da tela, com rolagem própria,
// para a prévia 3D ficar parada ao lado do formulário.
function Moldura({ modalidade, titulo }: { modalidade: Modalidade; titulo: string }) {
  const moldura = useRef<HTMLIFrameElement>(null)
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
  }, [modalidade])
  return <iframe key={modalidade} ref={moldura} className="personalizador-moldura" src={`${ENDERECO}?modo=${modalidade}`} title={`${NOME_PERSONALIZADOR}: ${titulo}`} />
}
