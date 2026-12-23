// Recibo ou orçamento do pedido: ver, imprimir (ou salvar em PDF pelo navegador), copiar o texto e mandar no WhatsApp.
import { useEffect, useState } from 'react'
import { armazem } from './armazem'
import { Fld } from './Campos'
import { docPedido, textoDoc } from './domain/recibo'
import type { Pedido } from './domain/pedidos'
import { ICONES } from './Icones'
import { Modal } from './Janela'

const CHAVE = 'makercusto:nome-oficina'
const lerNome = () => { try { return armazem.getItem(CHAVE) ?? '' } catch { return '' } }

export function ReciboPedido({ pedido, whatsapp, onClose }: { pedido: Pedido; whatsapp: string | null; onClose: () => void }) {
  const [oficina, setOficina] = useState(lerNome)
  const [msg, setMsg] = useState('')
  const d = docPedido(pedido, oficina)
  const texto = textoDoc(d)
  useEffect(() => { try { armazem.setItem(CHAVE, oficina) } catch { /* sem armazenamento */ } }, [oficina])
  useEffect(() => () => document.body.classList.remove('imprimir-doc'), [])
  const imprimir = () => { document.body.classList.add('imprimir-doc'); window.print(); document.body.classList.remove('imprimir-doc') }
  const copiar = async () => { try { await navigator.clipboard.writeText(texto); setMsg('Texto copiado.') } catch { setMsg('Não deu para copiar. Selecione o texto do documento e copie.') } }
  return (
    <Modal titulo={`${d.titulo} do pedido #${pedido.numero}`} onClose={onClose} className="recibo" foco="button.primary">
      <div className="naoimprime">
        <Fld caixa id="nome-oficina" label="Nome da oficina no documento (opcional)" mode="text" maxLength={60} value={oficina} onChange={setOficina} />
      </div>
      <article className="docpedido" aria-label={`${d.titulo} #${d.numero}`}>
        <header><strong>{d.oficina || ' '}</strong><span>{d.titulo} #{d.numero}</span></header>
        <p>Cliente: <b>{d.cliente}</b> · {d.data}</p>
        <table>
          <thead><tr><th>Item</th><th className="qtd">Qtd</th><th className="cada">Cada</th><th>Total</th></tr></thead>
          <tbody>{d.itens.map((i, n) => <tr key={n}><td>{i.desc}</td><td className="qtd">{i.qtd}</td><td className="cada">{i.unit}</td><td>{i.total}</td></tr>)}</tbody>
        </table>
        <dl>{d.contas.map((c) => <div key={c.rotulo} className={c.forte ? 'forte' : undefined}><dt>{c.rotulo}</dt><dd>{c.valor}</dd></div>)}</dl>
        {d.rodape.map((r) => <p key={r} className="note">{r}</p>)}
      </article>
      {msg && <p className="note naoimprime" role="status">{msg}</p>}
      <div className="rowacts modalacts naoimprime">
        <button type="button" onClick={onClose}>Fechar</button>
        <button type="button" onClick={() => void copiar()}>Copiar texto</button>
        {whatsapp && <a className="botao" href={`${whatsapp}?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer">{ICONES.mensagem}<span>WhatsApp</span></a>}
        <button type="button" className="primary" onClick={imprimir}>Imprimir ou salvar PDF</button>
      </div>
    </Modal>
  )
}
