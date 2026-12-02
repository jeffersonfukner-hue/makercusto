// Blocos de cadastro usados em clientes, fornecedores e lojas: documento (CPF ou CNPJ), contato e endereço com CEP automático.
// Um lugar só: mudou aqui, muda nos três cadastros.
import { useState } from 'react'
import { Combo, Fld, Label } from './Campos'
import { AJUDA } from './ajuda'
import { deViaCep, formatarCep, noBrasil, PAISES, UFS, type Endereco } from './domain/endereco'
import { formatarDocumento, tipoPessoa } from './domain/documento'
import type { DadosEmpresa } from './domain/cadastro'

/** Ligação com a conferência do formulário (useConferir): id do campo e se está marcado como faltando. */
export interface Conf { id: (campo: string) => string; falta: (campo: string) => boolean }

export function CampoDocumento({ valor, onChange, conf }: { valor: string; onChange: (v: string) => void; conf: Conf }) {
  return <Fld id={conf.id('documento')} missing={conf.falta('documento')} label="CPF ou CNPJ (opcional)" info={AJUDA.documento} mode="numeric"
    value={valor} onChange={(v) => onChange(formatarDocumento(v))} unit={tipoPessoa(valor) || undefined} placeholder="Só os números" />
}

/** Endereço completo. Ao completar o CEP, busca rua, bairro, cidade e UF no ViaCEP e leva ao número. */
export function CamposEndereco({ valor, onChange, conf }: { valor: Endereco; onChange: (e: Endereco) => void; conf: Conf }) {
  const [aviso, setAviso] = useState('')
  const set = (k: keyof Endereco) => (v: string) => onChange({ ...valor, [k]: v })
  const buscar = async (cep: string) => {
    const d = cep.replace(/\D/g, '')
    if (d.length !== 8) { setAviso(''); return }
    setAviso('Buscando o CEP...')
    try {
      const r = await fetch(`https://viacep.com.br/ws/${d}/json/`)
      const e = deViaCep(await r.json())
      if (!e) { setAviso('CEP não encontrado. Preencha o endereço à mão.'); return }
      onChange({ ...valor, cep, ...Object.fromEntries(Object.entries(e).filter(([, v]) => v)) })
      setAviso('')
      window.setTimeout(() => document.getElementById(conf.id('end-numero'))?.focus(), 30)
    } catch { setAviso('Sem conexão para buscar o CEP. Preencha à mão.') }
  }
  const f = (k: keyof Endereco, label: string, ph?: string, mode: 'text' | 'numeric' = 'text') => (
    <Fld id={conf.id(`end-${k}`)} missing={conf.falta(`end-${k}`)} label={label} mode={mode} value={valor[k]} onChange={set(k)} placeholder={ph} />
  )
  const br = noBrasil(valor)
  return (
    <>
      <h3 className="bloco">Endereço (opcional)</h3>
      <div className="field">
        <Label htmlFor={conf.id('end-pais')} info={AJUDA.paisEndereco}>País</Label>
        <Combo id={conf.id('end-pais')} value={valor.pais || 'Brasil'} onChange={(v) => onChange({ ...valor, pais: noBrasil({ pais: v }) ? '' : v, ...(noBrasil({ pais: v }) !== br ? { uf: '', cep: '' } : {}) })} options={PAISES} placeholder="Brasil" />
      </div>
      {br ? (
        <>
          <div className="pair">
            <Fld id={conf.id('end-cep')} missing={conf.falta('end-cep')} label="CEP" info={AJUDA.cep} mode="numeric" value={valor.cep} placeholder="00000-000"
              onChange={(v) => { const cep = formatarCep(v); onChange({ ...valor, cep }); void buscar(cep) }} />
            <Fld id={conf.id('end-uf')} missing={conf.falta('end-uf')} label="Estado (UF)">
              <select value={valor.uf} onChange={(e) => set('uf')(e.target.value)}>
                <option value="">-</option>
                {UFS.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </Fld>
          </div>
          {aviso && <p className="hint" role="status">{aviso}</p>}
          {f('rua', 'Rua', 'Ex.: Rua Paraná')}
          <div className="pair">
            {f('numero', 'Número', 'Ex.: 123')}
            {f('complemento', 'Complemento', 'Ex.: sala 2')}
          </div>
          <div className="pair">
            {f('bairro', 'Bairro', 'Ex.: Centro')}
            {f('cidade', 'Cidade', 'Ex.: Jacarezinho')}
          </div>
        </>
      ) : (
        <>
          {f('rua', 'Endereço (linha 1)', 'Ex.: 123 Main Street')}
          {f('complemento', 'Complemento (linha 2)', 'Ex.: Apt 4B')}
          <div className="pair">
            {f('cidade', 'Cidade', 'Ex.: Miami')}
            {f('uf', 'Estado ou região', 'Ex.: FL')}
          </div>
          <div className="pair">
            {f('cep', 'Código postal (ZIP)', 'Ex.: 33101')}
          </div>
        </>
      )}
    </>
  )
}

/** Telefone e e-mail lado a lado (clientes, fornecedores e lojas). */
export function CamposContato({ telefone, email, onChange, conf }: { telefone: string; email: string; onChange: (k: 'telefone' | 'email', v: string) => void; conf: Conf }) {
  return (
    <div className="pair">
      <Fld id={conf.id('telefone')} missing={conf.falta('telefone')} label="WhatsApp ou telefone (opcional)" info={AJUDA.telefoneCliente} mode="text" value={telefone} onChange={(v) => onChange('telefone', v)} placeholder="(43) 99999-0000" />
      <Fld id={conf.id('email')} missing={conf.falta('email')} label="E-mail (opcional)" info={AJUDA.emailCliente} mode="text" value={email} onChange={(v) => onChange('email', v)} placeholder="nome@exemplo.com" />
    </div>
  )
}

/** Dados de empresa ou pessoa (fornecedor e loja): documento, responsável, contato e endereço. */
export function CamposEmpresa({ valor, onChange, conf }: { valor: DadosEmpresa; onChange: (d: DadosEmpresa) => void; conf: Conf }) {
  return (
    <>
      <h3 className="bloco">Dados e contato (opcional)</h3>
      <div className="pair">
        <CampoDocumento valor={valor.documento} onChange={(v) => onChange({ ...valor, documento: v })} conf={conf} />
        <Fld id={conf.id('responsavel')} missing={conf.falta('responsavel')} label="Responsável" info={AJUDA.responsavel} mode="text"
          value={valor.responsavel} onChange={(v) => onChange({ ...valor, responsavel: v })} placeholder="Com quem você fala" />
      </div>
      <CamposContato telefone={valor.telefone} email={valor.email} onChange={(k, v) => onChange({ ...valor, [k]: v })} conf={conf} />
      <CamposEndereco valor={valor.endereco} onChange={(e) => onChange({ ...valor, endereco: e })} conf={conf} />
    </>
  )
}
