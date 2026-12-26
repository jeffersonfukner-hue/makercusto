// Controle financeiro (Pro): resultado do mês em dinheiro real, lançamentos (despesas, aportes, retiradas e devoluções), contas fixas do mês e sócios.
// Regras e contas em domain/financeiro.ts; decisões em docs/PLANO_FINANCEIRO.md.
import { usePalco } from './Layout'
import { CaminhoDinheiro, PalcoTopo } from './Palco'
import { ABRIR_ABA_FIN } from './domain/avisos'
import { CampoLista } from './CampoLista'
import { Comprovantes } from './Comprovantes'
import type { Comprovante, ComprovanteDraft } from './domain/comprovante'
import { armazem } from './armazem'
import { useEffect, useState } from 'react'
import { Abas } from './Abas'
import { Compras, ParcelasAPagar } from './Compras'
import type { Compra, CompraDraft } from './domain/compras'
import type { PlanoEdicao } from './domain/editarCompra'
import { Aviso } from './Aviso'
import { Combo, DateParts, Fld, Label, QuickForm, type QuickField } from './Campos'
import { ContasFin, opcoesContaFin } from './ContasFin'
import { ConferirExtrato, type ApiExtrato } from './ConferirExtrato'
import { nomeContaFin, type ContaFin, type ContaFinDraft } from './domain/contasFin'
import { Acao, ICONES } from './Icones'
import { BotaoConfirmar, BotaoExcluir } from './Janela'
import { AcoesFicha, Ficha, FormComLista, irParaTopo, ListaLateral, TituloLista, useDestaque, useFormLista, useTrocaSegura } from './FormLista'
import { Numeros } from './Numeros'
import { ListaFaltas, useConferir } from './Pendencias'
import { Tabela } from './Tabela'
import { AJUDA } from './ajuda'
import {
  APORTES, aportesDoMes, CATEGORIA_FILAMENTO, CATEGORIA_RECEITA, ENTRADAS, categoriasUsadas, RETIRADAS, contasDoMes, parcelasAPagar, type ParcelaAPagar, faltasConta, faltasLancamento, mesDe, nomeMes, resultadoMes, somarMes,
  type ContaDoMes, type ContaFixa, type ContaFixaDraft, type Lancamento, type LancamentoDraft, type TipoLancamento, resumoContasMes,
} from './domain/financeiro'
import { hojeISO, resumoPedidos, type Pedido } from './domain/pedidos'
import type { Cliente, ClienteDraft } from './domain/clientes'
import { Relatorios } from './Relatorios'
import type { PlanoContas } from './domain/dre'
import { FORMAS, rotuloForma, type FormaMov } from './domain/conciliacao/lerDescricao'
import { formatarDocumento, soDigitos } from './domain/documento'
import type { Supplier, SupplierDraft } from './domain/supplier'
import { CartoesResumo, type Sinal } from './FichaBase'
import type { Filament } from './domain/filament'
import type { Registro } from './domain/consumo'
import type { Supply } from './domain/supply'
import type { ApiRegistros } from './useRegistros'
import { dividir, divisaoDoMes, faltasSocio, materialDoMes, reservaValida, resumoSocios, somaParticipacao, type Pendente, type ResumoSocio, type Socio, type SocioDraft } from './domain/socios'
import { centavosTexto, diaBR, money, paraCentavos } from './format'

type Aba = 'resultado' | 'movimentos' | 'contas' | 'bancos' | 'socios' | 'relatorios'
// Movimentos (07/12/2026, desenho aprovado pelo dono): uma lista só; "Comprei material" abre a tela de compra (que alimenta o estoque).
type Sub = { ver: 'lanc'; tipo?: TipoLancamento; n: number } | { ver: 'compra'; abrir?: string; editar?: boolean; n: number }
type Opcao = { value: string; label: string }
/** Campo "Pago com" das janelas de pagamento (só aparece se houver conta cadastrada). */
const campoConta = (opcoes: Opcao[], label = 'Pago com a conta'): QuickField[] => opcoes.length ? [{ key: 'conta', label, kind: 'select', info: AJUDA.pagoComConta, initial: opcoes.length === 1 ? opcoes[0].value : '', options: [{ value: '', label: 'Não informar' }, ...opcoes] }] : []
type FormLanc = { tipo: TipoLancamento; data: string; valor: string; categoria: string; descricao: string; contaId: string; referente: string; socioId: string; devolver: boolean; vence: string; contaFinId: string
  forma: string; contraparte: string; documento: string; clienteId: string; fornecedorId: string }
type FormConta = { nome: string; categoria: string; valor: string; dia: string; ativa: boolean; desde: string; diaUtil: boolean }
const lancVazio = (data: string): FormLanc => ({ tipo: 'despesa', data, valor: '', categoria: '', descricao: '', contaId: '', referente: '', socioId: '', devolver: true, vence: '', contaFinId: '',
  forma: '', contraparte: '', documento: '', clienteId: '', fornecedorId: '' })
const contaVazia = (mes: string): FormConta => ({ nome: '', categoria: '', valor: '', dia: '', ativa: true, desde: mes, diaUtil: true })
const paraLanc = (f: FormLanc): LancamentoDraft => ({ tipo: f.tipo, data: f.data, valorCents: paraCentavos(f.valor), categoria: f.categoria, descricao: f.descricao, contaId: f.contaId, referente: f.referente,
  socioId: f.socioId, devolver: f.devolver, vence: f.vence, aPagar: false, compraId: '', contaFinId: f.contaFinId, pagoComId: '',
  forma: f.forma as FormaMov, contraparte: f.contraparte, documento: soDigitos(f.documento), clienteId: f.clienteId, fornecedorId: f.fornecedorId })
type FormSocio = { nome: string; participacao: string; ativo: boolean }
const socioVazio = (): FormSocio => ({ nome: '', participacao: '', ativo: true })
const paraSocio = (f: FormSocio): SocioDraft => ({ nome: f.nome, participacao: f.participacao.trim() === '' ? NaN : Number(f.participacao), ativo: f.ativo })
/** Categoria padrão ao trocar o tipo do lançamento. */
const categoriaPadrao = (t: TipoLancamento) => (t === 'retirada' ? RETIRADAS[0] : t === 'aporte' ? APORTES[0] : t === 'receita' ? CATEGORIA_RECEITA : '')
const TIPO_ROTULO: Record<TipoLancamento, string> = { despesa: 'Despesa do negócio', receita: 'Entrou dinheiro', aporte: 'Sócio colocou', retirada: 'Retirada', devolucao: 'Devolução a sócio' }
const paraConta = (f: FormConta): ContaFixaDraft => ({ nome: f.nome, categoria: f.categoria, valorCents: paraCentavos(f.valor, 0), dia: f.dia.trim() === '' ? NaN : Number(f.dia), ativa: f.ativa, desde: f.desde, diaUtil: f.diaUtil })
const sinal = (c: number) => (c < 0 ? `- ${money(-c)}` : money(c))

export function Financeiro({ plano = {}, onPlano = () => {}, clientes = [], fornecedores = [], onAddCliente, onAddFornecedor, pedidos, filamentos, lancs, contas, onAddLanc, onUpdateLanc, onRemoveLanc, onAddConta, onUpdateConta, onRemoveConta,
  socios = [], onAddSocio = async () => {}, onUpdateSocio = async () => {}, onRemoveSocio = () => {},
  producoes = null, insumos = [], reserva = 10, onReserva = () => {},
  compras = [], listas = { marcas: [], cores: [], fornecedores: [] }, onCompra = async () => {}, onEditarCompra, onPreverEdicao, onExcluirCompra = async () => {}, onPagarParcela = async () => {}, contasFin = [], onAddContaFin = async () => {}, onUpdateContaFin = async () => {}, onRemoveContaFin = () => {}, comprovantes = [], onAddComp = async () => {}, onUpdateComp = async () => {}, onRemoveComp = () => {}, extrato = null, msg, hoje = hojeISO() }: {
  pedidos: Pedido[]; filamentos: Filament[]; lancs: Lancamento[]; contas: ContaFixa[]
  plano?: PlanoContas; onPlano?: (p: PlanoContas) => void
  clientes?: Cliente[]; fornecedores?: Supplier[]; onAddCliente?: (d: ClienteDraft) => Promise<void>; onAddFornecedor?: (d: SupplierDraft) => Promise<void>
  onAddLanc: (d: LancamentoDraft) => Promise<void>; onUpdateLanc: (l: Lancamento) => Promise<void>; onRemoveLanc: (id: string) => void
  onAddConta: (d: ContaFixaDraft) => Promise<void>; onUpdateConta: (c: ContaFixa) => Promise<void>; onRemoveConta: (id: string) => void
  socios?: Socio[]; onAddSocio?: (d: SocioDraft) => Promise<void>; onUpdateSocio?: (x: Socio) => Promise<void>; onRemoveSocio?: (id: string) => void
  producoes?: ApiRegistros; insumos?: Supply[]; reserva?: number; onReserva?: (n: number) => void
  compras?: Compra[]; listas?: { marcas: string[]; cores: string[]; fornecedores: string[] }; onCompra?: (d: CompraDraft) => Promise<void>; onEditarCompra?: (antiga: Compra, d: CompraDraft) => Promise<void>; onPreverEdicao?: (antiga: Compra, d: CompraDraft) => PlanoEdicao; onExcluirCompra?: (c: Compra) => Promise<void>; onPagarParcela?: (l: Lancamento[], data: string, contaFinId: string) => Promise<void>
  comprovantes?: Comprovante[]; onAddComp?: (d: ComprovanteDraft) => Promise<void>; onUpdateComp?: (c: Comprovante) => Promise<void>; onRemoveComp?: (id: string) => void
  contasFin?: ContaFin[]; onAddContaFin?: (d: ContaFinDraft) => Promise<void>; onUpdateContaFin?: (c: ContaFin) => Promise<void>; onRemoveContaFin?: (id: string) => void
  extrato?: ApiExtrato | null; msg: string; hoje?: string
}) {
  // Aviso do Painel pode abrir direto uma aba (ex.: Contas ou Sócios).
  const [inicio] = useState(() => { try { const a = sessionStorage.getItem(ABRIR_ABA_FIN); sessionStorage.removeItem(ABRIR_ABA_FIN); return a } catch { return null } })
  const [sub, setSub] = useState<Sub>(() => (inicio === 'compras' ? { ver: 'compra', n: 1 } : { ver: 'lanc', n: 0 }))
  const [aba, setAba] = useState<Aba>(() => (inicio === 'compras' ? 'movimentos' : inicio === 'contas' || inicio === 'socios' || inicio === 'movimentos' || inicio === 'bancos' || inicio === 'relatorios' ? inicio : 'resultado'))
  const lancar = (tipo: TipoLancamento) => setSub((x) => ({ ver: 'lanc', tipo, n: x.n + 1 }))
  const abrirCompra = (abrir?: string, editar = false) => setSub((x) => ({ ver: 'compra', abrir, editar, n: x.n + 1 }))
  const [mes, setMes] = useState(mesDe(hoje))
  const r = resultadoMes({ pedidos, filamentos, lancs, contas, mes, hoje })
  const antes = resultadoMes({ pedidos, filamentos, lancs, contas, mes: somarMes(mes, -1), hoje })
  const doMes = contasDoMes(contas, lancs, mes, hoje)
  // Cartões da empresa: as parcelas deles viram uma fatura por vencimento. Cartão de sócio não gera conta a pagar.
  const cartoes = Object.fromEntries(contasFin.filter((x) => x.tipo === 'cartao' && !x.dono).map((x) => [x.id, nomeContaFin(x)]))
  const parcelas = parcelasAPagar(lancs, hoje, cartoes)
  const contasEmpresa = opcoesContaFin(contasFin.filter((x) => !x.dono), socios, '', true)
  const atrasadas = doMes.filter((c) => c.atrasada).length + parcelas.filter((p) => p.atrasada).length
  const categorias = categoriasUsadas(lancs, contas)
  const resumo = resumoSocios(socios, lancs, hoje)
  const aDevolver = resumo.reduce((t, x) => t + x.aDevolver, 0)
  const devAtrasadas = resumo.reduce((t, x) => t + x.pendentes.filter((p) => p.atrasado).length, 0)
  // Produções do mês (nuvem) para a reposição do material; sem nuvem, as que estão no aparelho.
  const [regs, setRegs] = useState<Registro[] | null>(null)
  useEffect(() => {
    let vivo = true
    setRegs(null)
    const local = () => { try { return JSON.parse(armazem.getItem('makercusto:producoes') ?? '[]') as Registro[] } catch { return [] } }
    if (!producoes?.doMes) { setRegs(local()); return }
    producoes.doMes(mes).then((l) => { if (vivo) setRegs(l) }, () => { if (vivo) setRegs(local()) })
    return () => { vivo = false }
  }, [producoes, mes])
  const material = materialDoMes(regs ?? [], filamentos, insumos, mes)
  const palco = usePalco()
  const irLancar = (tipo?: TipoLancamento) => { if (tipo) lancar(tipo); else abrirCompra(); setAba('movimentos') }
  const emAberto = doMes.filter((x) => !x.pago)

  return (
    <>
      <div className="mesnav" role="group" aria-label="Mês">
        <button type="button" onClick={() => setMes(somarMes(mes, -1))} aria-label="Mês anterior">‹</button>
        <strong aria-live="polite">{nomeMes(mes)}</strong>
        <button type="button" onClick={() => setMes(somarMes(mes, 1))} aria-label="Próximo mês">›</button>
        {mes !== mesDe(hoje) && <button type="button" className="textbtn" onClick={() => setMes(mesDe(hoje))}>Voltar para este mês</button>}
      </div>
      {(!palco || aba !== 'resultado') && <Numeros itens={[
        { valor: money(r.entrou), rotulo: 'entrou' }, { valor: money(r.saiu), rotulo: 'saiu' },
        { valor: sinal(r.sobrou), rotulo: 'sobrou', ruim: r.sobrou < 0 }, { valor: money(r.retiradas), rotulo: 'retiradas' },
      ]} />}
      <Aviso info={msg} />
      <Abas rotulo="Financeiro" ativa={aba} onChange={setAba} abas={[
        { chave: 'resultado', titulo: 'Resumo' },
        { chave: 'movimentos', titulo: 'Movimentos', contagem: lancs.filter((l) => mesDe(l.data) === mes).length },
        { chave: 'contas', titulo: 'A pagar', contagem: atrasadas, pendente: atrasadas > 0 },
        { chave: 'bancos', titulo: 'Bancos e cartões' },
        { chave: 'socios', titulo: 'Sócios', contagem: devAtrasadas, pendente: devAtrasadas > 0 },
        { chave: 'relatorios', titulo: 'Relatórios' },
      ]} />
      <div role="tabpanel" id="painel-relatorios" aria-labelledby="tab-relatorios" hidden={aba !== 'relatorios'}>
        {aba === 'relatorios' && <Relatorios mes={mes} pedidos={pedidos} filamentos={filamentos} lancs={lancs} plano={plano} onPlano={onPlano}
          clientes={clientes} fornecedores={fornecedores} onUpdateLanc={onUpdateLanc} />}
      </div>
      <div role="tabpanel" id="painel-resultado" aria-labelledby="tab-resultado" hidden={aba !== 'resultado'}>
        {palco ? (
          <div className="palcotela">
            <section className="painelp" aria-labelledby="fin-lancar"><h2 id="fin-lancar">O que aconteceu?</h2>
              <div className="lancarp">
                <button type="button" onClick={() => irLancar('receita')}>{ICONES.mais}<span>Entrou dinheiro</span></button>
                <button type="button" onClick={() => irLancar('despesa')}>{ICONES.menos}<span>Paguei uma despesa</span></button>
                <button type="button" onClick={() => irLancar()}>{ICONES.rolo}<span>Comprei material</span></button>
                <button type="button" onClick={() => irLancar('aporte')}>{ICONES.clientes}<span>Movimento de sócio</span></button>
              </div>
              <h2>Contas de {nomeMes(mes)}</h2>
              {!emAberto.length ? <p className="note">Nenhuma conta fixa em aberto.</p> : <dl className="contasp">{emAberto.map((x) => (
                <div key={x.conta.id}><dt>{x.conta.nome}<small className={x.atrasada ? 'loss' : undefined}>{x.atrasada ? 'Venceu' : 'Vence'} {diaBR(x.venc)}</small></dt><dd>{money(x.conta.valorCents)}</dd></div>))}</dl>}
              <p className="rowacts"><button type="button" onClick={() => setAba('contas')}>Pagar ou cadastrar contas</button></p>
            </section>
            <div className="palco">
              <PalcoTopo rotulo={`Sobrou em ${nomeMes(mes)}`} numero={r.sobrou < 0 ? `− ${money(-r.sobrou)}` : money(r.sobrou)} ruim={r.sobrou < 0} dados={[
                { rotulo: 'Contas em aberto', valor: money(r.contasAbertas) }, { rotulo: 'A receber de pedidos', valor: money(r.aReceber), sinal: r.aReceber > 0 ? 'bom' : undefined }]} />
              <CaminhoDinheiro r={r} />
              <Resultado r={r} antes={antes.sobrou} mesAntes={nomeMes(somarMes(mes, -1))} aportes={aportesDoMes(lancs, mes)} aDevolver={aDevolver} />
            </div>
          </div>
        ) : <Resultado r={r} antes={antes.sobrou} mesAntes={nomeMes(somarMes(mes, -1))} aportes={aportesDoMes(lancs, mes)} aDevolver={aDevolver} />}
      </div>
      <div role="tabpanel" id="painel-movimentos" aria-labelledby="tab-movimentos" hidden={aba !== 'movimentos'}>
        <div className="novomov" role="group" aria-label="Lançar">
          <span>Lançar:</span>
          <button type="button" aria-pressed={sub.ver === 'compra'} onClick={() => abrirCompra()}>{ICONES.mais}<span>Comprei material</span></button>
          <button type="button" aria-pressed={sub.ver === 'lanc' && sub.tipo === 'despesa'} onClick={() => lancar('despesa')}>{ICONES.mais}<span>Paguei uma despesa</span></button>
          <button type="button" aria-pressed={sub.ver === 'lanc' && sub.tipo === 'receita'} onClick={() => lancar('receita')}>{ICONES.mais}<span>Entrou dinheiro</span></button>
          <button type="button" aria-pressed={sub.ver === 'lanc' && sub.tipo === 'aporte'} onClick={() => lancar('aporte')}>{ICONES.mais}<span>Movimento de sócio</span></button>
        </div>
        {sub.ver === 'compra' ? (
          <>
            <p><button type="button" className="linkish" onClick={() => setSub((x) => ({ ver: 'lanc', n: x.n + 1 }))}>‹ Voltar para Movimentos</button></p>
            <Compras key={sub.n} mes={mes} hoje={hoje} compras={compras} socios={socios} contasFin={contasFin} listas={listas} comprovantes={comprovantes} onAnexarComp={onAddComp} onSalvar={onCompra} onEditar={onEditarCompra} onPrever={onPreverEdicao} onExcluir={onExcluirCompra} abrirCompra={sub.abrir} editarAoAbrir={sub.editar} />
          </>
        ) : (
          <>
            <Comprovantes lista={comprovantes} lancs={lancs} contasFin={contasFin} categorias={categorias} onAdd={onAddComp} onUpdate={onUpdateComp} onRemove={onRemoveComp} onUpdateLanc={onUpdateLanc} onAddLanc={onAddLanc} />
            <Lancamentos key={sub.n} mes={mes} hoje={hoje} lancs={lancs} contas={contas} contasFin={contasFin} filamentos={filamentos} socios={socios} resumo={resumo} tipoInicial={sub.tipo}
              irSocios={() => setAba('socios')} onAdd={onAddLanc} onUpdate={onUpdateLanc} onRemove={onRemoveLanc} onAbrirCompra={abrirCompra} />
          </>
        )}
      </div>
      <div role="tabpanel" id="painel-contas" aria-labelledby="tab-contas" hidden={aba !== 'contas'}>
        <Contas aReceber={resumoPedidos(pedidos, hoje).aReceber} mes={mes} hoje={hoje} doMes={doMes} contas={contas} onPagar={onAddLanc} onDesfazer={onRemoveLanc} parcelas={parcelas} onPagarParcela={onPagarParcela} contasEmpresa={contasEmpresa}
          onAdd={onAddConta} onUpdate={onUpdateConta} onRemove={onRemoveConta} />
      </div>
      <div role="tabpanel" id="painel-bancos" aria-labelledby="tab-bancos" hidden={aba !== 'bancos'}>
        <ContasFin hoje={hoje} lista={contasFin} socios={socios} lancs={lancs} pedidos={pedidos} compras={compras} faturas={parcelas}
          onAdd={onAddContaFin} onUpdate={onUpdateContaFin} onRemove={onRemoveContaFin} />
        {/* Conferir extrato fica dentro de Bancos e cartões (07/12/2026, desenho aprovado). */}
        {aba === 'bancos' && extrato && contasFin.some((x) => x.tipo === 'conta') && <div id="extrato"><ConferirExtrato api={extrato} contas={contasFin} hoje={hoje} categorias={categorias} onAddLanc={onAddLanc}
          lancs={lancs} clientes={clientes} fornecedores={fornecedores} onAddCliente={onAddCliente} onAddFornecedor={onAddFornecedor} /></div>}
      </div>
      <div role="tabpanel" id="painel-socios" aria-labelledby="tab-socios" hidden={aba !== 'socios'}>
        <Socios hoje={hoje} mes={mes} socios={socios} contasEmpresa={contasEmpresa} resumo={resumo} sobrou={r.sobrou} lancs={lancs} onDevolver={onAddLanc}
          material={material} carregando={regs === null} reserva={reserva} onReserva={onReserva}
          onAdd={onAddSocio} onUpdate={onUpdateSocio} onRemove={onRemoveSocio} />
      </div>
    </>
  )
}

function Resultado({ r, antes, mesAntes, aportes, aDevolver }: { r: ReturnType<typeof resultadoMes>; antes: number; mesAntes: string; aportes: number; aDevolver: number }) {
  type L = { rotulo: string; valor: string; cls?: string }
  const linhas: L[] = [
    { rotulo: 'Recebido dos pedidos', valor: money(r.recebido) },
    ...(r.outrasEntradas ? [{ rotulo: 'Outras entradas', valor: money(r.outrasEntradas) }] : []),
    ...(r.taxas ? [{ rotulo: 'Taxas dos canais', valor: `- ${money(r.taxas)}` }] : []),
    { rotulo: 'Entrou', valor: money(r.entrou), cls: 'total' },
    ...r.porCategoria.map((x) => ({ rotulo: x.categoria === CATEGORIA_FILAMENTO ? 'Filamento (compras)' : x.categoria, valor: `- ${money(x.valor)}` })),
    { rotulo: 'Saiu', valor: `- ${money(r.saiu)}`, cls: 'total' },
    { rotulo: 'Sobrou', valor: sinal(r.sobrou), cls: r.sobrou < 0 ? 'total loss' : 'total' },
    ...(r.retiradas ? [{ rotulo: 'Retiradas', valor: `- ${money(r.retiradas)}` }, { rotulo: 'Ficou no negócio', valor: sinal(r.ficou), cls: r.ficou < 0 ? 'total loss' : 'total' }] : []),
  ]
  const dif = r.sobrou - antes
  return (
    <section className="card2">
      <h2>De onde veio e para onde foi</h2>
      <dl className="extrato">{linhas.map((x) => <div key={x.rotulo} className={x.cls}><dt>{x.rotulo}</dt><dd>{x.valor}</dd></div>)}</dl>
      <p className="note">{dif === 0 ? `Igual a ${mesAntes}.` : `${dif > 0 ? 'Sobrou mais' : 'Sobrou menos'} que em ${mesAntes}: ${money(Math.abs(dif))} de diferença.`}</p>
      <ul className="note lista">
        <li>Lucro estimado dos pedidos entregues no mês: <strong>{money(r.lucroPedidos)}</strong>. A diferença para o "Sobrou" vem das compras para estoque, das contas e do que ainda vai receber.</li>
        {r.aReceber > 0 && <li>Ainda a receber de pedidos: <strong>{money(r.aReceber)}</strong>.</li>}
        {r.contasAbertas > 0 && <li>Contas fixas deste mês ainda sem pagamento: <strong>{money(r.contasAbertas)}</strong> (valor previsto).</li>}
        {r.investimento > 0 && <li>Investimento em equipamento pago neste mês: <strong>{money(r.investimento)}</strong>. Fica fora do resultado: a impressora se paga com o tempo, não no mês da compra (o desgaste já entra no custo de cada peça).</li>}
        {aportes > 0 && <li>Os sócios colocaram <strong>{money(aportes)}</strong> neste mês (dinheiro, material ou equipamento). Não entra no resultado: é investimento ou empréstimo deles.</li>}
        {aDevolver > 0 && <li>A empresa deve devolver aos sócios: <strong>{money(aDevolver)}</strong>. Veja na aba Sócios.</li>}
      </ul>
    </section>
  )
}

type Filtro = 'tudo' | 'entradas' | 'saidas' | 'compras'
const ENTRA = (t: TipoLancamento) => t === 'receita' || t === 'aporte'
function Lancamentos({ mes, hoje, lancs, contas, contasFin, filamentos, socios, resumo, irSocios, onAdd, onUpdate, onRemove, tipoInicial, onAbrirCompra }: {
  mes: string; hoje: string; lancs: Lancamento[]; contas: ContaFixa[]; contasFin: ContaFin[]; filamentos: Filament[]; socios: Socio[]; resumo: ResumoSocio[]
  irSocios: () => void; onAdd: (d: LancamentoDraft) => Promise<void>; onUpdate: (l: Lancamento) => Promise<void>; onRemove: (id: string) => void
  tipoInicial?: TipoLancamento; onAbrirCompra?: (ref: string, editar?: boolean) => void
}) {
  const dataPadrao = mesDe(hoje) === mes ? hoje : `${mes}-01`
  const [f, setF] = useState<FormLanc>(() => { const v = lancVazio(dataPadrao); return tipoInicial ? { ...v, tipo: tipoInicial, categoria: categoriaPadrao(tipoInicial) } : v })
  const [filtro, setFiltro] = useState<Filtro>('tudo')
  // Padrão formulário + lista (FormLista.tsx): novo, ver (ficha em leitura) ou editar.
  const [modo, setModo] = useState<{ tipo: 'novo' } | { tipo: 'ver' | 'editar'; id: string }>({ tipo: 'novo' })
  const [base, setBase] = useState<FormLanc>(f) // como o formulário estava ao abrir: diferente disso = alteração sem salvar
  const [nota, setNota] = useState('')
  const editando = modo.tipo === 'editar' ? modo.id : null
  const draft = paraLanc(f)
  const c = useConferir(faltasLancamento(draft), 'lanc')
  const dest = useDestaque(lancs.map((l) => l.id))
  const carregar = (x: FormLanc) => { setF(x); setBase(x); setNota(''); c.limpar() }
  const salvar = async (): Promise<boolean> => {
    if (!c.conferir()) { setNota(''); irParaTopo('lanc-form'); return false }
    try {
      if (editando) { await onUpdate({ id: editando, ...draft }); setBase(f); setModo({ tipo: 'ver', id: editando }); setNota('Alterações salvas.'); irParaTopo('ficha-topo'); dest.destacar(editando) }
      else { dest.antesDeCriar(); await onAdd(draft); const n = lancVazio(f.data); setF(n); setBase(n); setNota('Salvo. Ele está piscando na lista.') }
      c.limpar(); return true
    } catch (e) { dest.cancelar(); setNota((e as Error).message); return false }
  }
  const troca = useTrocaSegura(modo.tipo !== 'ver' && JSON.stringify(f) !== JSON.stringify(base), salvar)
  const paraForm = (l: Lancamento): FormLanc => ({ tipo: l.tipo, data: l.data, valor: centavosTexto(l.valorCents), categoria: l.categoria, descricao: l.descricao, contaId: l.contaId, referente: l.referente,
    socioId: l.socioId, devolver: l.devolver || !l.socioId, vence: l.vence, contaFinId: l.contaFinId,
    forma: l.forma ?? '', contraparte: l.contraparte ?? '', documento: l.documento ? formatarDocumento(l.documento) : '', clienteId: l.clienteId ?? '', fornecedorId: l.fornecedorId ?? '' })
  const abrir = (id: string) => troca.pedir(() => { setModo({ tipo: 'ver', id }); setNota(''); c.limpar(); irParaTopo('ficha-topo') })
  const editar = (l: Lancamento) => { carregar(paraForm(l)); setModo({ tipo: 'editar', id: l.id }); irParaTopo('lanc-form') }
  const novo = () => troca.pedir(() => { carregar(lancVazio(dataPadrao)); setModo({ tipo: 'novo' }); irParaTopo('lanc-form') })
  type Linha = { id: string; data: string; descricao: string; categoria: string; valor: number; lanc?: Lancamento }
  const nomeConta = (id: string) => contas.find((x) => x.id === id)?.nome
  const nomeSocio = (id: string) => socios.find((x) => x.id === id)?.nome ?? 'sócio removido'
  const ativos = socios.filter((x) => x.ativo || x.id === f.socioId)
  const precisaSocio = f.tipo === 'aporte' || f.tipo === 'devolucao'
  const credito = (f.tipo === 'despesa' && !!f.socioId) || f.tipo === 'aporte'
  const deveA = resumo.find((x) => x.socio.id === f.socioId)?.aDevolver ?? 0
  const quem = (l: Lancamento) => !l.socioId ? '' : l.tipo === 'despesa' ? ` · pago por ${nomeSocio(l.socioId)}${l.devolver ? ' (a devolver)' : ''}`
    : l.tipo === 'aporte' ? ` · ${nomeSocio(l.socioId)}${l.devolver ? ' (a devolver)' : ' (investimento)'}` : ` · ${nomeSocio(l.socioId)}`
  const escolherTipo = (t: TipoLancamento) => setF({ ...f, tipo: t, categoria: categoriaPadrao(t), socioId: t === 'despesa' || t === 'receita' ? '' : f.socioId, devolver: true, vence: '' })
  // Pago com: conta ou cartão. Na despesa, escolher um de sócio já marca o sócio que pagou. No aporte em dinheiro, é a conta onde entrou.
  const opcoesFin = opcoesContaFin(f.tipo === 'despesa' ? contasFin : contasFin.filter((x) => !x.dono), socios, f.contaFinId, f.tipo !== 'despesa')
  const mostraFin = contasFin.length > 0 && (f.tipo !== 'aporte' || f.categoria === 'Dinheiro')
  const escolherFin = (id: string) => { const x = contasFin.find((k) => k.id === id); setF({ ...f, contaFinId: id, socioId: f.tipo === 'despesa' && x ? x.dono : f.socioId }) }
  const linhas: Linha[] = [
    ...lancs.filter((l) => mesDe(l.data) === mes).map((l) => ({ id: l.id, data: l.data, descricao: (l.descricao || (l.contaId ? `Conta: ${nomeConta(l.contaId) ?? 'conta fixa'}` : TIPO_ROTULO[l.tipo])) + quem(l),
      categoria: l.tipo === 'aporte' ? `Aporte: ${l.categoria}` : l.categoria, valor: l.valorCents, lanc: l })),
    ...filamentos.filter((x) => !x.compraId && mesDe(x.boughtAt) === mes).map((x) => ({ id: `fil-${x.id}`, data: x.boughtAt, descricao: `${x.name} (cadastro de filamentos)`, categoria: CATEGORIA_FILAMENTO, valor: x.priceCents })),
  ].sort((a, b) => b.data.localeCompare(a.data))
  const aberta = modo.tipo === 'ver' ? linhas.find((x) => x.id === modo.id) : undefined
  const entra = (x: Linha) => !!x.lanc && ENTRA(x.lanc.tipo)
  const filtradas = linhas.filter((x) => filtro === 'tudo' || (filtro === 'entradas' ? entra(x) : filtro === 'saidas' ? !entra(x) : !!x.lanc?.compraId || !x.lanc))
  const fin = (id: string) => contasFin.find((x) => x.id === id)
  const fichaLanc = (x: Linha) => {
    const l = x.lanc
    const daCompra = !!l?.compraId
    return (
      <Ficha titulo={l ? TIPO_ROTULO[l.tipo] : 'Filamento cadastrado'} sub={x.categoria} selo={l?.aPagar ? 'A pagar' : entra(x) ? 'Entrada' : 'Saída'}
        resumo={[
          { rotulo: 'Valor', valor: `${entra(x) ? '+' : '−'} ${money(x.valor)}`, sinal: (entra(x) ? 'bom' : '') as Sinal },
          { rotulo: l?.aPagar ? 'Vence em' : l?.tipo === 'aporte' ? 'Data' : l?.tipo === 'receita' ? 'Recebido em' : 'Pago em', valor: diaBR(l?.aPagar && l.vence ? l.vence : x.data),
            sinal: (l?.aPagar ? 'atencao' : '') as Sinal },
        ]}
        linhas={[
        { rotulo: 'Descrição', valor: l ? l.descricao : x.descricao },
        { rotulo: l?.tipo === 'despesa' ? 'Como pagou' : 'Como recebeu', valor: l?.forma ? rotuloForma(l.forma) : '' },
        { rotulo: l?.tipo === 'despesa' ? 'Quem recebeu' : 'Quem pagou', valor: l?.contraparte ? `${l.contraparte}${l.documento ? ` · ${formatarDocumento(l.documento)}` : ''}` : '' },
        { rotulo: 'Conta fixa', valor: l?.contaId ? nomeConta(l.contaId) ?? 'conta fixa' : '' },
        { rotulo: l?.tipo === 'despesa' ? 'Pago por' : 'Sócio', valor: l?.socioId ? nomeSocio(l.socioId) : l?.tipo === 'despesa' ? 'Caixa da empresa' : '' },
        { rotulo: l?.tipo === 'aporte' || l?.tipo === 'receita' ? 'Entrou na conta' : 'Pago com', valor: l && fin(l.contaFinId) ? nomeContaFin(fin(l.contaFinId)!) : '' },
        { rotulo: 'Volta para o sócio', valor: l?.socioId && (l.tipo === 'despesa' || l.tipo === 'aporte') ? (l.devolver ? `Sim${l.vence && !l.aPagar ? `, até ${diaBR(l.vence)}` : ''}` : 'Não, investimento') : '' },
        { rotulo: 'Situação', valor: l?.aPagar ? 'A pagar: marque o pagamento na aba Contas' : '' },
      ]} acoes={<>
        {l && !daCompra && <button type="button" className="primary" onClick={() => editar(l)}>Editar</button>}
        {daCompra && onAbrirCompra && <button type="button" className="primary" onClick={() => onAbrirCompra(l!.compraId, true)}>Editar a compra</button>}
        {l && !daCompra && <BotaoConfirmar label="Excluir" classe="danger" titulo={`Excluir lançamento de ${money(x.valor)}?`} texto="Não dá para desfazer." acao="Excluir"
          onConfirm={() => { onRemove(l.id); setModo({ tipo: 'novo' }) }} />}
        <button type="button" onClick={novo}>{ICONES.mais}<span>Novo movimento</span></button>
      </>}>
        {daCompra && <p className="note">Veio de uma compra. Para mudar, edite a compra: rolos, estoque e lançamentos se ajustam juntos.{onAbrirCompra && <> <button type="button" className="linkish" onClick={() => onAbrirCompra(l!.compraId)}>Ver a compra</button></>}</p>}
        {!l && <p className="note">Rolo lançado no cadastro de filamentos. <a href="#/filamentos">Abrir Filamentos</a></p>}
      </Ficha>
    )
  }
  return (
    <FormComLista form={aberta ? fichaLanc(aberta) : (
      <section className="card2" id="lanc-form" tabIndex={-1}>
        <h2>{editando ? 'Editar lançamento' : 'Novo lançamento'}</h2>
        <form onSubmit={(e) => { e.preventDefault(); void salvar() }} noValidate>
          <fieldset className="startpref"><legend>O que foi</legend>
            {(['despesa', 'receita', 'aporte', 'retirada', 'devolucao'] as const).map((t) => (
              <label key={t}><input type="radio" name="tipolanc" checked={f.tipo === t} onChange={() => escolherTipo(t)} /> {TIPO_ROTULO[t]}</label>
            ))}
          </fieldset>
          {precisaSocio && !socios.length && <p className="note">Cadastre os sócios primeiro. <button type="button" className="textbtn" onClick={irSocios}>Ir para Sócios</button></p>}
          {f.tipo === 'aporte' && <p className="note">Dinheiro, material ou equipamento que o sócio pôs na empresa. Não conta como receita nem despesa. Filamento cadastrado em Filamentos já entra nas despesas sozinho: para dizer que um sócio pagou, lance aqui como Material.</p>}
          {f.tipo === 'devolucao' && <p className="note">A empresa devolvendo ao sócio o que ele pagou ou emprestou. Não é despesa: o custo já entrou quando foi gasto.{f.socioId && <> A empresa deve a {nomeSocio(f.socioId)}: <strong>{money(deveA)}</strong>.</>}</p>}
          <div className="pair">
            <Fld id={c.id('valor')} missing={c.falta('valor')} label={f.tipo === 'aporte' ? 'Valor' : f.tipo === 'receita' ? 'Valor recebido' : 'Valor pago'} info={AJUDA.valorLancamento} unit="R$" value={f.valor} onChange={(v) => setF({ ...f, valor: v })} />
            <DateParts id={c.id('data')} missing={c.falta('data')} legend={f.tipo === 'aporte' ? 'Data' : f.tipo === 'receita' ? 'Recebido em' : 'Pago em'} info={AJUDA.dataLancamento} value={f.data} onChange={(v) => setF({ ...f, data: v })} />
          </div>
          {(socios.length > 0 || precisaSocio) && (f.tipo !== 'retirada' || socios.length > 0) && f.tipo !== 'receita' && (
            <div className="pair">
              <Fld id={c.id('socio')} missing={c.falta('socio')} label={f.tipo === 'despesa' ? 'Pago por' : f.tipo === 'retirada' ? 'Quem retirou (opcional)' : 'Sócio'}
                info={f.tipo === 'despesa' ? AJUDA.pagoPor : f.tipo === 'retirada' ? AJUDA.quemRetirou : AJUDA.socioLanc}>
                <select value={f.socioId} onChange={(e) => setF({ ...f, socioId: e.target.value })}>
                  <option value="">{f.tipo === 'despesa' ? 'Caixa da empresa' : f.tipo === 'retirada' ? 'Não informar' : 'Escolha o sócio'}</option>
                  {ativos.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
                </select>
              </Fld>
              {f.tipo === 'aporte' && (
                <Fld id={c.id('categoria')} missing={c.falta('categoria')} label="O que entrou" info={AJUDA.oQueEntrou}>
                  <select value={f.categoria} onChange={(e) => setF({ ...f, categoria: e.target.value })}>{APORTES.map((x) => <option key={x}>{x}</option>)}</select>
                </Fld>
              )}
              {f.tipo === 'retirada' && (
                <Fld label="Tipo de retirada" info={AJUDA.tipoRetirada}>
                  <select value={(RETIRADAS as readonly string[]).includes(f.categoria) ? f.categoria : RETIRADAS[0]} onChange={(e) => setF({ ...f, categoria: e.target.value })}>{RETIRADAS.map((x) => <option key={x}>{x}</option>)}</select>
                </Fld>
              )}
            </div>
          )}
          {f.tipo === 'retirada' && !socios.length && (
            <Fld label="Tipo de retirada" info={AJUDA.tipoRetirada}>
              <select value={(RETIRADAS as readonly string[]).includes(f.categoria) ? f.categoria : RETIRADAS[0]} onChange={(e) => setF({ ...f, categoria: e.target.value })}>{RETIRADAS.map((x) => <option key={x}>{x}</option>)}</select>
            </Fld>
          )}
          {mostraFin && (
            <Fld label={f.tipo === 'aporte' || f.tipo === 'receita' ? 'Entrou na conta' : 'Pago com'} info={AJUDA.pagoComConta}>
              <select value={f.contaFinId} onChange={(e) => escolherFin(e.target.value)}>
                <option value="">Não informar</option>
                {opcoesFin.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </Fld>
          )}
          {credito && (
            <fieldset className="startpref"><legend>Esse dinheiro volta para o sócio?<span className="sr">. {AJUDA.volta}</span></legend>
              <label><input type="radio" name="devolver" checked={f.devolver} onChange={() => setF({ ...f, devolver: true })} /> Sim, devolver</label>
              <label><input type="radio" name="devolver" checked={!f.devolver} onChange={() => setF({ ...f, devolver: false, vence: '' })} /> Não, fica como investimento</label>
            </fieldset>
          )}
          {credito && f.devolver && (
            <DateParts id={c.id('vence')} missing={c.falta('vence')} legend="Devolver até (opcional)" info={AJUDA.devolverAte} opcional value={f.vence} onChange={(v) => setF({ ...f, vence: v })} />
          )}
          <div className="pair">
            {f.tipo === 'receita' && (
              <Fld id={c.id('categoria')} missing={c.falta('categoria')} label="De onde veio" info={AJUDA.categoriaReceita}>
                <select value={f.categoria} onChange={(e) => setF({ ...f, categoria: e.target.value })}>{[...new Set([...ENTRADAS, f.categoria].filter(Boolean))].map((x) => <option key={x}>{x}</option>)}</select>
              </Fld>
            )}
            {f.tipo === 'despesa' && (
              <CampoLista tipo="categoriaDespesa" id={c.id('categoria')} missing={c.falta('categoria')} info={AJUDA.categoriaDespesa} value={f.categoria} onChange={(v) => setF({ ...f, categoria: v })} placeholder="Ex.: Embalagem" />
            )}
            {(f.tipo === 'despesa' || f.tipo === 'receita') && <>
              <Fld label={f.tipo === 'despesa' ? 'Como pagou (opcional)' : 'Como recebeu (opcional)'}>
                <select value={f.forma} onChange={(e) => setF({ ...f, forma: e.target.value })}>
                  <option value="">Não informar</option>{FORMAS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </Fld>
              <Fld caixa id={c.id('contraparte')} missing={c.falta('contraparte')} label={f.tipo === 'despesa' ? 'Quem recebeu (opcional)' : 'Quem pagou (opcional)'} mode="text" value={f.contraparte}
                onChange={(v) => setF({ ...f, contraparte: v, clienteId: '', fornecedorId: '' })} placeholder="Ex.: Loja do Filamento" maxLength={120} />
              <Fld id={c.id('documento')} missing={c.falta('documento')} label="CPF ou CNPJ (opcional)" mode="text" value={f.documento} onChange={(v) => setF({ ...f, documento: v })} placeholder="00.000.000/0000-00" />
            </>}
            <Fld caixa id={c.id('descricao')} missing={c.falta('descricao')} label="Descrição (opcional)" info={AJUDA.descricaoLancamento} mode="text" value={f.descricao} onChange={(v) => setF({ ...f, descricao: v })}
              placeholder={f.tipo === 'despesa' ? 'Ex.: caixas para envio' : f.tipo === 'receita' ? 'Ex.: venda na feira' : f.tipo === 'aporte' ? 'Ex.: impressora Bambu A1' : f.tipo === 'devolucao' ? 'Ex.: filamentos do cartão' : 'Ex.: pró-labore de dezembro'} maxLength={80} />
          </div>
          <ListaFaltas faltas={c.mostrar} prefixo="lanc" />
          <p className="rowacts">
            <button type="submit" className="primary">{editando ? 'Salvar alterações' : 'Salvar lançamento'}</button>
            {editando && <button type="button" onClick={() => troca.pedir(() => { setModo({ tipo: 'ver', id: editando }); c.limpar() })}>Cancelar edição</button>}
          </p>
          <Aviso info={nota} />
        </form>
      </section>
    )} lista={
      <section className="card2">
        <h2>Movimentos de {nomeMes(mes)} <span className="note">({linhas.length})</span></h2>
        <div className="filtros" role="group" aria-label="Mostrar">
          {([['tudo', 'Tudo'], ['entradas', 'Entradas'], ['saidas', 'Saídas'], ['compras', 'Compras de material']] as const).map(([k, t]) => (
            <button key={k} type="button" aria-pressed={filtro === k} onClick={() => setFiltro(k)}>{t}</button>
          ))}
        </div>
        {modo.tipo === 'ver' && <Aviso info={nota} />}
        {filtradas.length ? (
          <ListaLateral ativo={modo.tipo === 'novo' ? null : modo.id} destaque={dest.destaque} onAbrir={abrir} rotulo={(x) => `Abrir lançamento: ${linhas.find((k) => k.id === x.id)?.descricao}`}
            itens={filtradas.map((x) => ({ id: x.id, titulo: x.descricao || '-', sub: `${diaBR(x.data)} · ${x.categoria}`, valor: `${entra(x) ? '+' : '-'} ${money(x.valor)}`,
              nota: x.lanc?.compraId ? (x.lanc.aPagar ? 'a pagar' : 'da compra') : !x.lanc ? 'filamentos' : undefined }))} />
        ) : <p className="note">{linhas.length ? 'Nada neste filtro.' : 'Nada lançado neste mês. Compras entram aqui sozinhas, pela data da compra. Vendas dos pedidos aparecem no Resumo.'}</p>}
      </section>
    } janela={troca.janela} />
  )
}

function Contas({ mes, hoje, doMes, contas, onPagar, onDesfazer, onAdd, onUpdate, onRemove, parcelas, onPagarParcela, contasEmpresa, aReceber }: {
  aReceber: number
  mes: string; hoje: string; doMes: ContaDoMes[]; contas: ContaFixa[]
  parcelas: ParcelaAPagar[]; onPagarParcela: (l: Lancamento[], data: string, contaFinId: string) => Promise<void>; contasEmpresa: Opcao[]
  onPagar: (d: LancamentoDraft) => Promise<void>; onDesfazer: (id: string) => void
  onAdd: (d: ContaFixaDraft) => Promise<void>; onUpdate: (c: ContaFixa) => Promise<void>; onRemove: (id: string) => void
}) {
  const [pagando, setPagando] = useState<ContaDoMes | null>(null)
  const [pagandoParcela, setPagandoParcela] = useState<{ lancs: Lancamento[]; descricao: string; valor: number } | null>(null)
  const fl = useFormLista<FormConta, ContaFixa>({ itens: contas, vazio: () => contaVazia(mes), faltas: (x) => faltasConta(paraConta(x)), prefixo: 'conta',
    paraForm: (x) => ({ nome: x.nome, categoria: x.categoria, valor: centavosTexto(x.valorCents), dia: String(x.dia), ativa: x.ativa, desde: x.desde, diaUtil: x.diaUtil }),
    gravar: (x, id) => (id ? onUpdate({ id, ...paraConta(x) }) : onAdd(paraConta(x))) })
  const { f, setF, c, editando, nota } = fl
  const vence = (x: ContaFixa) => `todo dia ${x.dia}${x.diaUtil ? ' (ou dia útil seguinte)' : ''}`
  const fichaConta = (x: ContaFixa) => (
    <Ficha id={fl.fichaId} titulo={x.nome} sub={`${x.categoria} · desde ${nomeMes(x.desde)}`} selo={x.ativa ? 'Ativa' : 'Parada'}
      resumo={(() => { const m = doMes.find((k) => k.conta.id === x.id); return [
        { rotulo: 'Valor previsto', valor: money(x.valorCents) },
        { rotulo: 'Vence', valor: `dia ${x.dia}`, sub: x.diaUtil ? 'ou no dia útil seguinte' : 'todo mês' },
        { rotulo: `Em ${nomeMes(mes)}`, valor: m ? (m.pago ? money(m.pago.valorCents) : m.atrasada ? 'Atrasada' : 'A pagar') : 'Não vale', sub: m ? (m.pago ? `paga em ${diaBR(m.pago.data)}` : `vence ${diaBR(m.venc)}`) : 'conta parada ou ainda não começou',
          sinal: (m ? (m.pago ? 'bom' : m.atrasada ? 'ruim' : 'atencao') : '') as Sinal },
      ] })()}
      linhas={[]} acoes={<AcoesFicha nome={x.nome} onEditar={() => fl.editar(x)} onExcluir={() => { onRemove(x.id); fl.fechar() }} onNovo={fl.novo} novoLabel="Nova conta fixa" />}>
      <p className="note">Excluir a conta não apaga os pagamentos já lançados. Para parar de pagar, edite e desmarque "Conta ativa".</p>
    </Ficha>
  )
  const situacao = (x: ContaDoMes) => x.pago ? `Paga em ${diaBR(x.pago.data)}` : x.atrasada ? 'Atrasada' : x.venc === hoje ? 'Vence hoje' : 'A pagar'
  const rc = resumoContasMes(doMes, parcelas, mes)
  return (
    <>
      <CartoesResumo itens={[
        { rotulo: 'Falta pagar', valor: money(rc.faltaPagar), sub: rc.contasAbertas ? `${rc.contasAbertas} ${rc.contasAbertas === 1 ? 'conta ou parcela' : 'contas e parcelas'} até ${nomeMes(mes)}` : 'nada em aberto', sinal: rc.faltaPagar ? 'atencao' : 'bom' },
        { rotulo: 'Já pago no mês', valor: money(rc.pago), sub: 'contas fixas pagas' },
        { rotulo: 'Atrasado', valor: money(rc.atrasadoValor), sub: rc.atrasadas ? `${rc.atrasadas} vencida${rc.atrasadas === 1 ? '' : 's'}` : 'nada atrasado', sinal: rc.atrasadas ? 'ruim' : 'bom' },
        { rotulo: 'A receber de pedidos', valor: <a href="#/pedidos">{money(aReceber)}</a>, sub: 'pedidos em aberto', info: 'O que os clientes ainda devem nos pedidos em aberto. Toque para abrir Pedidos.' },
      ]} />
      <section className="card2">
        <h2>Contas de {nomeMes(mes)}</h2>
        {doMes.length ? (
          <Tabela chave={(x) => x.conta.id} linhas={doMes} colunas={[
            { titulo: 'Conta', cel: (x) => x.conta.nome }, { titulo: 'Vence', cel: (x) => diaBR(x.venc) },
            { titulo: 'Valor', cel: (x) => money(x.pago ? x.pago.valorCents : x.conta.valorCents), cls: () => 'num' },
            { titulo: 'Situação', cel: (x) => situacao(x), cls: (x) => (x.atrasada ? 'loss' : undefined) },
          ]} acoes={(x) => x.pago
            ? <Acao icone="desfazer" label={`Desfazer pagamento de ${x.conta.nome}`} onClick={() => onDesfazer(x.pago!.id)} />
            : <Acao icone="dinheiro" label={`Paguei ${x.conta.nome}`} onClick={() => setPagando(x)} />} />
        ) : <p className="note">Nenhuma conta fixa neste mês. Cadastre abaixo energia, internet, DAS e o que se repete todo mês.</p>}
      </section>
      <ParcelasAPagar parcelas={parcelas} hoje={hoje} onPagar={setPagandoParcela} />
      {pagandoParcela && (
        <QuickForm title={`Paguei: ${pagandoParcela.descricao}`} note={`Valor: ${money(pagandoParcela.valor)}. Entra no resultado do mês do pagamento.`}
          fields={[{ key: 'data', label: 'Pago em', kind: 'date', initial: hoje }, ...campoConta(contasEmpresa)]}
          validar={(v) => (/^\d{4}-\d{2}-\d{2}$/.test(v.data ?? '') ? [] : [{ campo: 'data', msg: 'Informe a data do pagamento.' }])}
          onSave={async (v) => onPagarParcela(pagandoParcela.lancs, v.data, v.conta ?? '')} onClose={() => setPagandoParcela(null)} />
      )}
      {pagando && (
        <QuickForm title={`Paguei: ${pagando.conta.nome}`} note="O valor pode mudar todo mês (a luz, por exemplo). Ajuste se precisar."
          fields={[
            { key: 'valor', label: 'Valor pago', unit: 'R$', kind: 'number', initial: pagando.conta.valorCents ? centavosTexto(pagando.conta.valorCents) : '' },
            { key: 'data', label: 'Pago em', kind: 'date', initial: mesDe(hoje) === mes ? hoje : pagando.venc },
            ...campoConta(contasEmpresa),
          ]}
          validar={(v) => faltasLancamento(pagamento(pagando, mes, v)).map((x) => ({ ...x, campo: x.campo === 'valor' ? 'valor' : 'data' }))}
          onSave={async (v) => onPagar(pagamento(pagando, mes, v))} onClose={() => setPagando(null)} />
      )}
      <FormComLista janela={fl.troca.janela} form={fl.aberto ? fichaConta(fl.aberto) : (
      <section className="card2" id={fl.formId} tabIndex={-1}>
        <h2>{editando ? 'Editar conta fixa' : 'Nova conta fixa'}</h2>
        <form onSubmit={(e) => { e.preventDefault(); void fl.salvar() }} noValidate>
          <div className="pair">
            <Fld id={c.id('nome')} missing={c.falta('nome')} label="Nome" info={AJUDA.nomeConta} mode="text" value={f.nome} onChange={(v) => setF({ ...f, nome: v })} placeholder="Ex.: Conta de luz" maxLength={40} />
            <CampoLista tipo="categoriaDespesa" id={c.id('categoria')} missing={c.falta('categoria')} info={AJUDA.categoriaDespesa} value={f.categoria} onChange={(v) => setF({ ...f, categoria: v })} placeholder="Ex.: Energia" />
          </div>
          <div className="pair">
            <Fld id={c.id('valor')} missing={c.falta('valor')} label="Valor previsto" info={AJUDA.valorConta} unit="R$" value={f.valor} onChange={(v) => setF({ ...f, valor: v })} />
            <Fld id={c.id('dia')} missing={c.falta('dia')} label="Vence todo dia" info={AJUDA.diaConta} mode="numeric" value={f.dia} onChange={(v) => setF({ ...f, dia: v.replace(/\D/g, '').slice(0, 2) })} placeholder="Ex.: 10" />
          </div>
          <label className="check"><input type="checkbox" checked={f.diaUtil} onChange={(e) => setF({ ...f, diaUtil: e.target.checked })} /> Se cair em fim de semana ou feriado, vence no próximo dia útil (como o DAS do MEI e a maioria dos boletos)</label>
          {editando && <label className="check"><input type="checkbox" checked={f.ativa} onChange={(e) => setF({ ...f, ativa: e.target.checked })} /> Conta ativa (desmarque para parar de aparecer nos próximos meses)</label>}
          <ListaFaltas faltas={c.mostrar} prefixo="conta" />
          <p className="rowacts">
            <button type="submit" className="primary">{editando ? 'Salvar alterações' : 'Salvar conta'}</button>
            {editando && <button type="button" onClick={fl.cancelar}>Cancelar edição</button>}
          </p>
          <Aviso info={nota} />
        </form>
      </section>
      )} lista={
        <section className="card2">
          <TituloLista titulo="Minhas contas fixas" n={contas.length} />
          {fl.aberto && <Aviso info={nota} />}
          {!contas.length ? <p className="note">Nenhuma conta fixa ainda. Cadastre energia, internet, DAS e o que se repete todo mês.</p> : (
            <ListaLateral ativo={fl.modo.tipo === 'novo' ? null : fl.modo.id} destaque={fl.dest.destaque} onAbrir={fl.abrir} rotulo={(x) => `Abrir conta ${contas.find((k) => k.id === x.id)?.nome}`}
              itens={contas.map((x) => ({ id: x.id, titulo: x.nome, sub: `${x.categoria} · ${vence(x)}`, valor: money(x.valorCents), nota: x.ativa ? undefined : 'parada' }))} />
          )}
        </section>
      } />
    </>
  )
}

const pagamento = (x: ContaDoMes, mes: string, v: Record<string, string>): LancamentoDraft => ({
  tipo: 'despesa', data: v.data, valorCents: paraCentavos(v.valor), categoria: x.conta.categoria, descricao: '', contaId: x.conta.id, referente: mes,
  socioId: '', devolver: false, vence: '', aPagar: false, compraId: '', contaFinId: v.conta ?? '', pagoComId: '',
})
const devolucao = (p: Pendente, v: Record<string, string>): LancamentoDraft => ({
  tipo: 'devolucao', data: v.data, valorCents: paraCentavos(v.valor), categoria: '', descricao: p.lanc.descricao, contaId: '', referente: '',
  socioId: p.lanc.socioId, devolver: false, vence: '', aPagar: false, compraId: '', contaFinId: v.conta ?? '', pagoComId: '',
})

function Socios({ hoje, mes, socios, contasEmpresa, resumo, sobrou, lancs, onDevolver, material, carregando, reserva, onReserva, onAdd, onUpdate, onRemove }: {
  hoje: string; mes: string; socios: Socio[]; contasEmpresa: Opcao[]; resumo: ResumoSocio[]; sobrou: number; lancs: Lancamento[]
  material: ReturnType<typeof materialDoMes>; carregando: boolean; reserva: number; onReserva: (n: number) => void
  onDevolver: (d: LancamentoDraft) => Promise<void>; onAdd: (d: SocioDraft) => Promise<void>; onUpdate: (x: Socio) => Promise<void>; onRemove: (id: string) => void
}) {
  const [devolvendo, setDevolvendo] = useState<Pendente | null>(null)
  const fl = useFormLista<FormSocio, Socio>({ itens: socios, vazio: socioVazio, faltas: (x) => faltasSocio(paraSocio(x)), prefixo: 'socio',
    paraForm: (x) => ({ nome: x.nome, participacao: String(x.participacao), ativo: x.ativo }),
    gravar: (x, id) => (id ? onUpdate({ id, ...paraSocio(x) }) : onAdd(paraSocio(x))) })
  const { f, setF, c, editando, nota } = fl
  const resumoDe = (id: string) => resumo.find((x) => x.socio.id === id)
  const soma = somaParticipacao(socios)
  const pendentes = resumo.flatMap((x) => x.pendentes.map((p) => ({ ...p, nome: x.socio.nome })))
  // Divisão sugerida do mês: o que sobrou, menos o pró-labore já pago no mês, pela participação.
  const proLaboreMes = lancs.filter((l) => l.tipo === 'retirada' && l.categoria === 'Pró-labore' && mesDe(l.data) === mes).reduce((t, l) => t + l.valorCents, 0)
  const gasto = material.filamento + material.insumos
  const d = divisaoDoMes({ sobrou, proLabore: proLaboreMes, material: gasto, reservaPct: reserva })
  const partes = dividir(socios, d.paraDividir)
  const [pct, setPct] = useState(String(reserva))
  useEffect(() => setPct(String(reserva)), [reserva])
  const guardarPct = () => { const n = Number(pct); if (pct.trim() !== '' && reservaValida(n)) { if (n !== reserva) onReserva(n) } else setPct(String(reserva)) }
  const usados = new Set(lancs.map((l) => l.socioId))
  return (
    <>
      <FormComLista janela={fl.troca.janela} form={fl.aberto ? (() => {
        const x = fl.aberto; const r = resumoDe(x.id)
        return (
          <Ficha id={fl.fichaId} titulo={x.ativo ? x.nome : `${x.nome} (saiu)`} linhas={[
            { rotulo: 'Participação', valor: `${x.participacao}%` }, { rotulo: 'Investido', valor: r ? money(r.investido) : '' },
            { rotulo: 'A devolver', valor: r?.aDevolver ? `${money(r.aDevolver)}${r.pendentes[0]?.lanc.vence ? ` até ${diaBR(r.pendentes[0].lanc.vence)}` : ''}` : 'nada' },
            { rotulo: 'Retirou', valor: r ? money(r.proLabore + r.lucro + r.outras) : '' },
          ]} acoes={<AcoesFicha nome={x.nome} onEditar={() => fl.editar(x)} onExcluir={() => { onRemove(x.id); fl.fechar() }} onNovo={fl.novo} novoLabel="Novo sócio" />}>
            <p className="note">Investido: o que o sócio pôs e fica na empresa (ex.: impressoras). A devolver: o que a empresa deve a ele (ex.: compra no cartão dele). Retirou: pró-labore e divisão de lucro.{usados.has(x.id) && ' Se ele saiu da sociedade, edite e desmarque "Sócio ativo": o histórico fica.'}</p>
          </Ficha>
        )
      })() : (
      <section className="card2" id={fl.formId} tabIndex={-1}>
        <h2>{editando ? 'Editar sócio' : 'Novo sócio'}</h2>
        <form onSubmit={(e) => { e.preventDefault(); void fl.salvar() }} noValidate>
          <div className="pair">
            <Fld id={c.id('nome')} missing={c.falta('nome')} label="Nome" info={AJUDA.nomeSocio} mode="text" value={f.nome} onChange={(v) => setF({ ...f, nome: v })} placeholder="Ex.: Jefferson" maxLength={40} />
            <Fld id={c.id('participacao')} missing={c.falta('participacao')} label="Participação" info={AJUDA.participacao} unit="%" mode="numeric" value={f.participacao}
              onChange={(v) => setF({ ...f, participacao: v.replace(/\D/g, '').slice(0, 3) })} placeholder="Ex.: 50" />
          </div>
          {editando && <label className="check"><input type="checkbox" checked={f.ativo} onChange={(e) => setF({ ...f, ativo: e.target.checked })} /> Sócio ativo (desmarque se ele saiu da sociedade; o histórico fica)</label>}
          <ListaFaltas faltas={c.mostrar} prefixo="socio" />
          <p className="rowacts">
            <button type="submit" className="primary">{editando ? 'Salvar alterações' : 'Salvar sócio'}</button>
            {editando && <button type="button" onClick={fl.cancelar}>Cancelar edição</button>}
          </p>
          <Aviso info={nota} />
        </form>
      </section>
      )} lista={
        <section className="card2">
          <TituloLista titulo="Sócios" n={socios.length} />
          {fl.aberto && <Aviso info={nota} />}
          {soma !== 100 && socios.length > 0 && <p className="loss" role="status">A soma das participações está em {soma}%. O certo é 100%: ajuste para a divisão do lucro ficar certa.</p>}
          {socios.length ? (
            <ListaLateral ativo={fl.modo.tipo === 'novo' ? null : fl.modo.id} destaque={fl.dest.destaque} onAbrir={fl.abrir} rotulo={(x) => `Abrir sócio ${socios.find((k) => k.id === x.id)?.nome}`}
              itens={resumo.map((x) => ({ id: x.socio.id, titulo: x.socio.ativo ? x.socio.nome : `${x.socio.nome} (saiu)`, sub: `${x.socio.participacao}% · investiu ${money(x.investido)}`,
                valor: x.aDevolver ? money(x.aDevolver) : undefined, nota: x.aDevolver ? (x.pendentes.some((p) => p.atrasado) ? 'a devolver, atrasado' : 'a devolver') : undefined }))} />
          ) : <p className="note">Tem sócio na empresa? Cadastre cada um, inclusive você, com a parte de cada um. Assim dá para lançar o que cada sócio colocou (dinheiro, material, equipamento), o que a empresa deve devolver e o que cada um retirou.</p>}
        </section>
      } />
      {pendentes.length > 0 && (
        <section className="card2">
          <h2>A devolver aos sócios</h2>
          <Tabela chave={(x) => x.lanc.id} linhas={pendentes} colunas={[
            { titulo: 'Sócio', cel: (x) => x.nome }, { titulo: 'O que foi', cel: (x) => `${x.lanc.descricao || (x.lanc.tipo === 'aporte' ? `Aporte: ${x.lanc.categoria}` : x.lanc.categoria)} (${diaBR(x.lanc.data)})` },
            { titulo: 'Falta', cel: (x) => money(x.saldo), cls: () => 'num' },
            { titulo: 'Devolver até', cel: (x) => (x.lanc.vence ? `${diaBR(x.lanc.vence)}${x.atrasado ? ' (atrasado)' : x.lanc.vence === hoje ? ' (hoje)' : ''}` : 'sem data'), cls: (x) => (x.atrasado ? 'loss' : undefined) },
          ]} acoes={(x) => <Acao icone="dinheiro" label={`Devolvi a ${x.nome}`} onClick={() => setDevolvendo(x)} />} />
          <p className="note">Ao devolver, o valor sai daqui e não conta como despesa de novo: o custo já entrou quando foi gasto.</p>
        </section>
      )}
      {devolvendo && (
        <QuickForm title="Devolvi ao sócio" note="Pode devolver uma parte. O que faltar continua aqui."
          fields={[
            { key: 'valor', label: 'Valor devolvido', unit: 'R$', kind: 'number', initial: centavosTexto(devolvendo.saldo) },
            { key: 'data', label: 'Devolvido em', kind: 'date', initial: hoje },
            ...campoConta(contasEmpresa, 'Saiu da conta'),
          ]}
          validar={(v) => faltasLancamento(devolucao(devolvendo, v)).map((x) => ({ ...x, campo: x.campo === 'valor' ? 'valor' : 'data' }))}
          onSave={async (v) => onDevolver(devolucao(devolvendo, v))} onClose={() => setDevolvendo(null)} />
      )}
      {socios.length > 0 && (
        <section className="card2">
          <h2>Divisão do lucro de {nomeMes(mes)}</h2>
          <dl className="extrato">
            <div><dt>Sobrou no mês</dt><dd>{sinal(sobrou)}</dd></div>
            {proLaboreMes > 0 && <div><dt>Pró-labore já pago</dt><dd>- {money(proLaboreMes)}</dd></div>}
            <div><dt>Repor o material usado{gasto > d.reposicao ? ` (de ${money(gasto)})` : ''}</dt><dd>{d.reposicao ? `- ${money(d.reposicao)}` : money(0)}</dd></div>
            <div><dt>Reserva para reinvestir ({reserva}%)</dt><dd>{d.reserva ? `- ${money(d.reserva)}` : money(0)}</dd></div>
            <div className="total"><dt>Para dividir</dt><dd>{money(d.paraDividir)}</dd></div>
            {partes.map((p) => <div key={p.socio.id}><dt>{p.socio.nome} ({p.socio.participacao}%)</dt><dd>{money(p.valor)}</dd></div>)}
          </dl>
          <p className="note">{carregando ? 'Somando as produções do mês...' : material.producoes
            ? `Material usado em ${material.producoes} ${material.producoes === 1 ? 'produção registrada' : 'produções registradas'}: filamento ${money(material.filamento)}${material.insumos ? ` e insumos ${money(material.insumos)}` : ''}, pelo preço que vocês pagaram.`
            : 'Nenhuma produção registrada neste mês. Registre as produções no Painel para o app saber quanto material repor.'}</p>
          <div className="pair">
            <Fld label="Reserva para reinvestir" info={AJUDA.reserva} unit="%" mode="numeric" value={pct}
              onChange={(v) => setPct(v.replace(/\D/g, '').slice(0, 3))} />
          </div>
          <p className="rowacts"><button type="button" onClick={guardarPct} disabled={pct === String(reserva)}>Usar esta reserva</button></p>
          <p className="note">{partes.length ? 'É uma sugestão. ' : 'Neste mês não sobrou dinheiro para dividir. '}A ordem é: pró-labore, repor o material, reserva para equipamento e manutenção, e só o resto é dividido pela participação. Ao pagar, lance como Retirada, tipo Divisão de lucro. Se a empresa deve devolver algo aos sócios, vale pagar isso antes.</p>
        </section>
      )}
    </>
  )
}
