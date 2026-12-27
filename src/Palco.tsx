// Peças do layout "palco" (26/12/2026, desenho aprovado pelo dono). Contas em domain/palco.ts; estilo em palco.css.
// Toda tela no palco usa o mesmo topo (PalcoTopo): um número grande, poucos números de apoio e a ação principal.
import type { ReactNode } from 'react'
import { Info } from './Campos'
import { alturas, camadasDoPreco, caminhoDoMes, type Camada, type ChaveCamada, type Trilha } from './domain/palco'
import type { Composicao } from './domain/trabalhos'
import { corAproximada } from './domain/visaoGeral'
import { money } from './format'

export interface DadoPalco { rotulo: string; valor: ReactNode; sinal?: 'bom' | 'ruim' }
export function PalcoTopo({ rotulo, numero, dados = [], ajuda, acao, ruim }: { rotulo: ReactNode; numero: ReactNode; dados?: DadoPalco[]; ajuda?: { titulo: string; texto: string }; acao?: ReactNode; ruim?: boolean }) {
  return (
    <header className="palco-topo">
      <div className="palco-num" aria-live="polite">
        <p>{rotulo}{ajuda && <Info label={ajuda.titulo} text={ajuda.texto} />}</p>
        <strong className={ruim ? 'ruim' : undefined}>{numero}</strong>
      </div>
      {dados.length > 0 && <dl>{dados.map((d) => <div key={d.rotulo}><dt>{d.rotulo}</dt><dd className={d.sinal}>{d.valor}</dd></div>)}</dl>}
      {acao && <div className="palco-acao">{acao}</div>}
    </header>
  )
}

/** O preço como uma peça impressa: material embaixo, lucro em cima. A altura acompanha o valor (com um mínimo para tudo aparecer). */
export function PilhaPreco({ comp, pecas, lucro }: { comp: Composicao; pecas: number; lucro: number }) {
  const camadas = camadasDoPreco(comp, pecas, lucro)
  if (!camadas.length) return null
  const alt = alturas(camadas.map((c) => c.valor), 260, 11)
  const passo = Math.min(66, 372 / Math.max(1, camadas.length - 1))
  let y = 350
  const formas = camadas.map((c, i) => { const b = y; const t = b - alt[i]; y = t; return { ...c, b, t, m: (b + t) / 2, ly: 392 - i * passo } })
  return (
    <figure className="pilha">
      <svg viewBox="0 0 470 424" role="img" aria-label={`O preço em camadas: ${camadas.map((c: Camada) => `${c.rotulo} ${money(c.valor)}`).join(', ')}`}>
        <path className="pilha-sombra" d="M10 356 L150 426 L290 356 L150 286 Z" />
        {formas.map((f) => (
          <g key={f.chave} className={`camada c-${f.chave satisfies ChaveCamada}`}>
            <path d={`M10 ${f.b} L150 ${f.b + 70} L290 ${f.b} L290 ${f.t} L150 ${f.t - 70} L10 ${f.t} Z`} />
            <path className="lado" d={`M10 ${f.b} L150 ${f.b + 70} L150 ${f.t + 70} L10 ${f.t} Z`} />
            <path className="tampa" d={`M10 ${f.t} L150 ${f.t + 70} L290 ${f.t} L150 ${f.t - 70} Z`} />
          </g>
        ))}
        {formas.map((f) => (
          <g key={f.chave} className="pilha-rotulo">
            <path d={`M291 ${f.m} L306 ${f.ly} L320 ${f.ly}`} />
            <text x="326" y={f.ly - 2}>{f.rotulo}</text><text x="326" y={f.ly + 17} className="v">{money(f.valor)}</text>
          </g>
        ))}
      </svg>
    </figure>
  )
}

/** Do que entrou até o que ficou no negócio, em barras que descem. */
export function CaminhoDinheiro({ r }: { r: Parameters<typeof caminhoDoMes>[0] }) {
  const { barras, zero } = caminhoDoMes(r)
  return (
    <ol className="caminho" aria-label="Caminho do dinheiro no mês">
      {barras.map((b) => (
        <li key={b.rotulo}>
          <span className="caminho-area" aria-hidden="true">
            <i className={`b-${b.tipo}${b.valor < 0 && b.tipo !== 'sai' ? ' ruim' : ''}`} style={{ bottom: `${b.base * 100}%`, height: `${b.altura * 100}%` }} />
            <i className="caminho-zero" style={{ bottom: `${zero * 100}%` }} />
          </span>
          <strong>{b.valor < 0 ? '− ' : ''}<span className="rs">R$ </span>{money(Math.abs(b.valor)).replace(/^R\$\s/, '')}</strong><small>{b.rotulo}</small>
        </li>
      ))}
    </ol>
  )
}

export interface CartaoQuadro { id: string; topo?: ReactNode; titulo: ReactNode; sub?: ReactNode; valor?: ReactNode; nota?: ReactNode; ruim?: boolean; rotulo: string }
/** Quadro por etapa: uma coluna por etapa, cada cartão abre a ficha no painel. */
export function QuadroEtapas({ colunas, ativo, destaque, onAbrir }: { colunas: { nome: string; cartoes: CartaoQuadro[] }[]; ativo?: string | null; destaque?: string | null; onAbrir: (id: string) => void }) {
  return (
    <div className="quadro">
      {colunas.map((c) => (
        <section key={c.nome} aria-label={c.nome}>
          <h2><span>{c.nome}</span><span>{c.cartoes.length}</span></h2>
          {c.cartoes.map((k) => (
            <button type="button" key={k.id} data-item={k.id} className={[k.id === ativo && 'on', k.id === destaque && 'pisca'].filter(Boolean).join(' ') || undefined} aria-current={k.id === ativo ? 'true' : undefined} aria-label={k.rotulo} onClick={() => onAbrir(k.id)}>
              {k.topo && <small>{k.topo}</small>}<strong>{k.titulo}</strong>{k.sub && <small>{k.sub}</small>}
              {k.valor && <b>{k.valor}</b>}{k.nota && <small className={k.ruim ? 'loss' : 'nota'}>{k.nota}</small>}
            </button>
          ))}
        </section>
      ))}
    </div>
  )
}

/** Fila de cada impressora numa régua de horas. O bloco tem a cor do filamento e abre a ficha da impressão. */
export function TrilhasImpressora({ trilhas, regua, ativo, nome, horas, onAbrir }: { trilhas: Trilha[]; regua: number; ativo?: string | null; nome: (t: Trilha['itens'][number]['item']) => string; horas: (h: number) => string; onAbrir: (id: string) => void }) {
  return (
    <div className="trilhas">
      {trilhas.map((t) => (
        <section key={t.id} className="card2" aria-label={t.nome}>
          <h2><span>{t.nome}</span><small>{t.horas ? `${horas(t.horas)} de impressão` : 'Livre'}</small></h2>
          <div className="trilha">
            {t.itens.map(({ item, horas: h, largura }) => (
              <button type="button" key={item.id} data-item={item.id} className={item.id === ativo ? 'on' : undefined} style={{ width: `${largura * 100}%` }} title={`${nome(item)}, ${horas(h)}`} aria-label={`Abrir ${nome(item)}, ${horas(h)}`} onClick={() => onAbrir(item.id)}>
                <i style={{ background: corAproximada(item.cores[0]?.cor ?? '') }} aria-hidden="true" />
                <strong>{nome(item)}</strong><small>{horas(h)}{item.status === 'imprimindo' ? ', imprimindo' : ''}</small>
              </button>
            ))}
          </div>
        </section>
      ))}
      <p className="regua" aria-hidden="true">{[0, 1, 2, 3].map((n) => <span key={n}>{Math.round((regua / 3) * n)} h</span>)}</p>
    </div>
  )
}

/** Controle de arrastar embaixo de um campo numérico. O campo continua aceitando qualquer valor digitado. `marca`: um ponto de referência na régua (ex.: a meta). */
export function Deslizar({ rotulo, valor, min = 0, max, passo = 1, onChange, disabled, marca }: { rotulo: string; valor: number; min?: number; max: number; passo?: number; onChange: (v: number) => void; disabled?: boolean; marca?: { valor: number; rotulo: string } }) {
  const v = Number.isFinite(valor) ? valor : min
  // Valor maior que a régua: ela cresce, para a bolinha não mentir.
  const teto = v > max ? Math.ceil((v * 1.25) / passo) * passo : max
  const pct = Math.min(100, Math.max(0, ((v - min) / (teto - min)) * 100))
  const regua = <input type="range" className="deslizar" aria-label={`Arrastar ${rotulo.toLowerCase()}`} min={min} max={teto} step={passo} value={v} disabled={disabled} style={{ '--p': `${pct}%` } as React.CSSProperties} onChange={(e) => onChange(Number(e.target.value))} />
  if (!marca || marca.valor < min || marca.valor > teto) return regua
  // A bolinha tem 20 px: o centro dela anda de 10 px até 10 px antes do fim.
  const f = (marca.valor - min) / (teto - min)
  return <span className="deslizar-marca">{regua}<button type="button" className="linkish" disabled={disabled} style={{ left: `calc(10px + ${f} * (100% - 20px))` }} onClick={() => onChange(marca.valor)}>{marca.rotulo}</button></span>
}
