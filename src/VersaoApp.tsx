// Versão do app ao lado do Sair (07/12/2026). Um toque abre "Pedir ajuda": a pessoa escreve o problema e envia
// pelo app (vira um ticket na área administrativa) ou pelo WhatsApp do suporte. Versão, tela e aparelho vão junto.
import { useState } from 'react'
import { ICONES } from './Icones'
import { Modal } from './Janela'
import { useConfigSistema } from './configSistema'
import { aparelhoCurto, mensagemSuporte, versaoApp } from './domain/suporte'
import { cloud } from './supabase'

export function VersaoApp({ email, className = '' }: { email?: string | null; className?: string }) {
  const [aberto, setAberto] = useState(false)
  const { versao } = versaoApp()
  return (
    <>
      <button type="button" className={`versao ${className}`} onClick={() => setAberto(true)} title="Versão do app. Toque para pedir ajuda." aria-label={`Versão ${versao}. Pedir ajuda`}>
        <span>v{versao}</span>
      </button>
      {aberto && <PedirAjuda email={email ?? null} onClose={() => setAberto(false)} />}
    </>
  )
}

function PedirAjuda({ email, onClose }: { email: string | null; onClose: () => void }) {
  const cfg = useConfigSistema()
  const { versao, commit } = versaoApp()
  const [texto, setTexto] = useState('')
  const [estado, setEstado] = useState<'' | 'enviando' | 'ok'>('')
  const [erro, setErro] = useState('')
  const instalado = typeof matchMedia !== 'undefined' && matchMedia('(display-mode: standalone)').matches
  const tela = location.hash.replace(/^#\/?/, '') || 'início'
  const aparelho = aparelhoCurto(navigator.userAgent, instalado)
  const msg = mensagemSuporte({ versao, commit, tela, aparelho, email }).replace('O que aconteceu: ', `O que aconteceu: ${texto.trim()}`)
  const enviar = async () => {
    if (!cloud || texto.trim().length < 3) return
    setEstado('enviando'); setErro('')
    try { await cloud.admin.pedirAjuda({ texto, tela, versao: `${versao} (${commit})`, aparelho, email }); setEstado('ok') } catch (e) { setErro((e as Error).message); setEstado('') }
  }
  return (
    <Modal titulo="Pedir ajuda" onClose={onClose}>
      {estado === 'ok' ? (
        <>
          <p>Recebido! Vamos olhar e responder pelo seu e-mail ou WhatsApp.</p>
          <div className="rowacts modalacts"><button type="button" className="primary" onClick={onClose}>Fechar</button></div>
        </>
      ) : (
        <>
          <label className="lab" htmlFor="ajuda-texto">O que aconteceu?</label>
          <textarea id="ajuda-texto" rows={4} maxLength={2000} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ex.: ao salvar o pedido apareceu um erro" />
          <p className="note">Vai junto: versão {versao}, tela "{tela}" e aparelho ({aparelho}).</p>
          {erro && <p className="loss" role="alert">{erro}</p>}
          <div className="rowacts modalacts">
            <a className="botao" href={`https://wa.me/${cfg.whatsappSuporte}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer">{ICONES.mensagem}<span>WhatsApp</span></a>
            {cloud && email && <button type="button" className="primary" disabled={texto.trim().length < 3 || estado === 'enviando'} onClick={() => void enviar()}>{ICONES.check}<span>{estado === 'enviando' ? 'Enviando...' : 'Enviar pelo app'}</span></button>}
          </div>
        </>
      )}
    </Modal>
  )
}
