// Financeiro > Relatórios (13/12/2026, pedido do dono): DRE gerencial (competência ou caixa, com um toque), plano de contas
// sugerido e ajustável, e os relatórios por quem pagou ou recebeu, por forma e por categoria. Exporta tudo numa planilha.
// As contas ficam em domain/dre.ts (com testes); aqui só a tela.
import { useMemo, useState } from 'react'
import { Aviso } from './Aviso'
import { Info } from './Campos'
import { CartoesResumo, PainelEspiar, type Sinal } from './FichaBase'
import { ICONES } from './Icones'
import { baixarArquivo } from './baixarArquivo'
import { GRUPOS, ajustarGrupo, categoriasDoPlano, grupoDe, montarDre, planilhaRelatorios, porCategoria, porContraparte, porForma,
  type Dre, type Grupo, type Item, type LinhaRel, type PlanoContas, type Regime } from './domain/dre'
import { nomeMes, somarMes, type Lancamento } from './domain/financeiro'
import type { Filament } from './domain/filament'
import type { Pedido } from './domain/pedidos'
import { money, pct } from './format'
import { completarPeloBanco } from './domain/conciliacao/classificar'
import { rotuloForma } from './domain/conciliacao/lerDescricao'
import { formatarDocumento } from './domain/documento'
import type { Cliente } from './domain/clientes'
import type { Supplier } from './domain/supplier'

type Periodo = 'mes' | 'trimestre' | 'ano' | '12meses'
const PERIODOS: { value: Periodo; label: string }[] = [
  { value: 'mes', label: 'Mês' }, { value: 'trimestre', label: 'Trimestre' }, { value: 'ano', label: 'Ano' }, { value: '12meses', label: 'Últimos 12 meses' },
]
function intervalo(p: Periodo, mes: string): { de: string; ate: string; rotulo: string } {
  const ano = mes.slice(0, 4); const m = Number(mes.slice(5, 7))
  if (p === 'trimestre') { const t = Math.floor((m - 1) / 3); const de = `${ano}-${String(t * 3 + 1).padStart(2, '0')}`; return { de, ate: somarMes(de, 2), rotulo: `${t + 1}º trimestre de ${ano}` } }
  if (p === 'ano') return { de: `${ano}-01`, ate: `${ano}-12`, rotulo: ano }
  if (p === '12meses') return { de: somarMes(mes, -11), ate: mes, rotulo: `${nomeMes(somarMes(mes, -11))} a ${nomeMes(mes)}` }
  return { de: mes, ate: mes, rotulo: nomeMes(mes) }
}
const sinal = (v: number) => (v < 0 ? `− ${money(-v)}` : money(v))

export function Relatorios({ mes, pedidos, filamentos, lancs, plano, onPlano, clientes = [], fornecedores = [], onUpdateLanc }: {
  mes: string; pedidos: Pedido[]; filamentos: Filament[]; lancs: Lancamento[]; plano: PlanoContas; onPlano: (p: PlanoContas) => void
  clientes?: Cliente[]; fornecedores?: Supplier[]; onUpdateLanc?: (l: Lancamento) => Promise<void>
}) {
  const completar = useMemo(() => completarPeloBanco(lancs, clientes, fornecedores), [lancs, clientes, fornecedores])
  const [confirmar, setConfirmar] = useState(false)
  const [fazendo, setFazendo] = useState('')
  const completarTudo = async () => {
    if (!onUpdateLanc) return
    setConfirmar(false); let ok = 0
    for (const x of completar) {
      setFazendo(`Completando ${ok + 1} de ${completar.length}…`)
      try { await onUpdateLanc(x.depois); ok++ } catch { /* segue com os outros; o que falhar continua na lista */ }
    }
    setFazendo(''); setMsg(ok === completar.length ? `${ok} movimentos completados com forma e quem pagou ou recebeu.` : `${ok} de ${completar.length} completados. Os outros continuam na lista para tentar de novo.`)
  }
  const [periodo, setPeriodo] = useState<Periodo>('mes')
  const [regime, setRegime] = useState<Regime>('competencia')
  const [ajustar, setAjustar] = useState(false)
  const [msg, setMsg] = useState('')
  const iv = intervalo(periodo, mes)
  const d = useMemo(() => montarDre({ pedidos, filamentos, lancs, plano, de: iv.de, ate: iv.ate, regime }), [pedidos, filamentos, lancs, plano, iv.de, iv.ate, regime])
  const quem = useMemo(() => porContraparte(lancs, pedidos, iv.de, iv.ate), [lancs, pedidos, iv.de, iv.ate])
  const formas = useMemo(() => porForma(lancs, iv.de, iv.ate), [lancs, iv.de, iv.ate])
  const cats = useMemo(() => porCategoria(lancs, iv.de, iv.ate), [lancs, iv.de, iv.ate])
  const exportar = async () => {
    const r = await baixarArquivo(planilhaRelatorios(d, iv.rotulo, quem, formas, cats), `makercusto-dre-${iv.de}${iv.ate !== iv.de ? `-a-${iv.ate}` : ''}.csv`, 'text/csv;charset=utf-8')
    setMsg(r === 'cancelado' ? '' : 'Planilha pronta: abre no Excel, Numbers ou Google Planilhas.')
  }
  return (
    <div className="relatorios">
      <div className="rel-barra">
        <label className="rel-campo"><span>Período</span>
          <select value={periodo} onChange={(e) => setPeriodo(e.target.value as Periodo)}>{PERIODOS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}</select>
        </label>
        <div className="rel-regime" role="group" aria-label="Regime">
          {(['competencia', 'caixa'] as const).map((r) => (
            <button key={r} type="button" aria-pressed={regime === r} className={regime === r ? 'on' : undefined} onClick={() => setRegime(r)}>{r === 'competencia' ? 'Competência' : 'Caixa'}</button>
          ))}
          <Info label="Competência ou caixa" text="Competência: a venda conta no mês em que o pedido foi entregue, com o custo das peças vendidas (material, energia, máquina, seu tempo e falhas); compras de material vão para o estoque e a conta de luz aparece embaixo, sem contar duas vezes. Caixa: conta quando o dinheiro entrou ou saiu, e o material comprado é custo no mês em que foi pago." />
        </div>
        <button type="button" onClick={() => setAjustar(true)}>{ICONES.cadastros}<span>Ajustar grupos</span></button>
        <button type="button" className="primary" onClick={() => void exportar()}>{ICONES.baixar}<span>Exportar planilha</span></button>
      </div>
      <p className="note rel-periodo">{iv.rotulo} · regime de {regime === 'competencia' ? 'competência' : 'caixa'}. O mês de referência é o da barra lá em cima.</p>
      <Aviso info={msg} />
      {onUpdateLanc && completar.length > 0 && !fazendo && (
        <div className="rel-completar">
          <p><strong>{completar.length} {completar.length === 1 ? 'movimento antigo está' : 'movimentos antigos estão'} sem forma ou sem quem pagou.</strong> Dá para completar lendo o texto do banco guardado na descrição. A categoria e o valor não mudam.</p>
          {!confirmar ? <button type="button" onClick={() => setConfirmar(true)}>Ver e completar</button> : <>
            <ul className="espiar-lista">{completar.slice(0, 5).map((x) => (
              <li key={x.antes.id}><span>{x.antes.descricao}<small>{[rotuloForma(x.depois.forma ?? ''), x.depois.contraparte, x.depois.documento ? formatarDocumento(x.depois.documento) : ''].filter(Boolean).join(' · ')}</small></span></li>
            ))}</ul>
            {completar.length > 5 && <p className="note">e mais {completar.length - 5}.</p>}
            <p className="rowacts"><button type="button" className="primary" onClick={() => void completarTudo()}>Completar {completar.length}</button><button type="button" onClick={() => setConfirmar(false)}>Cancelar</button></p>
          </>}
        </div>
      )}
      {fazendo && <p className="note" role="status">{fazendo}</p>}
      <CartoesResumo itens={[
        { rotulo: 'Receita bruta', valor: money(d.receitaBruta) },
        { rotulo: 'Lucro bruto', valor: sinal(d.lucroBruto), sub: d.receitaLiquida > 0 ? `${pct(d.lucroBruto / d.receitaLiquida)} da receita líquida` : undefined, sinal: (d.lucroBruto < 0 ? 'ruim' : '') as Sinal },
        { rotulo: 'Resultado do período', valor: sinal(d.resultado), sub: d.receitaBruta > 0 ? `margem de ${pct(d.margem)}` : 'sem vendas no período', sinal: (d.resultado < 0 ? 'ruim' : d.resultado > 0 ? 'bom' : '') as Sinal },
      ]} />
      <TabelaDre d={d} />
      <div className="rel-colunas">
        <Ranking titulo="Por quem pagou ou recebeu" info="Pedidos entram pelo cliente (o que já foi recebido). Movimentos entram pelo nome lido do extrato ou digitado." linhas={quem} />
        <Ranking titulo="Por forma" linhas={formas} />
        <Ranking titulo="Por categoria" linhas={cats} />
      </div>
      <p className="note">Por quem, por forma e por categoria contam o dinheiro que já passou (movimentos pagos e recebidos), nos dois regimes.</p>
      {ajustar && (
        <PainelEspiar titulo="Grupos da DRE" sub="O app sugere o grupo de cada categoria. Mude o que não fizer sentido para a sua oficina: vale para todos os períodos." onFechar={() => setAjustar(false)} fechar="Fechar">
          <ul className="espiar-lista plano">
            {categoriasDoPlano(lancs).map(({ categoria, entrada }) => (
              <li key={`${entrada}-${categoria}`}><span>{categoria}<small>{entrada ? 'entrada' : 'saída'}</small></span>
                <select aria-label={`Grupo de ${categoria}`} value={grupoDe(categoria, entrada, plano)} onChange={(e) => { onPlano(ajustarGrupo(plano, categoria, e.target.value as Grupo)); setMsg('Grupo ajustado.') }}>
                  {GRUPOS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
                </select></li>
            ))}
          </ul>
          <dl className="ficha-dados">{GRUPOS.map((g) => <div key={g.value}><dt>{g.label}</dt><dd>{g.dica}</dd></div>)}</dl>
        </PainelEspiar>
      )}
    </div>
  )
}

function TabelaDre({ d }: { d: Dre }) {
  const bloco = (titulo: string, itens: Item[], menos: boolean) => (
    <>
      <tr className="dre-grupo"><th scope="row" colSpan={2}>{titulo}</th></tr>
      {itens.length ? itens.map((x) => <tr key={titulo + x.nome}><td className="dre-item">{x.nome}</td><td className="num">{sinal(menos ? -x.valor : x.valor)}</td></tr>)
        : <tr><td className="dre-item note">nada no período</td><td /></tr>}
    </>
  )
  const total = (titulo: string, v: number, forte = false) => <tr className={`dre-total${forte ? ' forte' : ''}${v < 0 ? ' loss' : ''}`}><th scope="row">{titulo}</th><td className="num">{sinal(v)}</td></tr>
  return (
    <section className="card2 dre" aria-labelledby="dre-tit">
      <h2 id="dre-tit">DRE gerencial</h2>
      <div className="scroll"><table>
        <tbody>
          {bloco('Receita de vendas', d.receita, false)}{total('= Receita bruta', d.receitaBruta)}
          {bloco('(−) Impostos e taxas sobre vendas', d.deducoes, true)}{total('= Receita líquida', d.receitaLiquida)}
          {bloco('(−) Custo das peças', d.custos, true)}{total('= Lucro bruto', d.lucroBruto)}
          {bloco('(−) Despesas do dia a dia', d.despesas, true)}{total('= Resultado operacional', d.resultadoOperacional)}
          {bloco('(+/−) Financeiro', d.financeiro, false)}{total('= Resultado do período', d.resultado, true)}
        </tbody>
      </table></div>
      {d.fora.length > 0 && <>
        <h3>Fora da DRE</h3>
        <p className="note">Não é receita nem despesa: dinheiro dos sócios, equipamentos e, na competência, o material comprado para o estoque.</p>
        <ul className="espiar-lista">{d.fora.map((x) => <li key={x.nome}><span>{x.nome}</span><strong>{sinal(x.valor)}</strong></li>)}</ul>
      </>}
    </section>
  )
}

function Ranking({ titulo, linhas, info }: { titulo: string; linhas: LinhaRel[]; info?: string }) {
  const [todos, setTodos] = useState(false)
  const vis = todos ? linhas : linhas.slice(0, 8)
  return (
    <section className="fp-bloco rel-ranking" aria-label={titulo}>
      <h3>{titulo}{info && <Info label={titulo} text={info} />}</h3>
      {linhas.length ? (
        <ul className="espiar-lista">{vis.map((x) => (
          <li key={x.nome}><span>{x.nome}<small>{x.vezes} {x.vezes === 1 ? 'movimento' : 'movimentos'}</small></span>
            <strong className="rel-valores">{x.entrou > 0 && <span className="gain">+ {money(x.entrou)}</span>}{x.saiu > 0 && <span className="loss">− {money(x.saiu)}</span>}</strong></li>
        ))}</ul>
      ) : <p className="note">Nada no período.</p>}
      {linhas.length > 8 && <button type="button" className="fp-espiar" onClick={() => setTodos(!todos)}>{todos ? 'Mostrar menos' : `Ver todos (${linhas.length})`}</button>}
    </section>
  )
}
