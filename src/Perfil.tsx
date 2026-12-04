// Meu perfil (bolinha da foto no topo): quem está usando, plano, preferências e Sair. Lugar para crescer (nome do negócio, CNPJ...).
import { useState } from 'react'
import { Segmentos } from './Campos'
import { ICONES } from './Icones'
import { useTema } from './Temas'
import { readStartPage, writeStartPage } from './storage'

export function PaginaPerfil({ nome, email, foto, plano, fundador, onEntrar, onSair }: {
  nome: string; email: string | null; foto: string | null; plano: string; fundador: boolean; onEntrar?: () => void; onSair?: () => void
}) {
  const [tema, setTema] = useTema()
  const [inicio, setInicio] = useState(readStartPage)
  if (!email) return (
    <section className="card2 perfil">
      <h2>Você ainda não entrou</h2>
      <p className="note">Entre com a sua conta Google para guardar seus dados na nuvem e usar em qualquer aparelho.</p>
      {onEntrar && <button type="button" className="primary salvarfim" onClick={onEntrar}>{ICONES.usuario}<span>Entrar com Google</span></button>}
    </section>
  )
  return (
    <>
      <section className="card2 perfil">
        <div className="perfil-topo">
          {foto ? <img className="avatar grande" src={foto} alt="" referrerPolicy="no-referrer" /> : <span className="avatar grande" aria-hidden="true">{(nome || email).slice(0, 1).toUpperCase()}</span>}
          <div><strong>{nome || email.split('@')[0]}</strong><span>{email}</span></div>
        </div>
        <dl className="perfil-dados">
          <div><dt>Plano</dt><dd>{plano}{fundador && <span className="tag selo">Fundador</span>} · <a href="#/planos">ver planos</a></dd></div>
          <div><dt>Entrada</dt><dd>Conta Google. A senha é a do Google: para trocar, use a sua conta Google.</dd></div>
        </dl>
      </section>
      <section className="card2">
        <h2>Preferências</h2>
        <div className="pair">
          <Segmentos legend="Tema" value={tema === 'oficina' ? 'oficina' : 'normal'} onChange={(t) => setTema(t)} options={[{ value: 'normal', label: 'Claro' }, { value: 'oficina', label: 'Escuro (Oficina)' }]} />
          <Segmentos legend="Ao entrar, abrir" value={inicio} onChange={(v) => { setInicio(v); writeStartPage(v) }} options={[{ value: 'calculadora', label: 'Calculadora' }, { value: 'inicio', label: 'Início' }]} />
        </div>
      </section>
      {onSair && <button type="button" className="salvarfim perfil-sair" onClick={onSair}>{ICONES.sair}<span>Sair da conta</span></button>}
    </>
  )
}
