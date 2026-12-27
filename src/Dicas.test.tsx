import { describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { Dicas, CardDica, CardLink, dicasVisiveis } from './Dicas'
import { LINKS, TIPOS_LINK } from './links'
import { DICAS, TIPOS_DICA, buscarDicas, temOpcoes, ultimasPublicadas } from './dicas'

describe('Dicas', () => {
  it('mostra os cards como checklist, com busca, filtro por tipo, prints e Limpar', () => {
    const html = renderToString(<Dicas />)
    for (const t of ['Buscar dica', 'Tipo de dica', 'Todas', 'Primeira camada', 'Cortar e emendar', 'Superfície lisa antes de imprimir relevo em outra cor', 'Cascas de interface', 'Usar uma peça como torre de purga', 'Emenda com pino solto (conector Cavilha)', 'Sintoma:', 'Ver prints', 'Ver por quê', 'Dúvidas comuns', 'Limpar', 'dicas/ironing.png']) expect(html).toContain(t)
  })
  it('público vê só as publicadas; o dono vê todas, com a situação e o botão', () => {
    const pub = renderToString(<Dicas inicial={['superficie-lisa-relevo']} />)
    expect(pub).toContain('Superfície lisa')
    expect(pub).not.toContain('Usar uma peça como torre de purga')
    expect(pub).not.toContain('Publicar')
    const dono = renderToString(<Dicas dono inicial={['superficie-lisa-relevo']} />)
    for (const t of ['Usar uma peça como torre de purga', 'A testar', 'Publicada', 'Publicar', 'Tirar do ar', 'Só você vê']) expect(dono).toContain(t)
    expect(renderToString(<Dicas inicial={[]} />)).toContain('As primeiras dicas estão em teste')
  })
  it('filtra por situação para o dono', () => {
    const p = new Set(['superficie-lisa-relevo'])
    expect(dicasVisiveis(DICAS, p, true, 'publicadas').map((d) => d.id)).toEqual(['superficie-lisa-relevo'])
    expect(dicasVisiveis(DICAS, p, true, 'a-testar')).toHaveLength(DICAS.length - 1)
    expect(dicasVisiveis(DICAS, null, false)).toHaveLength(DICAS.length)
  })
  it('busca ignora acento e procura no sintoma e nos ajustes', () => {
    expect(buscarDicas(DICAS, 'ima').map((d) => d.id)).toContain('pausa-para-ima')
    expect(buscarDicas(DICAS, 'warping').map((d) => d.id)).toContain('cantos-levantando')
    expect(buscarDicas(DICAS, 'Dowel').map((d) => d.id)).toContain('emenda-com-dowel') // nome em inglês ainda acha
    expect(buscarDicas(DICAS, 'cavilha').map((d) => d.id)).toContain('emenda-com-dowel')
    expect(buscarDicas(DICAS, 'ironing').map((d) => d.id)).toContain('topo-liso-ironing')
    expect(buscarDicas(DICAS, '')).toHaveLength(DICAS.length)
  })
  it('mostra a escolha de fatiador só quando a dica tem variações', () => {
    const base = DICAS.find((d) => d.id === 'menos-purga')!
    const d = { ...base, variacoes: [base.variacoes[0], { fatiador: 'PrusaSlicer', ajustes: [{ campo: 'Wipe into this object', onde: 'Botão direito', valor: 'marcado' }] }] }
    expect(renderToString(<CardDica d={d} />)).toContain('aria-label="Fatiador"')
    expect(renderToString(<CardDica d={base} />)).not.toContain('aria-label="Fatiador"')
  })
  it('dados consistentes: ids únicos e em formato aceito pelo banco, tipos válidos, ajustes em toda variação', () => {
    const ids = DICAS.map((d) => d.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const d of DICAS) {
      expect(d.id).toMatch(/^[a-z0-9-]{1,80}$/)
      expect(TIPOS_DICA).toContain(d.tipo)
      for (const v of d.variacoes) {
        expect(v.ajustes.length).toBeGreaterThan(0)
        expect(new Set(v.ajustes.map((a) => a.campo)).size).toBe(v.ajustes.length)
      }
    }
  })
  it('seção Filamentos: dica do Onyon3D PLA Special Marble com faixa da etiqueta e prints', () => {
    const d = DICAS.find((x) => x.id === 'onyon3d-pla-special-marble')!
    expect(d.tipo).toBe('Filamentos')
    const html = renderToString(<CardDica d={d} />)
    for (const t of ['Onyon3D', '190 a 220 °C', '215 °C', '210 °C', 'Placa PEI Texturizada', 'dicas/onyon-marble-temperaturas.png']) expect(html).toContain(t)
    expect(renderToString(<Dicas dono inicial={[]} />)).toContain('Filamentos')
  })
  it('seção Filamentos: GTMax3D PLA Speed+ e PLA+ Silk dourado, com faixas da etiqueta', () => {
    const g = renderToString(<CardDica d={DICAS.find((x) => x.id === 'gtmax3d-pla-speed-plus')!} />)
    for (const t of ['190 a 220 °C', '18 mm³/s', '1,6 mm', 'estimativa']) expect(g).toContain(t)
    const s = renderToString(<CardDica d={DICAS.find((x) => x.id === 'pla-plus-silk-dourado')!} />)
    for (const t of ['200 a 230 °C', '0,6 mm a 30 mm/s', 'dicas/pla-silk-dourado-etiqueta.jpg']) expect(s).toContain(t)
  })
  it('seção Filamentos: Sol3D com as faixas da tabela da caixa, uma dica por material', () => {
    const casos: [string, string[]][] = [
      ['sol3d-pla', ['190 a 230 °C', '210 °C', '45 a 60 °C', 'até 300 mm/s', 'PLA Rainbow']],
      ['sol3d-petg', ['220 a 260 °C', '240 °C', '70 a 75 °C', 'até 300 mm/s', 'PETG Luminous']],
      ['sol3d-tpu', ['210 a 240 °C', '225 °C', '45 a 60 °C', 'até 200 mm/s']],
      ['sol3d-abs', ['240 a 270 °C', '255 °C', '85 a 110 °C', 'até 300 mm/s']],
    ]
    for (const [id, textos] of casos) {
      const d = DICAS.find((y) => y.id === id)!
      expect(d.tipo).toBe('Filamentos')
      const h = renderToString(<CardDica d={d} />)
      for (const t of [...textos, 'dicas/sol3d-tabela.jpg']) expect(h).toContain(t)
    }
    expect(buscarDicas(DICAS, 'sol3d')).toHaveLength(4)
  })
  it('sites úteis: botão de modo, card com link seguro e aviso de afiliado só para o dono', () => {
    expect(renderToString(<Dicas />)).toContain('Sites úteis (')
    const meshy = LINKS.find((l) => l.id === 'link-meshy')!
    const publico = renderToString(<CardLink l={meshy} />)
    expect(publico).toContain('href="https://www.meshy.ai"')
    expect(publico).toContain('rel="noopener noreferrer"')
    expect(publico).not.toContain('afiliado')
    const dono = renderToString(<CardLink l={meshy} pub={{ publicada: false, ocupado: false, onTrocar: () => {} }} />)
    for (const t of ['Só você vê', 'afiliado', 'Publicar', 'A testar']) expect(dono).toContain(t)
  })
  it('fatiadores: Orca em destaque, primeiro da lista, com download oficial', () => {
    const fat = LINKS.filter((l) => l.tipo === 'Fatiadores')
    expect(fat[0].id).toBe('link-orcaslicer')
    expect(fat[0].url).toBe('https://github.com/OrcaSlicer/OrcaSlicer/releases')
    expect(renderToString(<CardLink l={fat[0]} />)).toContain('Recomendado')
    expect(TIPOS_LINK[0]).toBe('Fatiadores')
  })
  it('links consistentes: id com prefixo e aceito pelo banco, https, tipos válidos, sem repetir', () => {
    const ids = LINKS.map((l) => l.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const l of LINKS) {
      expect(l.id).toMatch(/^link-[a-z0-9-]{1,75}$/)
      expect(l.url.startsWith('https://')).toBe(true)
      expect(TIPOS_LINK).toContain(l.tipo)
    }
  })
})

describe('convite para a calculadora', () => {
  it('todo card leva para a calculadora, com o texto da dica ou o padrão', async () => {
    const { CONVITE_PADRAO } = await import('./dicas')
    const purga = DICAS.find((d) => d.id === 'peca-como-torre-de-purga')!
    const h = renderToString(<CardDica d={purga} />)
    expect(h).toContain('href="#/calculadora"')
    expect(h).toContain(purga.convite!)
    const sem = DICAS.find((d) => !d.convite)!
    expect(renderToString(<CardDica d={sem} />)).toContain(CONVITE_PADRAO)
  })
  it('dono vê o link da página pública só nas publicadas', () => {
    const d = DICAS[0]
    expect(renderToString(<CardDica d={d} pub={{ publicada: true, ocupado: false, onTrocar: () => {} }} />)).toContain(`href="/dicas/${d.id}/"`)
    expect(renderToString(<CardDica d={d} pub={{ publicada: false, ocupado: false, onTrocar: () => {} }} />)).not.toContain(`/dicas/${d.id}/`)
  })
})

describe('dica de placas e temperatura da mesa', () => {
  const d = DICAS.find((x) => x.id === 'placa-e-temperatura-da-mesa')!
  it('variações por filamento, com o rótulo certo e o fatiador nas etiquetas', () => {
    expect(d.variacoes.map((v) => v.fatiador)).toEqual(['PLA', 'PETG', 'ABS e ASA', 'TPU'])
    const h = renderToString(<CardDica d={d} />)
    expect(h).toContain('aria-label="Filamento"')
    expect(h).toContain('Anycubic Slicer Next, Orca e Bambu Studio')
    expect(h).not.toContain('aria-label="Fatiador"')
  })
  it('o primeiro item de todo filamento é trocar a placa no fatiador', () => {
    for (const v of d.variacoes) expect(v.ajustes[0].campo).toBe('Tipo de placa no fatiador')
  })
  it('toda temperatura vem como faixa com padrão', () => {
    for (const v of d.variacoes) for (const a of v.ajustes) if (/°C/.test(a.valor) && !a.onde.includes('Anycubic')) expect(a.valor).toMatch(/^\d+–\d+ °C \(padrão \d+\)$/)
  })
  it('a tabela do artigo repete as faixas do checklist de cada filamento', () => {
    expect(d.tabela!.linhas.map((l) => l[0])).toEqual(d.variacoes.map((v) => v.fatiador))
    const placas = ['Placa Fria', 'PEI Lisa', 'PEI Texturizada', 'Temperatura do bico']
    d.tabela!.linhas.forEach((l, i) => l.slice(1).forEach((c, j) => {
      const faixa = c.match(/\d+–\d+ °C/)?.[0]
      if (faixa) expect(d.variacoes[i].ajustes.find((a) => a.campo.includes(placas[j]))!.valor, `${l[0]} ${placas[j]}`).toContain(faixa)
    }))
  })
  it('a busca acha por filamento e por placa', () => {
    expect(buscarDicas(DICAS, 'PETG').map((x) => x.id)).toContain(d.id)
    expect(buscarDicas(DICAS, 'textured pei').map((x) => x.id)).toContain(d.id)
  })
})

describe('dica de curvar logo', () => {
  const d = DICAS.find((x) => x.id === 'curvar-logo-impressa')!
  it('dois métodos, água quente primeiro, e a busca acha por logo, curvar e cilindro', () => {
    expect(d.variacoes.map((v) => v.fatiador)).toEqual(['Água quente (mais seguro)', 'Soprador térmico'])
    expect(renderToString(<CardDica d={d} />)).toContain('aria-label="Método"')
    for (const q of ['logo', 'curvar', 'cilíndrica', 'soprador']) expect(buscarDicas(DICAS, q).map((x) => x.id)).toContain(d.id)
  })
})

describe('formato caso real', () => {
  const d = DICAS.find((x) => x.id === 'peca-soltou-confira-o-filamento')!
  it('conta o caso antes do checklist: o que aconteceu, a pista, a causa e o resumo', () => {
    const h = renderToString(<CardDica d={d} />)
    for (const t of ['Caso real', 'O que aconteceu:', 'A pista ignorada:', 'A causa:', d.caso!.resumo]) expect(h).toContain(t)
    expect(h.indexOf('O que aconteceu:')).toBeLessThan(h.indexOf('dica-lista'))
    expect(h).not.toContain('Sintoma:')
  })
  it('dica sem caso continua igual', () => {
    expect(renderToString(<CardDica d={DICAS.find((x) => x.id === 'cantos-levantando')!} />)).not.toContain('Caso real')
  })
  it('a busca acha por "caso real" e pelo conteúdo do caso', () => {
    expect(buscarDicas(DICAS, 'caso real').map((x) => x.id)).toContain(d.id)
    expect(buscarDicas(DICAS, 'emblema').map((x) => x.id)).toContain(d.id)
  })
})


describe('Criar e vender com IA', () => {
  const ia = DICAS.filter((d) => d.tipo === 'Criar e vender com IA')
  it('7 passos, em ordem, todos com prompt para copiar', () => {
    expect(ia.map((d) => d.id)).toEqual(['ia-1-achar-produto', 'ia-2-medidas', 'ia-3-gerar-stl', 'ia-4-sem-suporte', 'ia-5-ajustar-e-kit', 'ia-6-anuncio', 'ia-7-plano-30-dias'])
    for (const d of ia) expect(d.prompt?.length).toBeGreaterThan(100)
  })
  it('card mostra o prompt com o que trocar marcado e o botão Copiar', () => {
    const html = renderToString(<CardDica d={ia[0]} />)
    for (const t of ['Prompt para copiar', 'Copiar prompt', '<mark>[suporte de cabo', 'data-prompt=']) expect(html).toContain(t)
  })
  it('nascem a testar: o público não vê sem o dono publicar', () => {
    const pub = renderToString(<Dicas inicial={['superficie-lisa-relevo']} />)
    expect(pub).not.toContain('Claude no 3D')
    expect(renderToString(<Dicas dono inicial={['superficie-lisa-relevo']} />)).toContain('Claude no 3D, passo 1')
  })
  it('busca acha pelo texto do prompt', () => {
    expect(buscarDicas(DICAS, 'paquimetro').map((d) => d.id)).toContain('ia-2-medidas')
    expect(buscarDicas(DICAS, 'OpenSCAD').map((d) => d.id)).toContain('ia-3-gerar-stl')
  })
  it('últimas dicas: mais recente primeiro, ignora id que não existe e respeita o limite', () => {
    const [a, b, c] = DICAS
    const r = ultimasPublicadas([{ id: a.id, em: '2026-12-01T10:00:00Z' }, { id: 'nao-existe', em: '2026-12-11T10:00:00Z' }, { id: c.id, em: '2026-12-05T10:00:00Z' }, { id: b.id, em: '2026-12-03T10:00:00Z' }], 2)
    expect(r.map((d) => d.id)).toEqual([c.id, b.id])
  })
})

describe('checklist agrupado pela aba do fatiador', () => {
  it('agrupa na ordem em que as abas aparecem; sem aba, lista única', async () => {
    const { agruparAjustes, idAba } = await import('./dicas')
    const g = agruparAjustes([{ campo: 'a', onde: '', valor: '', aba: 'Qualidade' }, { campo: 'b', onde: '', valor: '', aba: 'Resistência' }, { campo: 'c', onde: '', valor: '', aba: 'Qualidade' }, { campo: 'd', onde: '', valor: '' }])!
    expect(g.map((x) => [x.aba, x.itens.map((i) => i.i)])).toEqual([['Qualidade', [0, 2]], ['Resistência', [1]], ['Outros ajustes', [3]]])
    expect(agruparAjustes([{ campo: 'a', onde: '', valor: '' }])).toBeNull()
    expect(idAba('Na mesa')).toBe('aba-na-mesa')
    expect(idAba('Resistência')).toBe('aba-resistencia')
  })
  it('no app, a dica com artigo mostra as abas no checklist e a explicação de cada ajuste', () => {
    const d = DICAS.find((x) => x.id === 'peca-mais-resistente')!
    const h = renderToString(<CardDica d={d} />)
    for (const t of ['Aparecem só as abas', 'Resistência', 'Na mesa', 'Explicação de cada ajuste', 'Na prática:']) expect(h).toContain(t)
  })
})

describe('dicas em formato de artigo', () => {
  it('toda dica com artigo tem aba e explicação em cada ajuste, e cada aba usada está descrita', () => {
    const comArtigo = DICAS.filter((d) => d.intro)
    expect(comArtigo.length).toBeGreaterThanOrEqual(14)
    for (const d of comArtigo) {
      if (temOpcoes(d)) { for (const v of d.variacoes) expect(v.titulo, `${d.id}: ${v.fatiador}`).toBeTruthy(); continue }
      const nomes = new Set(d.abas!.map((a) => a.nome))
      for (const v of d.variacoes) for (const a of v.ajustes) {
        expect(a.aba, `${d.id}: ${a.campo}`).toBeTruthy()
        expect(a.explica, `${d.id}: ${a.campo}`).toBeTruthy()
        expect(nomes.has(a.aba!), `${d.id}: aba ${a.aba}`).toBe(true)
      }
    }
  })
})
