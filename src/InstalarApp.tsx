// Botão "Instalar app" no topo (13/12/2026, pedido do dono): aparece só para quem usa pelo navegador.
// Ao tocar, explica como instalar no aparelho da pessoa (iPhone/iPad, Android, Windows, Mac), com as outras opções ao lado.
// Onde o navegador oferece (Chrome, Edge, Android), tem também o "Instalar agora", que abre o pedido do próprio navegador.
// Regras e textos em domain/instalar.ts.
import { useEffect, useState } from 'react'
import { ICONES } from './Icones'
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
  return (
    <Modal titulo="Instalar o MakerCusto" onClose={onClose} className="janela-instalar" foco="button.primary, .modes button">
      <p className="note">Instalado, o MakerCusto abre pelo ícone, em tela cheia e sem a barra do navegador, como um app. Não ocupa quase nada de espaço e se atualiza sozinho.</p>
      {pedido && sistema === meu && (
        <p className="rowacts"><button type="button" className="primary" onClick={() => void instalarAgora()}>{ICONES.instalar}<span>Instalar agora</span></button></p>
      )}
      <div className="modes qafiltro" role="group" aria-label="Aparelho">
        {(Object.keys(NOME_SISTEMA) as (keyof typeof NOME_SISTEMA)[]).map((k) => (
          <button type="button" key={k} aria-pressed={sistema === k} onClick={() => setSistema(k)}>{NOME_SISTEMA[k]}{k === meu ? ' (este)' : ''}</button>
        ))}
      </div>
      {pedido && sistema === meu && <p className="note">Se preferir fazer à mão:</p>}
      {passos.length > 0 && <ol className="instalar-passos">{passos.map((p) => <li key={p}>{p}</li>)}</ol>}
      {aviso && <p className="note">{aviso}</p>}
      <div className="rowacts modalacts"><button type="button" onClick={onClose}>Fechar</button></div>
    </Modal>
  )
}
