// Versão do app ao lado do Sair (07/12/2026). Um toque abre "Pedir ajuda": a pessoa escreve o problema e envia
// pelo app (vira um ticket na área administrativa) ou pelo WhatsApp do suporte. Versão, tela e aparelho vão junto.
import { appInstalado } from './atualizar'
import { useState } from 'react'
import { ICONES } from './Icones'
import { Fld } from './Campos'
import { Abas } from './Abas'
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

/** Assunto da janela: o padrão é "Pedir ajuda"; outras telas (ex.: Personalizador) usam a mesma janela para sugestões e problemas. */
export interface AssuntoAjuda {
  titulo: string; chamada: string; vantagens: string[]; pergunta: string; exemplo: string; origem: string; tipos?: string[]; recebido?: string
}
const AJUDA_PADRAO: AssuntoAjuda = {
  titulo: 'Pedir ajuda', chamada: 'Conte o que aconteceu', vantagens: ['Resposta por e-mail ou WhatsApp', 'Versão e tela vão junto'],
  pergunta: 'O que aconteceu?', exemplo: 'Ex.: ao salvar o pedido apareceu um erro', origem: '',
  recebido: 'Recebido! Vamos olhar e responder pelo seu e-mail ou WhatsApp.',
}

// Janela no padrão das janelas com chamada (mesmo topo do Instalar app): ícone + chamada + vantagens, abas de pasta para o tipo,
// campo do app e as ações no rodapé (Fechar, WhatsApp, Enviar).
export function PedirAjuda({ email, onClose, assunto = AJUDA_PADRAO }: { email: string | null; onClose: () => void; assunto?: AssuntoAjuda }) {
  const cfg = useConfigSistema()
  const tipos = assunto.tipos ?? []
  const [tipo, setTipo] = useState(0)
  const { versao, commit } = versaoApp()
  const [texto, setTexto] = useState('')
  const [estado, setEstado] = useState<'' | 'enviando' | 'ok'>('')
  const [erro, setErro] = useState('')
  const instalado = appInstalado()
  const tela = assunto.origem ? [assunto.origem, tipos[tipo]].filter(Boolean).join(' · ') : location.hash.replace(/^#\/?/, '') || 'início'
  const aparelho = aparelhoCurto(navigator.userAgent, instalado)
  const msg = mensagemSuporte({ versao, commit, tela, aparelho, email }).replace('O que aconteceu: ', `O que aconteceu: ${texto.trim()}`)
  const enviar = async () => {
    if (!cloud || texto.trim().length < 3) return
    setEstado('enviando'); setErro('')
    try { await cloud.admin.pedirAjuda({ texto, tela, versao: `${versao} (${commit})`, aparelho, email }); setEstado('ok') } catch (e) { setErro((e as Error).message); setEstado('') }
  }
  const topo = (
    <div className="janela-topo">
      <span className="janela-icone">{ICONES.mensagem}</span>
      <div>
        <p className="janela-chamada">{estado === 'ok' ? 'Recebido!' : assunto.chamada}</p>
        <ul className="janela-vantagens">{assunto.vantagens.map((v) => <li key={v}>{ICONES.check}<span>{v}</span></li>)}</ul>
      </div>
    </div>
  )
  if (estado === 'ok') return (
    <Modal titulo={assunto.titulo} onClose={onClose} className="janela-ajuda">
      {topo}
      <p>{assunto.recebido ?? AJUDA_PADRAO.recebido}</p>
      <div className="rowacts modalacts"><button type="button" className="primary" onClick={onClose}>Fechar</button></div>
    </Modal>
  )
  const campo = (
    <>
      <Fld id="ajuda-texto" label={assunto.pergunta}>
        <textarea rows={4} maxLength={2000} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={assunto.exemplo} />
      </Fld>
      <p className="note">Vai junto: versão {versao}, tela "{tela}" e aparelho ({aparelho}).</p>
    </>
  )
  return (
    <Modal titulo={assunto.titulo} onClose={onClose} className="janela-ajuda">
      {topo}
      {tipos.length > 0 ? (
        <>
          <Abas abas={tipos.map((t, i) => ({ chave: `ajuda${i}`, titulo: t }))} ativa={`ajuda${tipo}`} onChange={(k) => setTipo(Number(k.slice(5)))} rotulo="Tipo" />
          <div role="tabpanel" id={`painel-ajuda${tipo}`} aria-labelledby={`tab-ajuda${tipo}`}>{campo}</div>
        </>
      ) : campo}
      {erro && <p className="loss" role="alert">{erro}</p>}
      <div className="rowacts modalacts">
        <button type="button" onClick={onClose}>Fechar</button>
        <a className="botao" href={`https://wa.me/${cfg.whatsappSuporte}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer">{ICONES.mensagem}<span>WhatsApp</span></a>
        {cloud && email && <button type="button" className="primary" disabled={texto.trim().length < 3 || estado === 'enviando'} onClick={() => void enviar()}>{ICONES.check}<span>{estado === 'enviando' ? 'Enviando...' : 'Enviar pelo app'}</span></button>}
      </div>
    </Modal>
  )
}
