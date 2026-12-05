// Importar vendas do Mercado Livre (planilha "Vendas BR" baixada em Vendas > Exportar no ML). Dono, 05/12/2026.
// 1) escolhe o arquivo; 2) liga cada anúncio (com a variação) a um produto do cadastro, para o custo e o lucro saírem certos;
// 3) importa as vendas novas. A ligação fica guardada neste aparelho para a próxima planilha.
import { useState } from 'react'
import { armazem } from './armazem'
import { Combo } from './Campos'
import type { Canal } from './domain/canais'
import { chaveAnuncio, lerVendasML, nomeAnuncio, palpiteProduto, pedidoDaVenda, resumoImportacao, type ItemML, type ResumoImportacao } from './domain/mercadoLivre'
import { faltasPedido, normalizarPedido, proximoNumero, type Pedido, type PedidoDraft } from './domain/pedidos'
import { foldText } from './domain/texto'
import type { Linha } from './domain/trabalhos'
import { groupVersions } from './domain/versions'
import { lerPlanilha } from './domain/xlsxLer'
import { money } from './format'
import { ICONES } from './Icones'
import { Modal } from './Janela'
import { salvando } from './salvamento'

const CHAVE = 'makercusto:ml-vinculos'
const lerVinculos = (): Record<string, string> => { try { return JSON.parse(armazem.getItem(CHAVE) ?? '{}') ?? {} } catch { return {} } }

export function ImportarML({ pedidos, produtos, canais, hoje, onAdd, onClose }: {
  pedidos: Pedido[]; produtos: Linha[]; canais: Canal[]; hoje: string; onAdd: (d: PedidoDraft) => Promise<void>; onClose: () => void
}) {
  const [res, setRes] = useState<ResumoImportacao | null>(null)
  const [arquivo, setArquivo] = useState('')
  const [erro, setErro] = useState('')
  const [lig, setLig] = useState<Record<string, string>>({})
  const [canceladas, setCanceladas] = useState(false)
  const [feito, setFeito] = useState('')
  const [indo, setIndo] = useState(false)
  const salvos = groupVersions(produtos).map((g) => g.latest).filter((l) => l.kind !== 'parte')
  const nomes = salvos.map((l) => l.name)
  const custoDe = (nome: string) => salvos.find((l) => foldText(l.name) === foldText(nome))
  const canal = canais.find((c) => foldText(c.nome).includes('mercado livre')) ?? null

  const ler = async (f: File) => {
    setErro(''); setFeito(''); setRes(null); setArquivo(f.name)
    try {
      const r = resumoImportacao(lerVendasML(await lerPlanilha(new Uint8Array(await f.arrayBuffer()))), pedidos)
      const salvas = lerVinculos()
      const ini: Record<string, string> = {}
      for (const a of r.anuncios) ini[chaveAnuncio(a)] = salvas[chaveAnuncio(a)] ?? palpiteProduto(a, nomes)
      setLig(ini); setRes(r)
    } catch (e) { setErro((e as Error).message || 'Não deu para ler esta planilha.') }
  }
  const vinculo = (i: ItemML) => {
    const nome = (lig[chaveAnuncio(i)] ?? '').trim()
    const p = nome ? custoDe(nome) : undefined
    return p ? { nome: p.name, custoCents: Math.round(p.unit) } : { nome: nome || nomeAnuncio(i), custoCents: 0 }
  }
  const aImportar = res ? res.novas.filter((v) => canceladas || !v.cancelada) : []
  const importar = async () => {
    if (!res) return
    setIndo(true); setErro('')
    try { armazem.setItem(CHAVE, JSON.stringify({ ...lerVinculos(), ...Object.fromEntries(Object.entries(lig).filter(([, v]) => v.trim())) })) } catch { /* sem armazenamento */ }
    let n = proximoNumero(pedidos); let ok = 0
    try {
      await salvando(`Importando ${aImportar.length} vendas do Mercado Livre`, async (passo) => {
        for (const v of [...aImportar].sort((a, b) => a.data.localeCompare(b.data))) {
          passo(`Venda ${v.numero} (${v.comprador || 'comprador'})`)
          const d = normalizarPedido(pedidoDaVenda(v, n, vinculo, canal ? { id: canal.id, nome: canal.nome } : { id: '', nome: 'Mercado Livre' }, hoje))
          const f = faltasPedido(d); if (f.length) throw new Error(`Venda ${v.numero}: ${f[0].msg}`)
          await onAdd(d)
          n++; ok++
        }
      })
      setFeito(`${ok} vendas importadas como pedidos do Mercado Livre.`)
    } catch (e) { setErro(`${ok} importadas antes do erro. ${(e as Error).message} Importe a planilha de novo: as que já entraram não repetem.`) }
    setIndo(false)
  }
  const semCusto = res ? res.anuncios.filter((a) => !custoDe(lig[chaveAnuncio(a)] ?? '')).length : 0

  return (
    <Modal titulo="Importar vendas do Mercado Livre" onClose={onClose} className="importarml">
      <p className="note">No Mercado Livre: Vendas, Exportar, baixe a planilha (.xlsx) e escolha o arquivo aqui. Vendas que já entraram não repetem.</p>
      <label className="botao arquivo">{ICONES.arquivo}<span>{arquivo ? `Trocar arquivo (${arquivo})` : 'Escolher a planilha do Mercado Livre'}</span>
        <input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="sr" onChange={(e) => { const f = e.target.files?.[0]; if (f) void ler(f); e.target.value = '' }} /></label>
      {erro && <p className="loss" role="alert">{erro}</p>}
      {res && !feito && (
        <>
          <p role="status"><strong>{res.novas.length} {res.novas.length === 1 ? 'venda nova' : 'vendas novas'}</strong>
            {res.jaImportadas ? ` · ${res.jaImportadas} já importadas` : ''}{res.canceladas ? ` · ${res.canceladas} cancelada${res.canceladas > 1 ? 's' : ''}` : ''}</p>
          {!canal && <p className="note">Não achei o canal "Mercado Livre" em Canais de venda: os pedidos entram com esse nome, sem as taxas do canal. As taxas da planilha vêm junto.</p>}
          {res.anuncios.length > 0 && <>
            <h3>Qual produto é cada anúncio?</h3>
            <p className="note">Escolha o produto do seu cadastro para o custo e o lucro saírem certos. Variação diferente (cor, desenho) pode ser outro produto. Sem produto, o item entra com o nome do anúncio e custo zero.</p>
            <ul className="ligacoes">{res.anuncios.map((a) => {
              const k = chaveAnuncio(a); const p = custoDe(lig[k] ?? '')
              const qtd = res.novas.reduce((t, v) => t + v.itens.filter((i) => chaveAnuncio(i) === k).reduce((s, i) => s + i.qtd, 0), 0)
              return (
                <li key={k}>
                  <p><strong>{a.titulo}</strong>{a.variacao && <span className="note"> {a.variacao.replace(/\s*\|\s*/g, ' · ')}</span>} <span className="note">({qtd} {qtd === 1 ? 'unidade' : 'unidades'}, {money(a.precoCents)} cada)</span></p>
                  <Combo id={`ml-${k}`} value={lig[k] ?? ''} onChange={(v) => setLig({ ...lig, [k]: v })} options={nomes} placeholder="Produto do cadastro (opcional)" maxLength={80}
                    detalhe={(n) => { const x = custoDe(n); return x ? `custo ${money(x.unit)}` : '' }} />
                  <small className={p ? 'note' : 'loss'}>{p ? `Custo ${money(p.unit)} por unidade` : 'Sem produto: custo zero'}</small>
                </li>)
            })}</ul>
          </>}
          {res.canceladas > 0 && <label className="check"><input type="checkbox" checked={canceladas} onChange={(e) => setCanceladas(e.target.checked)} /> Trazer também as canceladas (entram como Cancelado)</label>}
          {semCusto > 0 && <p className="note">{semCusto} {semCusto === 1 ? 'anúncio' : 'anúncios'} sem produto. Dá para cadastrar depois: aparecem em Produto, em "Dos pedidos, ainda sem custo".</p>}
          <div className="rowacts modalacts">
            <button type="button" onClick={onClose}>Cancelar</button>
            <button type="button" className="primary" disabled={!aImportar.length || indo} onClick={() => void importar()}>{indo ? 'Importando...' : `Importar ${aImportar.length} ${aImportar.length === 1 ? 'venda' : 'vendas'}`}</button>
          </div>
        </>
      )}
      {feito && <><p role="status" className="ok">{feito}</p><div className="rowacts modalacts"><button type="button" className="primary" onClick={onClose}>Ver os pedidos</button></div></>}
    </Modal>
  )
}
