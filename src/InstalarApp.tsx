// Botão "Instalar app" no topo (13/12/2026, pedido do dono): aparece só para quem usa pelo navegador.
// Ao tocar, explica como instalar no aparelho da pessoa (iPhone/iPad, Android, Windows, Mac), com as outras opções ao lado.
// Onde o navegador oferece (Chrome, Edge, Android), tem também o "Instalar agora", que abre o pedido do próprio navegador.
// Regras e textos em domain/instalar.ts.
import { useEffect, useState } from 'react'
import { Abas } from './Abas'
import { ICONES } from './Icones'
import { IconeMarca } from './Logo'
import { Modal } from './Janela'
import { appInstalado } from './atualizar'
import { NOME_SISTEMA, navegadorDoAparelho, passosInstalar, sistemaDoAparelho, type Sistema } from './domain/instalar'

type PedidoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
// O navegador avisa uma vez só, logo ao abrir: fica guardado aqui desde o carregamento.
let pedido: PedidoInstalar | null = null
let instalouAgora = false
const ouvintes = new Set<() => void>()
const avisar = () => ouvintes.forEach((f) => f())
if (typeof window !== 'undefined') {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedido = e as PedidoInstalar; avisar() })
  addEventListener('appinstalled', () => { instalouAgora = true; pedido = null; avisar() })
}

export function BotaoInstalar() {
  const [, render] = useState(0)
  const [aberto, setAberto] = useState(false)
  useEffect(() => { const f = () => render((x) => x + 1); ouvintes.add(f); return () => { ouvintes.delete(f) } }, [])
  if (instouOuInstalado()) return null
  return (
    <>
      <button type="button" className="iconbtn instalarbtn" aria-label="Instalar app" title="Instalar o MakerCusto como app" onClick={() => setAberto(true)}>
        {ICONES.instalar}<span className="instalarbtn-txt">Instalar app</span>
      </button>
      {aberto && <JanelaInstalar onClose={() => setAberto(false)} />}
    </>
  )
}
const instouOuInstalado = () => instalouAgora || appInstalado()

function JanelaInstalar({ onClose }: { onClose: () => void }) {
  const ua = navigator.userAgent
  const meu = sistemaDoAparelho(ua, navigator.maxTouchPoints ?? 0)
  const nav = navegadorDoAparelho(ua)
  const [sistema, setSistema] = useState<Sistema>(meu)
  const [, render] = useState(0)
  useEffect(() => { const f = () => render((x) => x + 1); ouvintes.add(f); return () => { ouvintes.delete(f) } }, [])
  // Para outro sistema, mostra o navegador mais comum dele.
  const navMostrado = sistema === meu ? nav : sistema === 'ios' ? 'safari' : 'chrome'
  const { passos, aviso } = passosInstalar(sistema, navMostrado)
  const instalarAgora = async () => {
    if (!pedido) return
    await pedido.prompt()
    const { outcome } = await pedido.userChoice
    pedido = null; avisar()
    if (outcome === 'accepted') onClose()
  }
  if (instalouAgora) return <Modal titulo="Instalar o MakerCusto" onClose={onClose}><p>Pronto, o MakerCusto foi instalado. Abra pelo ícone do app.</p><div className="rowacts modalacts"><button type="button" className="primary" onClick={onClose}>Fechar</button></div></Modal>
  const abas = (Object.keys(NOME_SISTEMA) as (keyof typeof NOME_SISTEMA)[]).map((k) => ({ chave: k, titulo: NOME_SISTEMA[k], selo: k === meu ? 'este' : undefined }))
  const direto = !!pedido && sistema === meu
  return (
    <Modal titulo="Instalar o MakerCusto" onClose={onClose} className="janela-instalar" foco="button.primary, .tabs button.on">
      <div className="instalar-topo">
        <IconeMarca tamanho={52} />
        <div>
          <p className="instalar-chamada">Tenha o MakerCusto na tela de início</p>
          <ul className="instalar-vantagens">
            {['Abre num toque', 'Tela cheia', 'Atualiza sozinho'].map((v) => <li key={v}>{ICONES.check}<span>{v}</span></li>)}
          </ul>
        </div>
      </div>
      {direto && (
        <button type="button" className="primary instalar-agora" onClick={() => void instalarAgora()}>{ICONES.instalar}<span>Instalar agora</span></button>
      )}
      <p className="instalar-sub">{direto ? 'Ou faça à mão, passo a passo:' : 'Passo a passo:'}</p>
      <Abas abas={abas} ativa={sistema === 'outro' ? ('' as never) : (sistema as keyof typeof NOME_SISTEMA)} onChange={setSistema} rotulo="Aparelho" rolar />
      <div role="tabpanel" id={`painel-${sistema}`} aria-labelledby={`tab-${sistema}`}>
        {passos.length > 0 && <ol className="instalar-passos">{passos.map((p) => <li key={p}><span>{destacar(p)}</span></li>)}</ol>}
        {aviso && <p className="instalar-aviso">{aviso}</p>}
      </div>
      <div className="rowacts modalacts"><button type="button" onClick={onClose}>Fechar</button></div>
    </Modal>
  )
}

/** Deixa em negrito o que está entre aspas no passo ("Adicionar à Tela de Início"): é o que a pessoa procura na tela. */
function destacar(t: string) {
  return t.split(/("[^"]+")/).map((parte, i) => (parte.startsWith('"') ? <b key={i}>{parte.slice(1, -1)}</b> : parte))
}
