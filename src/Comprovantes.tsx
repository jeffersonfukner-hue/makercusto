// Financeiro > Lançamentos > Comprovantes: lê o comprovante (PDF ou foto) no aparelho, guarda só os dados e liga ao lançamento.
// O que não achou par fica em "A identificar" até a pessoa dizer do que foi. Regras em domain/comprovante.ts.
import { useRef, useState } from 'react'
import { Aviso } from './Aviso'
import { Info, QuickForm } from './Campos'
import { ICONES, Acao } from './Icones'
import { AJUDA } from './ajuda'
import { avisoValorComprovante, contaDoComprovante, lerComprovante, sugestoesVinculo, type Comprovante, type ComprovanteDraft, type DadosComprovante } from './domain/comprovante'
import { nomeContaFin, type ContaFin } from './domain/contasFin'
import type { Lancamento, LancamentoDraft } from './domain/financeiro'
import { diaBR, money } from './format'

const textoDoArquivo = async (a: File) => (await import('./lerArquivo')).textoDoComprovante(a)
const ERRO_LEITURA = 'não consegui ler agora. A leitura de foto baixa o leitor na primeira vez: confira a internet e tente de novo.'
const TIPO = { pix: 'Pix', ted: 'TED', boleto: 'Boleto', cartao: 'Cartão', outro: 'Pagamento' } as const

export function Comprovantes({ lista, lancs, contasFin, categorias, onAdd, onUpdate, onRemove, onUpdateLanc, onAddLanc }: {
  lista: Comprovante[]; lancs: Lancamento[]; contasFin: ContaFin[]; categorias: string[]
  onAdd: (d: ComprovanteDraft) => Promise<void>; onUpdate: (c: Comprovante) => Promise<void>; onRemove: (id: string) => void
  onUpdateLanc: (l: Lancamento) => Promise<void>; onAddLanc: (d: LancamentoDraft) => Promise<void>
}) {
  const [lendo, setLendo] = useState('')
  const [aviso, setAviso] = useState('')
  const [criando, setCriando] = useState<Comprovante | null>(null)
  const [verTodos, setVerTodos] = useState(false)
  const ref = useRef<HTMLInputElement>(null)
  const pendentes = lista.filter((c) => !c.lancamentoId)
  const vinculados = new Set(lista.map((c) => c.lancamentoId).filter(Boolean))
  const conta = (id: string) => contasFin.find((x) => x.id === id)
  const importar = async (arqs: FileList | null) => {
    if (!arqs?.length) return
    setAviso('')
    const ok: string[] = [], erro: string[] = []
    const ids = new Set(lista.map((c) => c.idTransacao).filter(Boolean))
    const todos = [...arqs].slice(0, 20)
    for (const [n, a] of todos.entries()) {
      setLendo(`Lendo ${n + 1} de ${todos.length}...`)
      try {
        const d = lerComprovante(await textoDoArquivo(a))
        if (!d) { erro.push(`${a.name}: não achei valor e data. Se for foto, tente uma mais nítida ou o PDF do banco.`); continue }
        if (d.idTransacao && ids.has(d.idTransacao)) { erro.push(`${a.name}: já importado.`); continue }
        ids.add(d.idTransacao)
        await onAdd({ ...d, contaFinId: contaDoComprovante(d, contasFin)?.id ?? '', lancamentoId: '' })
        ok.push(`${money(d.valorCents)} em ${diaBR(d.data)}`)
      } catch (e) { erro.push(`${a.name}: ${(e as Error)?.message || ERRO_LEITURA}`) }
    }
    setLendo('')
    if (ref.current) ref.current.value = ''
    setAviso([ok.length ? `${ok.length === 1 ? 'Comprovante lido' : `${ok.length} comprovantes lidos`}: ${ok.join(', ')}. Agora diga do que foi cada um abaixo.` : '', ...erro].filter(Boolean).join(' '))
  }
  // Ligar ao lançamento: parcela/conta a pagar vira paga na data do comprovante; despesa já paga ganha a conta de onde saiu.
  const vincular = async (c: Comprovante, l: Lancamento) => {
    await onUpdateLanc(l.aPagar ? { ...l, aPagar: false, data: c.data, pagoComId: c.contaFinId } : { ...l, contaFinId: l.contaFinId || c.contaFinId })
    await onUpdate({ ...c, lancamentoId: l.id })
    setAviso(`Ligado a "${l.descricao || l.categoria}"${l.aPagar ? ': marcado como pago' : ''}.`)
  }
  return (
    <section className="card2 comprovantes">
      <h2>Comprovantes de pagamento <Info label="Comprovantes" text={AJUDA.comprovantes} /></h2>
      <button type="button" className="importgrande" onClick={() => ref.current?.click()} disabled={!!lendo}>{ICONES.abrir}<span>{lendo || 'Importar comprovantes (PDF ou foto)'}</span></button>
      <input ref={ref} type="file" accept="application/pdf,.pdf,image/*" multiple hidden onChange={(e) => void importar(e.target.files)} />
      <Aviso info={aviso} />
      {pendentes.length > 0 && <h3>A identificar ({pendentes.length})</h3>}
      {pendentes.length > 0 && (
        <ul className="caixa-lista">
          {pendentes.map((c) => {
            const sug = sugestoesVinculo(c, lancs, vinculados)
            return (
              <li key={c.id} className="aberto comp">
                <div className="comp-topo">
                  <span className="caixa-nome">{money(c.valorCents)} · {TIPO[c.tipo]} em {diaBR(c.data)}{c.hora && ` ${c.hora}`}
                    <small>{c.destino ? `Para ${c.destino}` : 'Destino não lido'}{conta(c.contaFinId) ? ` · saiu de ${nomeContaFin(conta(c.contaFinId)!)}` : c.instituicaoOrigem ? ` · ${c.instituicaoOrigem}` : ''}</small></span>
                  <Acao icone="excluir" perigo label={`Descartar comprovante de ${money(c.valorCents)}`} onClick={() => onRemove(c.id)} />
                </div>
                {sug.length > 0 && <p className="comp-sug"><span className="note">É este?</span>
                  {sug.map((l) => <button key={l.id} type="button" onClick={() => void vincular(c, l)}>{l.descricao || l.categoria} · {diaBR(l.aPagar && l.vence ? l.vence : l.data)}{l.aPagar ? ' (a pagar)' : ''}</button>)}</p>}
                <p className="rowacts"><button type="button" onClick={() => setCriando(c)}>{sug.length ? 'Nenhum destes: lançar despesa' : 'Lançar como despesa'}</button></p>
              </li>
            )
          })}
        </ul>
      )}
      {lista.length > pendentes.length && (
        <p className="note">{lista.length - pendentes.length} já ligados a lançamentos. <button type="button" className="linkish" onClick={() => setVerTodos(!verTodos)}>{verTodos ? 'Esconder' : 'Ver'}</button></p>
      )}
      {verTodos && <ul className="caixa-lista">{lista.filter((c) => c.lancamentoId).map((c) => (
        <li key={c.id}><span className="caixa-nome">{money(c.valorCents)} · {TIPO[c.tipo]} em {diaBR(c.data)}<small>{c.destino}{c.idTransacao && ` · ID ${c.idTransacao}`}{c.lancamentoId.startsWith('compra:') && ' · anexado na compra'}</small></span>
          <span /><span /><span className="caixa-acts"><Acao icone="desfazer" label="Desligar do lançamento" onClick={() => void onUpdate({ ...c, lancamentoId: '' })} /></span></li>))}</ul>}
      {criando && (
        <QuickForm title={`Despesa de ${money(criando.valorCents)}`} note={`Paga em ${diaBR(criando.data)}${conta(criando.contaFinId) ? `, saiu de ${nomeContaFin(conta(criando.contaFinId)!)}` : ''}.`}
          fields={[{ key: 'descricao', label: 'O que foi', initial: criando.destino.slice(0, 60) }, { key: 'categoria', label: 'Categoria', kind: 'select', options: categorias, initial: categorias[0] }]}
          validar={(v) => (v.descricao?.trim() ? [] : [{ campo: 'descricao', msg: 'Diga do que foi o pagamento.' }])}
          onSave={async (v) => {
            await onAddLanc({ data: criando.data, tipo: 'despesa', descricao: v.descricao.trim(), categoria: v.categoria, valorCents: criando.valorCents, contaId: '', referente: '', socioId: '', devolver: false,
              vence: '', aPagar: false, compraId: '', contaFinId: criando.contaFinId, pagoComId: '' })
            await onUpdate({ ...criando, lancamentoId: 'lancado' })
            setAviso('Despesa lançada.')
          }} onClose={() => setCriando(null)} />
      )}
    </section>
  )
}

/**
 * Anexar o comprovante direto num formulário (Nova compra): lê o arquivo, mostra o que leu e avisa se o valor não bate.
 * Quem usa decide o que fazer com os dados (preencher data e conta, ligar ao salvar).
 */
export function AnexoComprovante({ valor, pagoCents, jaImportados, contasFin, onLido, onTirar }: {
  valor: DadosComprovante | null; pagoCents: number; jaImportados: Set<string>; contasFin: ContaFin[]
  onLido: (d: DadosComprovante) => void; onTirar: () => void
}) {
  const [lendo, setLendo] = useState(false)
  const [erro, setErro] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  const ler = async (a: File | undefined) => {
    if (!a) return
    setLendo(true); setErro('')
    try {
      const d = lerComprovante(await textoDoArquivo(a))
      if (!d) setErro('Não achei valor e data. Se for foto, tente uma mais nítida ou o PDF do banco.')
      else if (d.idTransacao && jaImportados.has(d.idTransacao)) setErro('Esse comprovante já foi importado.')
      else onLido(d)
    } catch (e) { setErro(`Não li o arquivo: ${(e as Error)?.message || ERRO_LEITURA}`) }
    setLendo(false)
    if (ref.current) ref.current.value = ''
  }
  const conta = valor ? contaDoComprovante(valor, contasFin) : undefined
  const aviso = valor ? avisoValorComprovante(valor, pagoCents) : ''
  return (
    <div className="importnota anexocomp">
      <span className="lab importlab">Comprovante de pagamento (opcional)<Info label="Comprovante da compra" text={AJUDA.comprovanteCompra} /></span>
      {valor ? (
        <p className="comp-anexo"><span className="caixa-nome">{money(valor.valorCents)} · {TIPO[valor.tipo]} em {diaBR(valor.data)}{valor.hora && ` ${valor.hora}`}
          <small>{valor.destino ? `Para ${valor.destino}` : 'Destino não lido'}{conta ? ` · saiu de ${nomeContaFin(conta)}` : ''}</small></span>
          <Acao icone="excluir" perigo label="Tirar o comprovante" onClick={onTirar} /></p>
      ) : (
        <button type="button" className="importgrande" onClick={() => ref.current?.click()} disabled={lendo}>{ICONES.abrir}<span>{lendo ? 'Lendo...' : 'Anexar comprovante (PDF ou foto)'}</span></button>
      )}
      <input ref={ref} type="file" accept="application/pdf,.pdf,image/*" hidden onChange={(e) => void ler(e.target.files?.[0])} />
      <Aviso erro={erro} />
      {aviso && <p className="loss" role="status">{aviso}</p>}
    </div>
  )
}
