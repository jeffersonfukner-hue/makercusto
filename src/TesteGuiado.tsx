import { useEffect, useMemo, useState } from 'react'
import qaMd from '../docs/QA.md?raw'
import tarefasMd from '../docs/TAREFAS.md?raw'
export { tarefasMd }
import { Abas } from './Abas'
import { Aviso } from './Aviso'
import { Numeros } from './Numeros'
import { dataHoraBR } from './format'
import { ID_GERAL, MAX_NOTA, gravar, parseQA, resumoQA, type RespostaQA, type StatusQA } from './domain/qa'
import { readQA, writeQA } from './storage'

export type Api = { list: () => Promise<RespostaQA[]>; save: (r: RespostaQA) => Promise<void> } | null
type Filtro = 'todas' | 'pendentes' | 'problemas'

/** Textos da tela. O mesmo componente serve o teste guiado e a lista de tarefas do dono (mesma tabela, ids diferentes por seção). */
export type Textos = {
  ok: string; falhou: string; respondidas: string; okNum: string; falhouNum: string; pendentes: string; problemas: string
  escrever: string; salvar: string; salva: string; dicaNota: string; dicaFalhou: string; tudo: string; geral?: string
}
const TEXTOS_QA: Textos = {
  ok: 'Funcionou', falhou: 'Com problema', respondidas: 'respondidas', okNum: 'funcionaram', falhouNum: 'com problema',
  pendentes: 'Faltam responder', problemas: 'Com problema ou observação', escrever: 'Escrever observação', salvar: 'Salvar observação', salva: 'Observação salva.',
  dicaNota: 'O que você quer mudar ou observou?', dicaFalhou: 'O que aconteceu e o que você esperava?', tudo: 'Tudo respondido.',
  geral: 'Observações gerais, ideias e alterações que você quer',
}
export const TEXTOS_TAREFAS: Textos = {
  ok: 'Feito', falhou: 'Travei', respondidas: 'marcadas', okNum: 'feitas', falhouNum: 'travadas',
  pendentes: 'Falta fazer', problemas: 'Travadas ou com anotação', escrever: 'Colar link ou anotar', salvar: 'Salvar', salva: 'Salvo. O Claude lê daqui.',
  dicaNota: 'Cole aqui o link, o código ou o que o Claude precisa', dicaFalhou: 'Onde travou?', tudo: 'Tudo feito.',
}

/** Área do dono: tarefas que só ele pode fazer (a de ganhar dinheiro no topo) e o teste guiado. */
export function AreaDono({ api }: { api: Api }) {
  const [aba, setAba] = useState<'tarefas' | 'qa'>('tarefas')
  return (
    <>
      <Abas rotulo="Área do dono" ativa={aba} onChange={setAba} abas={[{ chave: 'tarefas', titulo: 'Tarefas' }, { chave: 'qa', titulo: 'Teste guiado' }]} />
      <div role="tabpanel" id={`painel-${aba}`} aria-labelledby={`tab-${aba}`}>
        {aba === 'tarefas'
          ? <TesteGuiado key="tarefas" api={api} md={tarefasMd} textos={TEXTOS_TAREFAS} />
          : <TesteGuiado key="qa" api={api} />}
      </div>
    </>
  )
}

/**
 * Teste guiado dentro do app. As perguntas vêm do docs/QA.md. Com conta, as respostas vão para a nuvem
 * (o agente lê de lá para saber o que corrigir); sem conta, ficam só neste navegador.
 */
export function TesteGuiado({ api, md = qaMd, textos = TEXTOS_QA }: { api: Api; md?: string; textos?: Textos }) {
  const secoes = useMemo(() => parseQA(md), [md])
  const [lista, setLista] = useState<RespostaQA[]>(() => (api ? [] : readQA()))
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(!!api)
  useEffect(() => {
    if (!api) { setLista(readQA()); setCarregando(false); return }
    let vivo = true
    setCarregando(true)
    api.list().then((l) => { if (vivo) { setLista(l); setErro('') } }).catch((e) => vivo && setErro((e as Error).message)).finally(() => vivo && setCarregando(false))
    return () => { vivo = false }
  }, [api])
  const mapa = useMemo(() => new Map(lista.map((r) => [r.id, r])), [lista])
  const resumo = resumoQA(secoes, mapa)

  const salvar = async (r: RespostaQA) => {
    const antes = lista
    const nova = gravar(lista, { ...r, atualizadoEm: new Date().toISOString() })
    setLista(nova); setErro('')
    try {
      if (api) await api.save(r)
      else if (!writeQA(nova)) throw new Error('Não foi possível guardar neste navegador.')
    } catch (e) { setLista(antes); setErro((e as Error).message); throw e }
  }

  const mostrar = (id: string) => {
    const r = mapa.get(id)
    if (filtro === 'pendentes') return !r?.status
    if (filtro === 'problemas') return r?.status === 'falhou' || !!r?.nota.trim()
    return true
  }
  const respondidas = resumo.ok + resumo.falhou
  return (
    <div className="qa">
      {!api && <Aviso info="Sem conta, as respostas ficam só neste navegador e o Claude não consegue ler. Entre com Google para ele consultar o que você marcou e escreveu." />}
      <Aviso erro={erro} />
      <Numeros itens={[{ valor: `${respondidas} de ${resumo.total}`, rotulo: textos.respondidas }, { valor: resumo.ok, rotulo: textos.okNum },
        { valor: resumo.falhou, rotulo: textos.falhouNum, ruim: resumo.falhou > 0 }, { valor: resumo.comNotaAqui, rotulo: 'anotações' }]} />
      <div className="modes qafiltro" role="group" aria-label="Mostrar">
        {([['todas', 'Todas'], ['pendentes', textos.pendentes], ['problemas', textos.problemas]] as const).map(([v, l]) => (
          <button type="button" key={v} aria-pressed={filtro === v} onClick={() => setFiltro(v)}>{l}</button>
        ))}
      </div>
      {carregando && <p className="note">Carregando suas respostas...</p>}
      {textos.geral && <Item r={mapa.get(ID_GERAL)} id={ID_GERAL} secao="Geral" texto={textos.geral} geral textos={textos} onSave={salvar} />}
      {secoes.map((s) => {
        const itens = s.itens.filter((i) => mostrar(i.id))
        if (!itens.length) return null
        return (
          <section className="card2 qasecao" key={s.titulo}>
            <h2>{s.titulo}</h2>
            {s.nota && <p className="note">{s.nota}</p>}
            <ol className="qaitens">
              {itens.map((i) => <li key={i.id}><Item r={mapa.get(i.id)} id={i.id} secao={s.titulo} texto={i.texto} textos={textos} onSave={salvar} /></li>)}
            </ol>
          </section>
        )
      })}
      {!carregando && filtro !== 'todas' && secoes.every((s) => s.itens.every((i) => !mostrar(i.id))) && (
        <p className="note">{filtro === 'pendentes' ? textos.tudo : 'Nada aqui.'}</p>
      )}
    </div>
  )
}

function Item({ r, id, secao, texto, geral, textos, onSave }: { r?: RespostaQA; id: string; secao: string; texto: string; geral?: boolean; textos: Textos; onSave: (r: RespostaQA) => Promise<void> }) {
  const status: StatusQA = r?.status ?? ''
  const [nota, setNota] = useState(r?.nota ?? '')
  const [aberta, setAberta] = useState(!!geral || !!r?.nota)
  const [estado, setEstado] = useState('')
  useEffect(() => { setNota(r?.nota ?? ''); if (r?.nota) setAberta(true) }, [r?.nota])
  const base = { id, secao, pergunta: texto }
  const marcar = async (s: StatusQA) => {
    const novo = status === s ? '' : s
    if (novo === 'falhou') setAberta(true)
    try { await onSave({ ...base, status: novo, nota: r?.nota ?? '' }); setEstado('') } catch { /* erro mostrado no topo */ }
  }
  const guardarNota = async () => {
    setEstado('Salvando...')
    try { await onSave({ ...base, status, nota: nota.trim() }); setEstado(textos.salva) } catch { setEstado('') }
  }
  const mudou = nota.trim() !== (r?.nota ?? '')
  const tid = `qa-${id}`
  return (
    <div className={`qaitem${status ? ` qa-${status}` : ''}${geral ? ' card2 qageral' : ''}`}>
      {geral ? <h2>{texto}</h2> : <p className="qapergunta">{texto}</p>}
      {!geral && (
        <div className="qabotoes" role="group" aria-label="Resultado">
          <button type="button" className="qaok" aria-pressed={status === 'ok'} onClick={() => void marcar('ok')}>{textos.ok}</button>
          <button type="button" className="qafalhou" aria-pressed={status === 'falhou'} onClick={() => void marcar('falhou')}>{textos.falhou}</button>
          {!aberta && <button type="button" className="linkish" onClick={() => setAberta(true)}>{textos.escrever}</button>}
        </div>
      )}
      {aberta && (
        <div className="qanota">
          <textarea id={tid} aria-label={`Observação: ${texto}`} rows={geral ? 4 : 3} maxLength={MAX_NOTA} value={nota} onChange={(e) => { setNota(e.target.value); setEstado('') }}
            placeholder={status === 'falhou' ? textos.dicaFalhou : textos.dicaNota} />
          <div className="qanotaacts">
            <button type="button" className="primary" disabled={!mudou} onClick={() => void guardarNota()}>{textos.salvar}</button>
            {estado && <small role="status">{estado}</small>}
            {!estado && r?.atualizadoEm && <small>Salvo em {dataHoraBR(r.atualizadoEm)}</small>}
          </div>
        </div>
      )}
    </div>
  )
}
