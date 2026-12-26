import { useId, useRef, useState } from 'react'
import { consumirUso } from './usoDiario'
import { dividirPlaca, parseGcode, projectFromFile, resumoPlaca, type GcodeResult, type GrupoObjeto } from './domain/gcode'
import { Modal } from './Janela'
import { Info } from './Campos'
import { AJUDA } from './ajuda'
import { listarZip, placasDoZip, textoDaEntrada } from './domain/zip'

type Pendente = { arquivo: string; r: GcodeResult; grupos: GrupoObjeto[] }
type Lido = { ok: GcodeResult[]; pend: Pendente[]; projectName?: string; base: string }

// Botão "Importar do fatiador": lê um ou vários .gcode no próprio navegador (nada é enviado) e entrega os resultados.
// Placa com objetos diferentes (ex.: 2 emblemas do Remo e 1 da Adidas): pergunta se separa uma parte por tipo de objeto.
// `uma`: a tela recebe um resultado só (Calculadora), então a pessoa escolhe qual objeto calcular.
export function ImportGcode({ multiple, onResults, label, uma }: { multiple?: boolean; uma?: boolean; onResults: (r: GcodeResult[], extra: { projectName?: string }) => void; label: string }) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [fila, setFila] = useState<Lido | null>(null)
  const [mesas, setMesas] = useState<Lido | null>(null) // `uma`: o arquivo trouxe várias mesas, a pessoa escolhe qual usar

  const entregar = (ok: GcodeResult[], projectName: string | undefined, base: string) => {
    setFila(null)
    if (ok.length || projectName) onResults(ok, { projectName })
    const div = ok.some((r) => r.splitIsEstimate)
    setMsg([base, div ? 'Tempo, torre e purga da placa foram divididos pelo peso de cada objeto (estimativa): confira.' : ''].filter(Boolean).join(' '))
  }
  const seguir = (l: Lido) => { if (l.pend.length) setFila(l); else entregar(l.ok, l.projectName, l.base) }
  const escolherMesa = (r: GcodeResult) => {
    if (!mesas) return
    const l = mesas; setMesas(null)
    seguir({ ...l, ok: [r], pend: l.pend.filter((p) => p.r === r), base: `Usei só a mesa "${r.name}". ${l.base}`.trim() })
  }
  // Resolve a próxima placa com vários objetos; quando não sobra nenhuma, entrega tudo.
  const decidir = (escolha: GcodeResult[]) => {
    if (!fila) return
    const [p, ...resto] = fila.pend
    const ok = fila.ok.map((r) => (r === p.r ? escolha : [r])).flat()
    if (resto.length) setFila({ ...fila, ok, pend: resto }); else entregar(ok, fila.projectName, fila.base)
  }

  const run = async (files: FileList | null) => {
    if (!files?.length) return
    setBusy(true); setMsg('')
    // Limite por dia (13/12): uma importação por vez de escolher arquivos, não por arquivo.
    const uso = await consumirUso('gcode')
    if (!uso.ok) { setBusy(false); setMsg(uso.texto); if (input.current) input.current.value = ''; return }
    const ok: GcodeResult[] = []; const bad: string[] = []; const pend: Pendente[] = []; let projectName: string | undefined
    for (const f of [...files].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { numeric: true }))) {
      const ler = (texto: string, nome: string) => {
        const r = parseGcode(texto, nome)
        if (!r) return false
        ok.push(r)
        const grupos = dividirPlaca(r)
        if (grupos.length > 1 || (grupos.length === 1 && grupos[0].qtd > 1)) pend.push({ arquivo: nome, r, grupos })
        return true
      }
      try {
        if (/\.3mf$/i.test(f.name)) {
          // .gcode.3mf (projeto fatiado) traz as placas dentro; .3mf sem fatiamento só dá o nome do projeto.
          projectName = projectFromFile(f.name)
          const placas = placasDoZip(listarZip(await f.arrayBuffer()))
          const base = f.name.replace(/(\.gcode)?\.3mf$/i, '')
          for (const [n, e] of placas.entries()) {
            const nome = placas.length === 1 ? `${base}.gcode` : `${base}${base.includes(' - ') ? ' ' : ' - '}Placa ${n + 1}.gcode`
            if (!ler(await textoDaEntrada(e), nome)) bad.push(`${f.name} (placa ${n + 1})`)
          }
          continue
        }
        if (!ler(await f.text(), f.name)) bad.push(f.name)
      } catch { bad.push(f.name) }
    }
    if (input.current) input.current.value = ''
    setBusy(false)
    const varias = !!uma && ok.length > 1
    const base = [projectName && !ok.length ? 'O .3mf é o projeto sem fatiamento: usei só o nome. Exporte já fatiado (.gcode.3mf) ou importe os .gcode para trazer tempo e gramas.' : '', ok.length && !varias ? `${ok.length} ${ok.length === 1 ? 'arquivo importado' : 'arquivos importados'}.` : '', bad.length ? `Não consegui ler: ${bad.join(', ')}. Use o .gcode fatiado.` : '', uso.texto].filter(Boolean).join(' ')
    const lido = { ok, pend, projectName, base }
    if (varias) setMesas(lido); else seguir(lido)
  }

  const p = fila?.pend[0]
  const resumo = p ? p.grupos.map((g) => `${g.qtd} × ${g.nome}`).join(', ') : ''
  return (
    <div className="importg">
      <input id={id} ref={input} type="file" accept=".gcode,.txt,.3mf" multiple={multiple} hidden onChange={(e) => void run(e.target.files)} />
      {/* Mesmo desenho de um campo: etiqueta com "i" (o que é e o que faz) e o botão tracejado na altura de um campo. */}
      <span className="lab importlab">Arquivo do fatiador (opcional)<Info label="O que é G-code" text={AJUDA.importar} /></span>
      <span className="importrow">
        <button type="button" className="importgrande" onClick={() => input.current?.click()} disabled={busy}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11" /><path d="M7 10l5 5 5-5" /><path d="M5 20h14" /></svg>
          <span>{busy ? 'Lendo...' : label}</span>
        </button>
      </span>
      {msg && <small role="status">{msg}</small>}
      <ComoNomear />
      {mesas && <EscolherMesa mesas={mesas.ok} onEscolher={escolherMesa} onClose={() => { setMesas(null); setMsg('Nada foi importado: nenhuma mesa escolhida.') }} />}
      {p && (
        <Modal titulo="Esta placa tem mais de um objeto" onClose={() => decidir([p.r])} foco="button.primary">
          <p>{p.r.name || p.arquivo}: <strong>{resumo}</strong>.</p>
          {uma ? (
            <>
              <p className="note">Escolha o que calcular. A quantidade de peças já vem preenchida.</p>
              <div className="escolhas">
                {p.grupos.map((g, i) => (
                  <button type="button" key={g.nome} className={i === 0 ? 'primary' : ''} onClick={() => decidir([g.resultado])}>
                    {g.nome} <small>({g.qtd} {g.qtd === 1 ? 'peça' : 'peças'})</small></button>
                ))}
                <button type="button" onClick={() => decidir([p.r])}>A placa inteira</button>
              </div>
            </>
          ) : (
            <>
              <p className="note">Separando, cada tipo de objeto vira uma parte, com as peças por impressão já certas (ex.: 2 emblemas iguais = 2 peças por impressão).</p>
              <div className="escolhas">
                <button type="button" className="primary" onClick={() => decidir(p.grupos.map((g) => g.resultado))}>Separar em {p.grupos.length} {p.grupos.length === 1 ? 'parte' : 'partes'}</button>
                <button type="button" onClick={() => decidir([p.r])}>Manter a placa inteira</button>
              </div>
            </>
          )}
          {p.grupos.some((g) => g.nome.startsWith('Objeto ')) && <p className="note">Os objetos vieram sem nome no arquivo. Dê nome a cada objeto no fatiador para eles chegarem aqui com o nome certo.</p>}
          <p className="note">A peça de cada cor vem do próprio objeto. Tempo, torre e purga são da placa toda: divido pelo peso de cada objeto (estimativa).</p>
        </Modal>
      )}
    </div>
  )
}

/** Arquivo com várias mesas numa tela que recebe uma só: mostra o que há em cada mesa para a pessoa escolher. */
export function EscolherMesa({ mesas, onEscolher, onClose }: { mesas: GcodeResult[]; onEscolher: (r: GcodeResult) => void; onClose: () => void }) {
  return (
    <Modal titulo={`Este arquivo tem ${mesas.length} mesas`} onClose={onClose}>
      <p className="note">Aqui entra uma mesa por vez. Qual delas usar?</p>
      <div className="escolhas">
        {mesas.map((r, i) => <button type="button" key={i} onClick={() => onEscolher(r)}>{r.name || `Mesa ${i + 1}`} <small>({resumoPlaca(r)})</small></button>)}
        <button type="button" onClick={onClose}>Cancelar</button>
      </div>
      <p className="note">Para trazer todas de uma vez, use "Importar G-code (vira parte nova)" na tela do Produto.</p>
    </Modal>
  )
}

/** Como nomear no fatiador para a importação puxar certo. O mesmo texto no Produto e na Calculadora. */
export function ComoNomear() {
  return (
    <details className="comonomear">
      <summary>Como nomear no fatiador para importar certo</summary>
      <ul>
        <li><strong>Objetos:</strong> dê a cada objeto o nome da peça (ex.: <em>Emblema Remo</em>). Cópias do mesmo objeto, com o mesmo nome, viram uma parte com várias peças por impressão.</li>
        <li><strong>Objetos diferentes:</strong> nomes diferentes (ex.: <em>Emblema Remo</em> e <em>Emblema Adidas</em>). Cada um vira uma parte.</li>
        <li><strong>Placa (arquivo .gcode):</strong> salve como <em>Produto - Parte</em> (ex.: <em>Caneca Flamengo - Base</em>). O app usa o nome do produto e o da parte.</li>
        <li><strong>Fatiadores:</strong> Bambu Studio, OrcaSlicer, Anycubic Slicer Next, Creality Print, Elegoo Slicer, PrusaSlicer e Cura. Todos geram o mesmo tipo de arquivo.</li>
        <li><strong>Arquivo:</strong> serve o .gcode de cada placa ou o projeto já fatiado (.gcode.3mf), que traz todas as placas de uma vez. O .3mf sem fatiar só dá o nome.</li>
        <li>Deixe ligada a opção de identificar objetos no gcode (no Orca e no Anycubic Slicer Next costuma vir ligada; o nome é <em>Label objects</em> ou <em>Exclude objects</em>).</li>
      </ul>
    </details>
  )
}
