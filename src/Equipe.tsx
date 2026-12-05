// Equipe (fase 1, dono 05/12/2026): convidar o sócio pelo e-mail Google. Ele entra no app com aquele Google e vê e grava nos mesmos dados.
// O papel (Administrador ou Usuário) já fica guardado; na fase 1 todo membro tem acesso total. Plano em docs/PLANO_EQUIPE.md.
import { useEffect, useState } from 'react'
import type { MembroEquipe } from './cloud'
import { Fld } from './Campos'
import { ICONES } from './Icones'
import { BotaoConfirmar } from './Janela'
import { salvando } from './salvamento'
import { dataBR } from './format'

type Api = { list(): Promise<MembroEquipe[]>; convidar(email: string, papel: 'admin' | 'usuario'): Promise<void>; remover(id: string): Promise<void> }
const PAPEL = { admin: 'Administrador (tudo)', usuario: 'Usuário (produtos, cálculos, pedidos e produção)' } as const

export function Equipe({ api, oficina, meuEmail }: { api: Api; oficina: { donoEmail: string; papel: string } | null; meuEmail: string }) {
  const [l, setL] = useState<MembroEquipe[]>([])
  const [email, setEmail] = useState('')
  const [papel, setPapel] = useState<'admin' | 'usuario'>('admin')
  const [msg, setMsg] = useState('')
  const [convite, setConvite] = useState('')
  const carregar = () => api.list().then(setL).catch((e) => setMsg((e as Error).message))
  useEffect(() => { void carregar() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const site = typeof location !== 'undefined' ? location.origin : ''
  const texto = (e: string) => `Oi! Te dei acesso ao MakerCusto da nossa oficina. Entre em ${site} com a conta Google ${e} e você já vê tudo.`

  if (oficina) {
    const eu = l.find((m) => m.membroId)
    return (
      <section className="card2 equipe">
        <h2>Equipe</h2>
        <p>Você trabalha na oficina de <strong>{oficina.donoEmail}</strong> como {oficina.papel === 'usuario' ? 'Usuário' : 'Administrador'}. Tudo o que você vê e grava é dessa oficina.</p>
        {eu && <BotaoConfirmar label="Sair da oficina" titulo="Sair da oficina?" texto="Você deixa de ver os dados dessa oficina. Para voltar, o dono precisa convidar de novo." acao="Sair da oficina"
          onConfirm={() => void salvando('Saindo da oficina', async (passo) => { passo('Tirando o acesso'); await api.remover(eu.id) }).then(() => location.reload()).catch((e) => setMsg((e as Error).message))} />}
        {msg && <p className="loss" role="alert">{msg}</p>}
      </section>
    )
  }
  const convidar = async () => {
    setMsg(''); setConvite('')
    const e = email.trim().toLowerCase()
    if (e === meuEmail.toLowerCase()) { setMsg('Esse é o seu próprio e-mail.'); return }
    try {
      await salvando('Convidando para a equipe', async (passo) => { passo('Gravando o convite'); await api.convidar(e, papel); passo('Atualizando a lista'); await carregar() })
      setConvite(e); setEmail('')
    } catch (er) { setMsg((er as Error).message) }
  }
  return (
    <section className="card2 equipe">
      <h2>Equipe</h2>
      <p className="note">Convide o sócio pelo e-mail da conta Google dele. Ele entra no app com esse Google e vê e grava nos mesmos dados que você. Até 5 pessoas.</p>
      <form className="equipe-form" onSubmit={(ev) => { ev.preventDefault(); void convidar() }} noValidate>
        <Fld id="equipe-email" label="E-mail Google da pessoa" mode="text" value={email} onChange={setEmail} placeholder="socio@gmail.com" maxLength={120} />
        <Fld id="equipe-papel" label="Papel">
          <select value={papel} onChange={(e) => setPapel(e.target.value as 'admin' | 'usuario')}>
            <option value="admin">{PAPEL.admin}</option>
            <option value="usuario">{PAPEL.usuario}</option>
          </select>
        </Fld>
        {papel === 'usuario' && <p className="note">Por enquanto o Usuário também vê tudo. A separação (sem Financeiro e Sócios) vem na próxima fase.</p>}
        <p className="rowacts"><button type="submit" className="primary" disabled={!email.trim()}>{ICONES.mais}<span>Convidar</span></button></p>
      </form>
      {msg && <p className="loss" role="alert">{msg}</p>}
      {convite && (
        <div className="consulta" role="status">
          <p>Convite criado. Mande para <strong>{convite}</strong>: {texto(convite)}</p>
          <a className="botao" href={`https://wa.me/?text=${encodeURIComponent(texto(convite))}`} target="_blank" rel="noopener noreferrer">{ICONES.mensagem}<span>Mandar no WhatsApp</span></a>
        </div>
      )}
      {l.length > 0 && (
        <ul className="equipe-lista">{l.map((m) => (
          <li key={m.id}>
            <span><strong>{m.email}</strong><small>{m.papel === 'usuario' ? 'Usuário' : 'Administrador'} · {m.aceitoEm ? `entrou em ${dataBR(m.aceitoEm)}` : 'ainda não entrou'}</small></span>
            <BotaoConfirmar label="Remover" classe="danger" titulo={`Remover ${m.email}?`} texto="A pessoa deixa de ver e gravar nos dados da oficina. O que ela gravou continua." acao="Remover"
              onConfirm={() => void salvando('Removendo da equipe', async (passo) => { passo('Tirando o acesso'); await api.remover(m.id); passo('Atualizando a lista'); await carregar() }).catch((e) => setMsg((e as Error).message))} />
          </li>))}</ul>
      )}
    </section>
  )
}
