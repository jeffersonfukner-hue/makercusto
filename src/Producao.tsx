import { useState } from 'react'
import { consumir, desfazer, trocasDePreco, type Registro, type TrocaPreco } from './domain/consumo'
import { useRegistros, type ApiRegistros } from './useRegistros'
import { previaInsumos, withQty, type Supply } from './domain/supply'
import { acharPronto, comQtd, type Pronto, type ProntoDraft } from './domain/prontos'
import { pricePerKg } from './domain/filament'
import { BotaoConfirmar, Modal } from './Janela'
import { dataHoraBR } from './format'
import type { Filament } from './domain/filament'
import { Fld } from './Campos'
import { Aviso } from './Aviso'
import { Resposta } from './Resposta'
import { Tabela } from './Tabela'
import type { Linha } from './domain/trabalhos'
import { energiaKwh, filamentoParaProduzir, pontoEquilibrio, horasPorPeca, diasAte, dataEmDias, impressorasNecessarias, pecasNoPrazo, planoProducao, validarPlano, validarPrazo } from './domain/producao'
import { dataBR, diasBR, money, numero, pct, reais } from './format'

const num = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')))
const CENARIOS = [20, 30, 40, 100, 1000]
const plural = (n: number, um: string, varios: string) => `${numero(n, 0)} ${n === 1 ? um : varios}`

/** Respostas de produção: perguntas que o maker costuma fazer, com a resposta grande e os detalhes sob demanda. */
export interface EstoquesProducao {
  insumos: Supply[]; onInsumos: (alterados: Supply[]) => Promise<void>
  prontos: Pronto[]; onProntos: (alterados: Pronto[]) => Promise<void>; onAddPronto: (d: ProntoDraft) => Promise<void>
}
export function Producao({ jobs, rolos = [], onProduzir, historico = null, estoques }: { jobs: Linha[]; rolos?: Filament[]; onProduzir?: (alterados: Filament[]) => Promise<void>; historico?: ApiRegistros; estoques?: EstoquesProducao }) {
  const [usarInsumos, setUsarInsumos] = useState(true)
  const [paraProntos, setParaProntos] = useState(true)
  const [reg, setReg] = useState(false)
  const [msgReg, setMsgReg] = useState('')
  const { regs, erro: erroHist, adicionar, remover, naNuvem } = useRegistros(historico)
  // Desfazer: insumos voltam ao estoque e as peças saem de Produtos prontos (pelo nome, que vale no aparelho e na nuvem).
  const desfazerEstoques = async (r: Registro) => {
    if (!estoques) return
    const igual = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
    if (r.insumos?.length) await estoques.onInsumos(r.insumos.flatMap((i) => { const y = estoques.insumos.find((z) => igual(z.name, i.nome)); return y ? [withQty(y, y.qty + i.qtd)] : [] }))
    if (r.pronto) { const p = acharPronto(estoques.prontos, r.pronto.nome); if (p) await estoques.onProntos([comQtd(p, p.qtd - r.pronto.qtd)]) }
  }
  const [id, setId] = useState(jobs[0]?.id ?? '')
  const [qty, setQty] = useState('1000')
  const [prazo, setPrazo] = useState('30')
  const [horas, setHoras] = useState('20')
  const [imp, setImp] = useState('1')
  const job = jobs.find((j) => j.id === id) ?? jobs[0]
  if (!job) return null
  const q = num(qty), d = num(prazo), h = num(horas), n = num(imp)
  const erros = [...validarPlano(q, h, n), ...validarPrazo(d)]
  const ok = erros.length === 0
  const hp = horasPorPeca(job)
  const loss = (v: number) => (v < 0 ? 'loss' : undefined)
  // Custos de uma peça, para escalar pela quantidade. Lote da Calculadora guarda a composição do lote inteiro.
  const porPeca = (v: number) => v / Math.max(1, job.pieces)

  const nPrazo = ok ? pecasNoPrazo(job, d, h, n) : 0
  const plano = ok ? planoProducao(job, q, h, n) : null
  const precisa = ok ? impressorasNecessarias(job, q, d, h) : 0
  const filamento = ok ? filamentoParaProduzir(job, q) : null
  const kwh = ok ? energiaKwh(job, q) : 0
  const equilibrio = ok ? pontoEquilibrio(job, n, h) : null
  const termina = plano ? dataBR(new Date(Date.now() + plano.dias * 86_400_000).toISOString()) : ''
  const noPrazo = ok ? planoProducao(job, Math.max(1, nPrazo), h, n) : null
  const cenarios = [...new Set([...CENARIOS, ...(ok ? [q] : [])])].sort((a, b) => a - b)
  const pl = (c: number) => planoProducao(job, c, ok ? h : 20, ok && Number.isInteger(n) ? n : 1)

  return (
    <section className="card wide" data-tab="producao">
      <h2>Respostas de produção</h2>
      <p className="note">Escolha um trabalho e diga o que quer produzir. As respostas se atualizam sozinhas; abra "Ver detalhes" para ver a conta.</p>
      <div className="trio4 seis">
        <Fld label="Trabalho">
          <select value={job.id} onChange={(e) => setId(e.target.value)}>
            {jobs.map((j) => <option key={j.id} value={j.id}>{j.name} ({money(j.unit)})</option>)}
          </select>
        </Fld>
        <Fld label="Quero produzir" unit="peças" mode="numeric" value={qty} onChange={setQty} />
        <Fld label="Prazo" unit="dias" mode="numeric" value={prazo} onChange={setPrazo} />
        <Fld label="Entrega até">
          <input type="date" min={dataEmDias(1, new Date())} value={Number.isInteger(d) && d >= 1 ? dataEmDias(d, new Date()) : ''}
            onChange={(e) => { const n = diasAte(e.target.value, new Date()); if (n) setPrazo(String(n)) }} />
        </Fld>
        <Fld label="Horas de impressão por dia" unit="h" value={horas} onChange={setHoras} />
        <Fld label="Impressoras que tenho" unit="un" mode="numeric" value={imp} onChange={setImp} />
      </div>
      {!ok && <Aviso erro={erros[0]} />}
      {ok && onProduzir && <p><button type="button" onClick={() => { setMsgReg(''); setUsarInsumos(true); setParaProntos(job.kind === 'produto'); setReg(true) }}>Registrei esta produção</button> <small>Desconta o filamento dos rolos{estoques ? ' e os insumos, e coloca as peças em Produtos prontos' : ''}.</small></p>}
      <Aviso info={msgReg} />
      {onProduzir && <Aviso erro={erroHist} />}
      {onProduzir && regs.length > 0 && (
        <details className="adj">
          <summary>Produções registradas ({regs.length})</summary>
          <ul className="sum">
            {regs.map((r) => (
              <li key={r.id}><span>{dataHoraBR(r.quando)} · {plural(r.qtd, 'peça', 'peças')} de {r.nome} · {numero(r.descontos.reduce((t, d) => t + d.g, 0), 0)} g</span>
                <BotaoConfirmar label={`Desfazer a produção de ${r.nome}`} icone="desfazer" titulo="Desfazer esta produção?" texto="Os gramas voltam para os rolos (com o status de antes), os insumos voltam ao estoque e as peças saem de Produtos prontos." acao="Desfazer" perigoso={false}
                  onConfirm={async () => { await onProduzir(desfazer(rolos, r).filter((f, i) => f !== rolos[i])); await desfazerEstoques(r); try { await remover(r.id); setMsgReg('Produção desfeita.') } catch (e) { setMsgReg(`Gramas devolvidos, mas o registro não saiu do histórico: ${(e as Error).message}`) } }} />
              </li>
            ))}
          </ul>
          <p className="note">{naNuvem ? 'O histórico fica na sua conta: dá para desfazer de qualquer aparelho.' : 'O histórico fica só neste aparelho. Os gramas dos rolos ficam na sua conta.'}</p>
        </details>
      )}
      {reg && ok && onProduzir && (() => {
        const x = consumir(rolos, job.cores.map((c) => ({ cor: c.cor, g: c.g * q })))
        const alterados = x.rolos.filter((f, i) => f !== rolos[i])
        const trocas = trocasDePreco(x, pricePerKg)
        const ins = estoques ? previaInsumos(estoques.insumos, job.itens, q) : { sai: [], falta: [] }
        const pronto = estoques ? acharPronto(estoques.prontos, job.name) : undefined
        const vaiInsumos = usarInsumos && ins.sai.length > 0
        const vaiProntos = !!estoques && paraProntos
        const algo = alterados.length > 0 || vaiInsumos || vaiProntos
        return (
          <Modal titulo={`Registrar ${plural(q, 'peça', 'peças')} de ${job.name}`} onClose={() => setReg(false)}>
            {x.descontos.length ? (
              <ul className="sum">{x.descontos.map((d) => <li key={d.id}><span>{d.nome}</span><strong>-{numero(d.g, 0)} g · {d.acabou ? 'acaba' : `sobram ${numero(d.restante, 0)} g`}</strong></li>)}</ul>
            ) : <p>Nenhum rolo para descontar.</p>}
            {x.faltou.length > 0 && <Aviso erro={`Sem rolo disponível para: ${x.faltou.map((f) => `${f.cor || 'cor não informada'} (${numero(f.g, 0)} g)`).join(', ')}. Esses gramas não foram descontados.`} />}
            {trocas.length > 0 && <Aviso info={trocas.map(textoTroca).join(' ')} />}
            <p className="note">O gasto sai do rolo em uso da cor; quando zera, ele vira "acabou" e o próximo da mesma cor assume. O gasto inclui purga e torre.</p>
            {estoques && (ins.sai.length > 0 || ins.falta.length > 0) && (
              <fieldset className="regextra"><legend>Insumos (itens comprados)</legend>
                {ins.sai.length > 0 && <label><input type="checkbox" checked={usarInsumos} onChange={(e) => setUsarInsumos(e.target.checked)} /> Tirar do estoque de insumos</label>}
                {ins.sai.length > 0 && <ul className="sum">{ins.sai.map((s) => <li key={s.id}><span>{s.nome}</span><strong>-{s.qtd} · sobram {s.sobra}</strong></li>)}</ul>}
                {ins.falta.length > 0 && <Aviso info={`Sem estoque para: ${ins.falta.map((f) => `${f.qtd} ${f.nome}`).join(', ')}. Cadastre em Estoque de insumos com o mesmo nome do item.`} />}
              </fieldset>
            )}
            {estoques && (
              <fieldset className="regextra"><legend>Produtos prontos</legend>
                <label><input type="checkbox" checked={paraProntos} onChange={(e) => setParaProntos(e.target.checked)} /> Colocar {plural(q, 'peça', 'peças')} de {job.name} em Produtos prontos{pronto ? ` (fica com ${pronto.qtd + q})` : ''}</label>
                {job.kind === 'parte' && <small>É uma parte: só faz sentido no estoque se você vende ela sozinha.</small>}
              </fieldset>
            )}
            <p>
              <button type="button" className="primary" disabled={!algo} onClick={async () => {
                if (alterados.length) await onProduzir(alterados)
                try {
                  if (estoques && vaiInsumos) await estoques.onInsumos(ins.sai.flatMap((s) => { const y = estoques.insumos.find((z) => z.id === s.id); return y ? [withQty(y, y.qty - s.qtd)] : [] }))
                  if (estoques && vaiProntos) {
                    if (pronto) await estoques.onProntos([comQtd(pronto, pronto.qtd + q)])
                    else await estoques.onAddPronto({ nome: job.name, qtd: q, minimo: 0, custoCents: job.unit, precoCents: job.priceIsSuggested ? job.suggested : job.price })
                  }
                } catch (e) { setMsgReg(`Filamento descontado, mas os estoques não mudaram: ${(e as Error).message}`); setReg(false); return }
                try { await adicionar({ quando: new Date().toISOString(), nome: job.name, qtd: q, descontos: x.descontos, ...(vaiInsumos ? { insumos: ins.sai.map((s) => ({ nome: s.nome, qtd: s.qtd })) } : {}), ...(vaiProntos ? { pronto: { nome: job.name, qtd: q } } : {}) }) } catch (e) { setMsgReg(`Filamento descontado, mas o registro não entrou no histórico: ${(e as Error).message}`); setReg(false); return }
                setReg(false); setMsgReg(`Produção registrada: ${numero(x.descontos.reduce((t, d) => t + d.g, 0), 0)} g descontados${vaiInsumos ? ', insumos baixados' : ''}${vaiProntos ? `, ${plural(q, 'peça', 'peças')} em Produtos prontos` : ''}.${trocas.length ? ` ${trocas.map(textoTroca).join(' ')}` : ''}`)
              }}>Confirmar</button>{' '}
              <button type="button" onClick={() => setReg(false)}>Cancelar</button>
            </p>
          </Modal>
        )
      })()}
      {ok && plano && filamento && noPrazo && (
        <div className="respostas">
          <Resposta pergunta={`Quanto eu produzo em ${plural(d, 'dia', 'dias')}?`} resposta={plural(nPrazo, 'peça', 'peças')}
            sub={`com ${plural(n, 'impressora', 'impressoras')}, ${numero(h, 1)} h por dia`}>
            <ul className="sum">
              <li><span>Tempo de uma peça</span><strong>{numero(hp, 2)} h</strong></li>
              <li><span>Peças por dia</span><strong>{numero(plano.pecasPorDia, 0)}</strong></li>
              <li><span>Receita nesse período</span><strong>{money(noPrazo.receita)}</strong></li>
              <li><span>Lucro nesse período</span><strong className={loss(noPrazo.lucro)}>{money(noPrazo.lucro)}</strong></li>
            </ul>
          </Resposta>
          <Resposta pergunta={`Quanto tempo leva para fazer ${numero(q, 0)} peças?`} resposta={diasBR(plano.dias)}
            sub={`${numero(plano.horasMaquina, 1)} h de máquina · pronto por volta de ${termina}`}>
            <p className="note">Comparando quantidades, com {plural(n, 'impressora', 'impressoras')} e {numero(h, 1)} h por dia:</p>
            <Tabela chave={(c) => String(c)} linhas={cenarios} colunas={[
              { titulo: 'Peças', cel: (c) => numero(c, 0) }, { titulo: 'Tempo', cel: (c) => diasBR(pl(c).dias) },
              { titulo: 'Custo', cel: (c) => money(pl(c).custo) }, { titulo: 'Lucro', cel: (c) => money(pl(c).lucro), cls: (c) => loss(pl(c).lucro) }]} />
          </Resposta>
          <Resposta pergunta={`Quantas impressoras para ${numero(q, 0)} peças em ${plural(d, 'dia', 'dias')}?`} resposta={plural(precisa, 'impressora', 'impressoras')}
            sub={precisa <= n ? 'Você já dá conta com as que tem.' : `Você tem ${numero(n, 0)}: faltam ${numero(precisa - n, 0)}.`} alerta={precisa > n}>
            <ul className="sum">
              <li><span>Horas de máquina no total</span><strong>{numero(plano.horasMaquina, 1)} h</strong></li>
              <li><span>Horas por impressora por dia</span><strong>{numero(h, 1)} h</strong></li>
              <li><span>Horas de uma impressora no prazo</span><strong>{numero(h * d, 1)} h</strong></li>
              <li><span>Horas totais ÷ horas de uma impressora</span><strong>{numero(plano.horasMaquina / (h * d), 2)}</strong></li>
            </ul>
            <p className="note">O resultado arredonda para cima. Não conta paradas para troca de filamento, manutenção ou falhas além da taxa já no custo.</p>
          </Resposta>
          <Resposta pergunta={`Quanto eu lucro com ${numero(q, 0)} peças?`} resposta={money(plano.lucro)} alerta={plano.lucro < 0}
            sub={`${money(plano.lucroPorDia)} por dia · margem ${pct(plano.margem)}`}>
            <ul className="sum">
              <li><span>Receita</span><strong>{money(plano.receita)}</strong></li>
              <li><span>Custo</span><strong>{money(plano.custo)}</strong></li>
              <li><span>Lucro por peça</span><strong className={loss(job.profitPerUnit)}>{money(job.profitPerUnit)}</strong></li>
              <li><span>Lucro por hora de máquina</span><strong className={loss(job.profitPerHour)}>{money(job.profitPerHour)}</strong></li>
            </ul>
            <p className="note">{job.priceIsSuggested ? 'Conta com o preço sugerido, porque o trabalho não tem preço praticado.' : 'Conta com o preço praticado.'}</p>
          </Resposta>
          <Resposta pergunta={`Quanto filamento vou gastar com ${numero(q, 0)} peças?`} resposta={`${numero(filamento.kg, 1)} kg`}
            sub={`cerca de ${plural(filamento.rolos, 'rolo', 'rolos')} de 1 kg`}>
            <ul className="sum">
              <li><span>Por peça (com purga e torre)</span><strong>{numero(job.grams, 1)} g</strong></li>
              <li><span>Custo de filamento</span><strong>{money(porPeca(job.comp.material + (job.comp.waste ?? 0)) * q)}</strong></li>
            </ul>
          </Resposta>
          <Resposta pergunta={`Quanta energia vou gastar com ${numero(q, 0)} peças?`} resposta={`${numero(kwh, 0)} kWh`}
            sub={`custo de ${money(porPeca(job.comp.energy) * q)}`}>
            <ul className="sum">
              <li><span>Consumo médio da impressora</span><strong>{numero(job.watts, 0)} W</strong></li>
              <li><span>Horas de máquina</span><strong>{numero(plano.horasMaquina, 1)} h</strong></li>
              <li><span>kWh = W ÷ 1000 × horas</span><strong>{numero(kwh, 1)}</strong></li>
            </ul>
          </Resposta>
          <Resposta pergunta={`Em quanto tempo ${n === 1 ? 'a impressora se paga' : 'as impressoras se pagam'}?`}
            resposta={equilibrio ? diasBR(equilibrio.dias) : 'Sem retorno'}
            sub={equilibrio ? `depois de ${numero(equilibrio.pecas, 0)} peças vendidas` : 'Com esse preço a peça não dá lucro.'} alerta={!equilibrio}>
            {equilibrio ? (
              <>
                <ul className="sum">
                  <li><span>Investimento ({plural(n, 'impressora', 'impressoras')})</span><strong>{money(equilibrio.investimento)}</strong></li>
                  <li><span>Retorno de cada peça vendida</span><strong>{money(equilibrio.porPeca)}</strong></li>
                  <li><span>Peças para pagar</span><strong>{numero(equilibrio.pecas, 0)}</strong></li>
                </ul>
                <p className="note">Retorno por peça = lucro + o desgaste da máquina que já está no custo. Supõe que você vende tudo que produz e que as {numero(n, 0)} impressoras custam o mesmo.</p>
              </>
            ) : <p className="note">Aumente o preço praticado ou reduza o custo para ver quando a impressora se paga.</p>}
          </Resposta>
          <Resposta pergunta={`Quanto eu preciso investir para ${numero(q, 0)} peças?`} resposta={money(plano.custo)}
            sub={`para vender ${money(plano.receita)}`}>
            <ul className="sum">
              <li><span>Filamento</span><strong>{money(porPeca(job.comp.material + (job.comp.waste ?? 0)) * q)}</strong></li>
              <li><span>Energia</span><strong>{money(porPeca(job.comp.energy) * q)}</strong></li>
              <li><span>Desgaste da máquina</span><strong>{money(porPeca(job.comp.machine) * q)}</strong></li>
              <li><span>Seu tempo</span><strong>{money(porPeca(job.comp.labor) * q)}</strong></li>
              <li><span>Falhas</span><strong>{money(porPeca(job.comp.failure) * q)}</strong></li>
              {!!job.comp.bought && <li><span>Itens comprados</span><strong>{money(porPeca(job.comp.bought) * q)}</strong></li>}
            </ul>
            <p className="note">Valores por peça multiplicados pela quantidade. Pode diferir centavos do custo total por arredondamento.</p>
          </Resposta>
        </div>
      )}
    </section>
  )
}

// Aviso de troca de preço quando um rolo acaba: o preço do próximo rolo da mesma cor passa a valer.
function textoTroca(t: TrocaPreco): string {
  if (!t.proximo) return `${t.acabou} acaba e não há outro rolo ${t.cor ? `da cor ${t.cor}` : 'dessa cor'}: cadastre a próxima compra.`
  const muda = t.proximo.precoKg !== t.antes
  return `${t.acabou} acaba. A partir daí vale ${t.proximo.nome}: ${reais(t.proximo.precoKg)}/kg${muda ? ` (antes ${reais(t.antes)}/kg)` : ', mesmo preço'}.`
}
