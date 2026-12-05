// Mandar o resumo do cálculo no WhatsApp ou baixar em CSV e planilha (Excel). Fica junto do "Salvar" da Calculadora.
import { useState } from 'react'
import { calculateCost, type CostInput, type CostResult } from './domain/cost'
import { hojeISO } from './domain/pedidos'
import { csvResumo, linhasPlanilha, nomeArquivo, resumoCalculo, textoWhatsApp } from './domain/resumoCalculo'
import { planilha } from './domain/xlsx'
import { ICONES } from './Icones'

function baixar(conteudo: BlobPart, nome: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }))
  const a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export function CompartilharCalculo({ nome, input, r }: { nome: string; input: CostInput; r?: CostResult }) {
  const [msg, setMsg] = useState('')
  const res = r ?? calculateCost(input)
  const resumo = () => resumoCalculo(nome, input, res)
  const hoje = hojeISO()
  const arq = nomeArquivo(nome.trim() || 'calculo')
  const acoes = [
    { chave: 'whats', icone: ICONES.mensagem, rotulo: 'WhatsApp', dica: 'Mandar o resumo no WhatsApp',
      fazer: () => { window.open(`https://wa.me/?text=${encodeURIComponent(textoWhatsApp(resumo(), hoje))}`, '_blank', 'noopener'); setMsg('Resumo aberto no WhatsApp. Escolha a conversa.') } },
    { chave: 'csv', icone: ICONES.arquivo, rotulo: 'CSV', dica: 'Baixar em CSV',
      fazer: () => { baixar(csvResumo(resumo()), `${arq}.csv`, 'text/csv;charset=utf-8'); setMsg(`Baixado: ${arq}.csv`) } },
    { chave: 'xlsx', icone: ICONES.planilha, rotulo: 'Planilha', dica: 'Baixar planilha do Excel',
      fazer: () => { baixar(planilha('Cálculo', linhasPlanilha(resumo(), hoje), [10, 34, 14, 9]) as BlobPart, `${arq}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); setMsg(`Baixado: ${arq}.xlsx (abre no Excel e no Google Planilhas)`) } },
  ]
  return (
    <div className="compartilhar">
      <span className="note">Enviar ou exportar o resumo:</span>
      <div className="compartilhar-acoes" role="group" aria-label="Enviar ou exportar o resumo do cálculo">
        {acoes.map((a) => <button key={a.chave} type="button" className={`iconebtn compartilhar-${a.chave}`} title={a.dica} aria-label={a.dica} onClick={a.fazer}>{a.icone}<span>{a.rotulo}</span></button>)}
      </div>
      {msg && <p className="note" role="status">{msg}</p>}
    </div>
  )
}
