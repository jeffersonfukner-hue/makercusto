// Personalizador (13/12/2026, pedido do dono): nome em relevo em aros de caneca, bases de troféu e outras peças redondas,
// um nome ou vários (lote por mesa), e o .3mf sai pronto para o fatiador. Recurso do Pro, ainda EM TESTES (protótipo).
// O gerador é uma página própria em public/ferramentas/personalizador/ (three.js, roda todo no navegador, sem custo de servidor).
// Aqui ele aparece numa moldura com o aviso de protótipo e o botão de sugestões e problemas (vira ticket na Área administrativa).
// 14/12/2026: a entrada mostra as modalidades em botões grandes (mesmo componente do Início); cada uma tem endereço próprio
// (#/personalizador?m=chaveiro) e abre o gerador com ?modo=... . Modalidade nova = mais uma linha em MODALIDADES.
// Quando sair dos testes, o gerador passa a usar os componentes do app (docs/DECISOES.md, 13/12/2026).
import { montarCaixa } from './caixa'
import { trocarTema } from './Temas'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { GradeAtalhos, type Atalho } from './GradeAtalhos'
import { ICONES } from './Icones'
import { PedirAjuda, type AssuntoAjuda } from './VersaoApp'
import { cloud } from './supabase'
import { baixarArquivo } from './baixarArquivo'
import { nomeSugeridoAro } from './domain/perfisPersonalizador'

// 22/12/2026 (dono): virou o MakerMolde. O endereço continua #/personalizador para não quebrar links nem o limite por dia.
export const NOME_PERSONALIZADOR = 'MakerMolde'
const ENDERECO = './ferramentas/personalizador/index.html'

const FEEDBACK: AssuntoAjuda = {
  titulo: `${NOME_PERSONALIZADOR}: sugestão ou problema`,
  chamada: `Ajude a deixar o ${NOME_PERSONALIZADOR} pronto`, vantagens: ['Cada mensagem é lida', 'Versão e tela vão junto'],
  pergunta: 'Conte o que aconteceu ou o que pode melhorar',
  exemplo: 'Ex.: o nome ficou solto na base do troféu com letra de 12 mm, ou: queria um modelo de topo de bolo',
  origem: NOME_PERSONALIZADOR.toLowerCase(),
  tipos: ['Sugestão de melhoria', 'Problema'],
  recebido: 'Recebido, obrigado! Cada sugestão e problema é lido e ajuda a deixar o MakerMolde pronto.',
}

// Modelos no layout novo: abrem em tela cheia (public/ferramentas/makermolde). Modelo novo = uma linha aqui e em MODELOS da página.
export type Molde = 'chaveiro' | 'chaveiro-logo' | 'placa' | 'letra' | 'palavra' | 'alfabeto' | 'caixa' | 'redonda' | 'ajustar' | 'caneca' | 'pasta' | 'meus'
// Chaveiros (01/01/2027, dono) têm área própria, com dois caminhos. Os dois abrem o mesmo modelo.
export const CHAVEIROS: (Atalho & { chave: Molde })[] = [
  { chave: 'chaveiro', nome: 'Montar chaveiro', sub: 'Texto e imagens juntos, na forma que quiser', icone: ICONES.chaveiro, href: '#/personalizador?m=chaveiro' },
  { chave: 'chaveiro-logo', nome: 'Minha logo vira chaveiro', sub: 'Envie a logo e ela já sai com borda e furo', icone: ICONES.imagem, href: '#/personalizador?m=chaveiro-logo' },
]
export const MOLDES: (Atalho & { chave: Molde })[] = [
  { chave: 'placa', nome: 'Placa de mesa', sub: 'Nome, cargo ou aviso, com pé de encaixe', icone: ICONES.placa, href: '#/personalizador?m=placa' },
  { chave: 'palavra', nome: 'Palavra decorativa', sub: 'Palavra grande com uma frase na frente', icone: ICONES.palavra, href: '#/personalizador?m=palavra' },
  { chave: 'letra', nome: 'Letra com nome', sub: 'Inicial grande com o nome na frente', icone: ICONES.letra, href: '#/personalizador?m=letra' },
  { chave: 'alfabeto', nome: 'Alfabeto', sub: 'Letras soltas, números, acentos e pontuação', icone: ICONES.alfabeto, href: '#/personalizador?m=alfabeto' },
  { chave: 'caixa', nome: 'Caixa', sub: 'Na medida do que vai dentro, para guardar ou embalar', icone: ICONES.caixa, href: '#/personalizador?m=caixa' },
  { chave: 'redonda', nome: 'Peça redonda', sub: 'Nome em volta de base de troféu, pote ou da sua peça', icone: ICONES.aro, href: '#/personalizador?m=redonda' },
  { chave: 'ajustar', nome: 'Ajustar peça', sub: 'Cortar, esticar, furar ou aumentar um STL seu', icone: ICONES.ajustar, href: '#/personalizador?m=ajustar' },
  { chave: 'meus', nome: 'Meus modelos', sub: 'O que você já fez, para abrir de novo como estava', icone: ICONES.produtos, href: '#/personalizador?m=meus' },
]
// Caneca (22/12/2026, dono): os aros são produto dele, então só a conta do dono vê. A página do MakerMolde confere de novo (__makercustoAros).
export const MOLDE_CANECA: Atalho & { chave: Molde } = { chave: 'caneca', nome: 'Caneca', sub: 'Aro reto, cônico ou personalizado, com o nome', icone: ICONES.aro, href: '#/personalizador?m=caneca', selo: 'Só você' }
// Minha pasta (24/12/2026, dono): catálogo dos arquivos que já estão no computador. Página própria (pasta.html), por enquanto só para o dono.
export const MOLDE_PASTA: Atalho & { chave: Molde } = { chave: 'pasta', nome: 'Minha pasta', sub: 'Veja e organize os STL e 3MF do computador', icone: ICONES.arquivo, href: '#/personalizador?m=pasta', selo: 'Só você' }
export const moldesDe = (dono: boolean) => (dono ? [MOLDE_PASTA, MOLDE_CANECA, ...MOLDES] : MOLDES)
export const moldeDoEndereco = (hash: string, dono = false): Molde | null => {
  const p = new URLSearchParams(hash.split('?')[1] ?? '').get('m')
  const m = p === 'redondas' ? 'redonda' : p // endereço antigo
  return [...CHAVEIROS, ...moldesDe(dono)].find((x) => x.chave === m)?.chave ?? null
}
// Ferramentas que ainda estão no layout antigo. Cada uma sai daqui quando o MakerMolde fizer tudo o que ela faz.
export type Modalidade = 'caneca-antiga'
export const MODALIDADES: (Atalho & { chave: Modalidade })[] = []
// A tela antiga dos aros fica à mão, só para o dono, até a nova ser aprovada em impressão.
export const MODALIDADE_CANECA: Atalho & { chave: Modalidade } = { chave: 'caneca-antiga', nome: 'Caneca (tela antiga)', sub: 'Fica até a nova passar no teste de impressão', icone: ICONES.aro, href: '#/personalizador?m=caneca-antiga', selo: 'Só você' }
export const modalidadesDe = (dono: boolean) => (dono ? [MODALIDADE_CANECA, ...MODALIDADES] : MODALIDADES)
export const modalidadeDoEndereco = (hash: string, dono = false): Modalidade | null => {
  const m = new URLSearchParams(hash.split('?')[1] ?? '').get('m')
  return modalidadesDe(dono).find((x) => x.chave === m)?.chave ?? null
}

export function Personalizador({ email, dono = false, onPreco }: { email: string | null; dono?: boolean; onPreco?: (p: PecaParaPreco) => void }) {
  const [feedback, setFeedback] = useState(false)
  const [modalidade, setModalidade] = useState(() => modalidadeDoEndereco(location.hash, dono))
  useEffect(() => {
    const ler = () => { setModalidade(modalidadeDoEndereco(location.hash, dono)); setMolde(moldeDoEndereco(location.hash, dono)) }
    ler()
    addEventListener('hashchange', ler)
    return () => removeEventListener('hashchange', ler)
  }, [dono])
  // O gerador só mostra os aros quando esta marca existe. Vai antes da moldura aparecer.
  ;(window as unknown as { __makercustoAros?: boolean }).__makercustoAros = dono
  // Botão "Aa" dos campos de nome: o gerador usa o mesmo do app.
  ;(window as unknown as { __makercustoCaixa?: typeof montarCaixa }).__makercustoCaixa = montarCaixa
  const [molde, setMolde] = useState(() => moldeDoEndereco(location.hash, dono))
  const atual = modalidadesDe(dono).find((x) => x.chave === modalidade)
  // Perfis na conta: o gerador (na moldura) usa por aqui. Sem conta ou sem nuvem, não aparece a opção de salvar.
  useEffect(() => {
    const w = window as unknown as { __makercustoPerfis?: unknown; __makercustoModelos?: unknown }
    const nuvem = cloud
    if (!nuvem || !email) { delete w.__makercustoPerfis; delete w.__makercustoModelos; return }
    // Meus modelos na conta. "conta" separa o que é de cada pessoa quando duas usam o mesmo navegador.
    w.__makercustoModelos = { conta: email, ...nuvem.modelosMolde }
    w.__makercustoPerfis = {
      listar: (tipo: string) => nuvem.perfisPersonalizador.list(tipo),
      salvar: (tipo: string, nome: string, dados: Record<string, unknown>) => nuvem.perfisPersonalizador.save(tipo, nome, dados),
      excluir: (id: string) => nuvem.perfisPersonalizador.remove(id),
      sugerirNome: nomeSugeridoAro,
    }
    return () => { delete w.__makercustoPerfis; delete w.__makercustoModelos }
  }, [email])
  if (molde) return <MoldeCheio molde={molde} onPreco={onPreco} />
  return (
    <>
      <div className="personalizador-aviso" role="note">
        <p><span className="tag selo">Em testes</span> <strong>Em construção.</strong> Confira a peça no fatiador antes de imprimir e comece por uma só.</p>
        <button type="button" onClick={() => setFeedback(true)}>{ICONES.mensagem}<span>Sugerir melhoria ou relatar problema</span></button>
      </div>
      {atual ? (
        <>
          <p className="personalizador-volta"><a className="botao" href="#/personalizador">← Modelos</a> <strong>{atual.nome}</strong></p>
          <Moldura modalidade={atual.chave} titulo={atual.nome} />
        </>
      ) : (
        <>
          <section className="inicio-bloco" aria-labelledby="personalizador-chaveiros">
            <h2 id="personalizador-chaveiros">Chaveiros</h2>
            <GradeAtalhos itens={CHAVEIROS} />
          </section>
          <section className="inicio-bloco" aria-labelledby="personalizador-escolha">
            <h2 id="personalizador-escolha">Outras peças</h2>
            <GradeAtalhos itens={moldesDe(dono)} />
          </section>
          {modalidadesDe(dono).length > 0 && <section className="inicio-bloco" aria-labelledby="personalizador-outras">
            <h2 id="personalizador-outras">Outras ferramentas</h2>
            <GradeAtalhos itens={modalidadesDe(dono)} />
          </section>}
        </>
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
  return <iframe key={modalidade} ref={moldura} className="personalizador-moldura" src={`${ENDERECO}?modo=${modalidade === 'caneca-antiga' ? 'caneca' : modalidade}`} title={`${NOME_PERSONALIZADOR}: ${titulo}`} />
}

// MakerMolde em tela cheia, por cima do app. A página pede daqui o limite do dia (__makercustoUso) e o jeito de baixar que não prende
// o app no iPhone (__makercustoBaixar); o tema ela copia sozinha. O botão de voltar dela troca o endereço do app.
/** O que o MakerMolde manda para a Calculadora: o peso é estimado, e o tempo só o fatiador sabe. */
export type PecaParaPreco = { nome: string; gramas: number; pecas: number }

function MoldeCheio({ molde, onPreco }: { molde: Molde; onPreco?: (p: PecaParaPreco) => void }) {
  useEffect(() => {
    const w = window as unknown as { __makercustoBaixar?: typeof baixarArquivo; __makercustoTema?: typeof trocarTema }
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = antes; delete w.__makercustoBaixar; delete w.__makercustoTema }
  }, [])
  useEffect(() => {
    const w = window as unknown as { __makercustoPreco?: (p: PecaParaPreco) => void }
    if (onPreco) w.__makercustoPreco = onPreco
    return () => { delete w.__makercustoPreco }
  }, [onPreco])
  // Vai antes da moldura aparecer: a página lê isto ao abrir.
  ;(window as unknown as { __makercustoBaixar?: typeof baixarArquivo }).__makercustoBaixar = baixarArquivo
  ;(window as unknown as { __makercustoTema?: typeof trocarTema }).__makercustoTema = trocarTema
  return createPortal(<iframe key={molde} className="molde-cheio" src={`./ferramentas/makermolde/${molde === 'pasta' ? 'pasta' : 'index'}.html?v=${import.meta.env.VITE_COMMIT ?? ''}&modelo=${molde}`} title={`${NOME_PERSONALIZADOR}: ${[...CHAVEIROS, ...moldesDe(true)].find((x) => x.chave === molde)?.nome}`} allow="web-share; fullscreen" />, document.body)
}
