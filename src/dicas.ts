/** Dicas em formato de card de configuração: cada ajuste é uma linha de checklist (campo, onde fica, valor). */
export const TIPOS_DICA = ['Primeira camada', 'Acabamento', 'Cortar e emendar', 'Peças funcionais', 'Multicor', 'Ajustes e cuidados', 'Filamentos', 'Criar e vender com IA'] as const
export type TipoDica = (typeof TIPOS_DICA)[number]

/** `aba`, `explica`, `exemplo` e `padrao` são da dica em formato de artigo: o checklist agrupa pela aba do fatiador
 *  e o artigo explica cada ajuste (para que serve, exemplo prático e o valor que vem de fábrica). Sem eles, a dica fica só checklist. */
export type Ajuste = { campo: string; onde: string; valor: string; opcional?: boolean; aba?: string; explica?: string; exemplo?: string; padrao?: string }
/** Uma aba (ou lugar) do fatiador que a dica muda, com o caminho e um parágrafo de abertura. Só entram as abas que mudam. */
export type AbaDica = { nome: string; onde: string; intro: string }
/** O mesmo ajuste pode ter caminhos diferentes em cada fatiador. Sem diferença, uma variação só. */
/** `titulo` e `intro` são do artigo com várias opções (um filamento, um método): cada opção vira uma seção com o seu checklist. */
export type Variacao = { fatiador: string; ajustes: Ajuste[]; titulo?: string; intro?: string }
/** Tabela de comparação no topo do artigo. Os valores repetem os das variações (o teste confere). */
export type TabelaDica = { titulo: string; colunas: string[]; linhas: string[][] }
export type Print = { imagem: string; legenda: string }
/** Perguntas de quem está começando, respondidas dentro do próprio card. */
export type Duvida = { pergunta: string; resposta: string }

/** Formato "caso real": um problema que aconteceu de verdade, contado antes do checklist. A pessoa se vê na situação. */
export type Caso = { aconteceu: string; pista?: string; causa: string; resumo: string }

export type Dica = {
  id: string
  titulo: string
  tipo: TipoDica
  /** O que a pessoa vê de errado na peça. Só nas dicas que resolvem um problema. */
  sintoma?: string
  quando: string
  variacoes: Variacao[]
  porque?: string
  duvidas?: Duvida[]
  prints?: Print[]
  /** Fotos da peça pronta. No artigo aparecem logo depois da abertura; no card, junto dos prints. */
  fotos?: Print[]
  aviso?: string
  /** Quando a dica nasce de um problema real: o que aconteceu, a pista ignorada, a causa e o resumo em uma linha. */
  caso?: Caso
  /** O que as variações representam. Padrão: "Fatiador". Ex.: "Filamento" quando cada variação é um material. */
  rotuloVariacao?: string
  /** Fatiador ou ferramenta, mostrado nas etiquetas quando as variações não são de fatiador. */
  ferramenta?: string
  /** Frase do convite para a calculadora, ligada ao assunto da dica. Sem ela, vale o convite padrão. */
  convite?: string
  /** Texto pronto para colar numa IA (ex.: Claude). O que está entre [colchetes] a pessoa troca. Aparece com botão Copiar. */
  prompt?: string
  /** Dica em formato de artigo (bom para o Google): parágrafo de abertura e as abas do fatiador que mudam, na ordem do texto. */
  intro?: string
  abas?: AbaDica[]
  tabela?: TabelaDica
  /** Título para o Google, quando o da dica não diz o que a pessoa procura. Sem ele, vale o título da dica. */
  tituloBusca?: string
  /** Dia (AAAA-MM-DD) da última mudança no conteúdo. Vai para o sitemap: mudou texto ou valor de dica publicada, muda aqui. */
  atualizada?: string
  /** Ids das dicas que completam esta. Na página pública elas vêm primeiro em "Mais dicas" (só as publicadas). */
  relacionadas?: string[]
}

/** Artigo com várias opções: cada variação tem a sua abertura. */
export const temOpcoes = (d: Dica) => d.variacoes.length > 1 && d.variacoes.every((v) => !!v.intro)
/** A dica tem artigo quando tem abertura e as abas explicadas (ou as opções). Sem isso, continua só como checklist. */
export const temArtigo = (d: Dica) => !!d.intro && (!!d.abas?.length || temOpcoes(d))

export type GrupoAjustes = { aba: string; itens: { a: Ajuste; i: number }[] }
/** Agrupa os ajustes pela aba do fatiador, na ordem em que aparecem. `i` é a posição na lista (para o checklist).
 *  Devolve null quando nenhum ajuste diz a aba: aí o checklist continua numa lista só. */
export function agruparAjustes(ajustes: Ajuste[]): GrupoAjustes[] | null {
  if (!ajustes.some((a) => a.aba)) return null
  const g = new Map<string, GrupoAjustes>()
  ajustes.forEach((a, i) => {
    const k = a.aba ?? 'Outros ajustes'
    if (!g.has(k)) g.set(k, { aba: k, itens: [] })
    g.get(k)!.itens.push({ a, i })
  })
  return [...g.values()]
}

/** Âncora da aba no artigo (#aba-resistencia). */
export const idAba = (nome: string, prefixo = 'aba') => `${prefixo}-${nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`

/** Dicas publicadas mais recentes primeiro (para o bloco "Últimas dicas" da página inicial). Ignora id que não existe mais no código. */
export function ultimasPublicadas(pub: { id: string; em: string }[], n = 4): Dica[] {
  const porId = new Map(DICAS.map((d) => [d.id, d]))
  return [...pub].sort((a, b) => b.em.localeCompare(a.em)).map((p) => porId.get(p.id)).filter((d): d is Dica => !!d).slice(0, n)
}

export const CONVITE_PADRAO = 'Sabe quanto custa de verdade cada peça que você imprime? Filamento, energia, desgaste e falhas, tudo na conta.'

/** Família Orca: o Anycubic Slicer Next e o Bambu Studio derivam do mesmo código, os nomes costumam ser iguais. */
const ORCA = 'Anycubic Slicer Next, Orca e Bambu Studio'
/** Ajustes feitos fora do fatiador (na mesa, na peça, no filamento). */
const BANCADA = 'Na bancada'
/** Dicas feitas numa conversa com o Claude (claude.ai ou app), não no fatiador. */
const CLAUDE = 'Claude'

/** Filamentos Sol3D: faixas da tabela impressa na caixa (foto do dono, 22/12/2026). Uma dica por material, todas do mesmo molde. */
type Sol3D = { id: string; material: string; linhas: string; bico: [number, number]; mesa: [number, number]; velocidade: number; porque: string; duvidas: Duvida[]; convite: string }
const dicaSol3D = (x: Sol3D): Dica => {
  const bico = `${x.bico[0]} a ${x.bico[1]} °C`
  const mesa = `${x.mesa[0]} a ${x.mesa[1]} °C`
  const meio = `${(x.bico[0] + x.bico[1]) / 2} °C`
  return {
    id: x.id,
    titulo: `Sol3D ${x.material}: temperatura e velocidade do fabricante`,
    tipo: 'Filamentos',
    quando: `Ao colocar um rolo de ${x.material} da Sol3D na impressora pela primeira vez. Vale para: ${x.linhas}.`,
    intro: `Comprou ${x.material} da Sol3D e não sabe qual temperatura usar? O fabricante indica bico de ${bico}, mesa de ${mesa} e até ${x.velocidade} mm/s. Veja onde colocar cada valor no fatiador e por onde começar.`,
    abas: [
      { nome: 'Perfil do filamento', onde: 'Filamento › botão ⋯ do slot › Editar', intro: 'Cada rolo diferente merece um perfil com o nome dele. Você parte de um perfil parecido e muda só o que é diferente.' },
      { nome: 'Filamento', onde: 'Configurações do filamento › aba Filamento', intro: 'As temperaturas do rolo. As faixas são as da caixa da Sol3D.' },
      { nome: 'Velocidade', onde: 'Processo › Velocidade', intro: 'O fabricante informa a velocidade máxima, não a ideal para toda peça.' },
      { nome: 'Calibração', onde: 'Menu Calibração do fatiador', intro: 'O teste imprime uma peça pequena que mostra o melhor valor para o seu rolo.' },
      { nome: 'Ao terminar', onde: 'Configurações do filamento', intro: 'Salve para não perder o que você ajustou.' },
    ],
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { aba: 'Perfil do filamento', campo: 'Perfil próprio do filamento', onde: `Filamento › botão ⋯ do slot › Editar. Parta do ${x.material} da sua impressora e salve com o nome Sol3D ${x.material}`, valor: 'perfil novo', explica: 'Um perfil com o nome do rolo guarda todos os ajustes dele, sem mexer no perfil dos outros rolos.' },
        { aba: 'Filamento', campo: 'Temperatura recomendada do bico', onde: 'Informações básicas › Temperatura recomendada do bico: Mín e Máx', valor: bico, explica: 'A faixa do fabricante. O fatiador avisa quando uma temperatura sai dela.' },
        { aba: 'Filamento', campo: 'Temperatura do bico', onde: 'Filamento › Temperatura de impressão › Bico. É o meio da faixa, como ponto de partida', valor: meio, explica: 'Começar no meio da faixa dá margem para subir se a peça sair fraca ou descer se aparecerem fios.' },
        { aba: 'Filamento', campo: 'Temperatura da mesa', onde: 'Filamento › Temperatura da mesa, na placa que está na impressora', valor: mesa, explica: 'Se a peça soltar, suba dentro da faixa. Se a base sair mais larga que o resto, desça.' },
        { aba: 'Velocidade', campo: 'Velocidade máxima', onde: 'Processo › Velocidade: nenhuma velocidade de impressão acima deste valor', valor: `até ${x.velocidade} mm/s`, explica: 'É o limite do filamento. Se a sua impressora indicar menos, vale o menor dos dois.' },
        { aba: 'Calibração', campo: 'Torre de temperatura', onde: `Menu Calibração › Temperatura, de ${x.bico[1]} a ${x.bico[0]} °C`, valor: '1 teste', opcional: true, explica: 'Imprime uma torre com uma temperatura em cada andar. O andar mais bonito e firme mostra a temperatura certa para o seu rolo.' },
        { aba: 'Ao terminar', campo: 'Salvar o perfil', onde: 'Ícone de disquete no topo das configurações do filamento', valor: 'salvo', explica: 'Sem salvar, os ajustes se perdem quando você troca de projeto.' },
      ],
    }],
    porque: x.porque,
    duvidas: [
      { pergunta: 'O que diz a tabela do fabricante?', resposta: `${x.linhas}: bico de ${bico}, base de ${mesa} e velocidade de até ${x.velocidade} mm/s.` },
      ...x.duvidas,
    ],
    prints: [{ imagem: 'dicas/sol3d-tabela.jpg', legenda: 'Tabela impressa na caixa dos filamentos Sol3D' }],
    aviso: 'As faixas são do fabricante (tabela na caixa da Sol3D). A temperatura inicial do bico é o meio da faixa, ainda não testada por nós com este rolo.',
    convite: x.convite,
  }
}

export const DICAS: Dica[] = [
  // ===== Primeira camada =====
  {
    id: 'peca-nao-gruda',
    titulo: 'Peça não gruda na mesa',
    tipo: 'Primeira camada',
    sintoma: 'A primeira camada solta, arrasta ou vira um bolo no bico.',
    quando: 'Logo no começo da impressão, antes de perder tempo e filamento.',
    intro: 'A primeira camada solta, arrasta ou vira um bolo no bico? Quase sempre a causa é simples: mesa suja, mesa fria, primeira camada rápida demais ou bico na altura errada. Veja o que conferir, para que serve cada ajuste e qual valor usar.',
    abas: [
      { nome: 'Na bancada', onde: 'Na mesa da impressora, antes de imprimir', intro: 'Antes de mexer no fatiador, limpe a mesa. Gordura dos dedos é a causa mais comum de peça que não gruda.' },
      { nome: 'Placa', onde: 'Seletor Tipo de Placa, ao lado da impressora', intro: 'O fatiador escolhe a temperatura da mesa pela placa marcada aqui.' },
      { nome: 'Filamento', onde: 'Configurações do filamento › aba Filamento', intro: 'Dados do rolo e temperaturas. Os valores de partida vêm da etiqueta.' },
      { nome: 'Velocidade', onde: 'Processo › Velocidade', intro: 'A velocidade de cada parte da impressão.' },
      { nome: 'Na impressora', onde: 'Tela ou menu da impressora', intro: 'O que conferir na própria impressora.' },
    ],
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { aba: 'Na bancada', campo: 'Limpar a mesa', onde: 'Na bancada: água com detergente, secar bem; álcool isopropílico entre uma impressão e outra', valor: 'sem gordura', explica: 'Gordura dos dedos cria uma película que impede o plástico de grudar. Água com detergente tira a gordura; o álcool isopropílico mantém a mesa limpa no dia a dia.' },
        { aba: 'Placa', campo: 'Tipo de mesa no fatiador', onde: 'Seletor Tipo de Placa, ao lado da impressora', valor: 'igual à mesa instalada', explica: 'Cada placa pede uma temperatura. Se o fatiador acha que é outra placa, ele aquece a mesa errado.' },
        { aba: 'Filamento', campo: 'Temperatura da mesa', onde: 'Filamento › Temperatura da mesa', valor: 'a do rolo (PLA 55–65 °C)', explica: 'Mesa morna faz o plástico grudar e segura a peça enquanto ela esfria. Use a faixa escrita no rolo.' },
        { aba: 'Velocidade', campo: 'Velocidade da 1ª camada', onde: 'Processo › Velocidade › Velocidade da primeira camada', valor: 'mais baixa', explica: 'Mais devagar, a linha tem tempo de achatar e grudar na mesa antes de o bico seguir.' },
        { aba: 'Na impressora', campo: 'Calibrar a altura do bico', onde: 'Na impressora: nivelamento automático ou Z-offset', valor: 'linha achatada, sem raspar', explica: 'Bico longe deixa a linha redonda, como um fio, e ela solta. Bico perto raspa a mesa. O certo é uma linha achatada e lisa.' },
      ],
    }],
    porque: 'Gordura dos dedos é a causa mais comum. Depois vêm mesa fria, primeira camada rápida demais e bico longe ou perto demais da mesa.',
    duvidas: [
      { pergunta: 'Como sei se o bico está longe ou perto demais?', resposta: 'Longe: a linha sai redonda, como um fio, e solta fácil. Perto: a linha sai transparente, raspando, com sobras nas bordas. O certo é uma linha achatada e lisa.' },
      { pergunta: 'Posso usar cola bastão ou spray?', resposta: 'Pode, como ajuda em mesas lisas ou com PETG, que gruda até demais. Na mesa texturizada (PEI) geralmente não precisa.' },
    ],
    aviso: 'Os valores são ponto de partida. Use o que o fabricante do filamento indica no rolo.',
    convite: 'Cada impressão que solta da mesa é filamento e hora de máquina jogados fora. Veja quanto custa uma peça de verdade, com a taxa de falhas na conta.',
  },
  {
    id: 'peca-soltou-confira-o-filamento',
    titulo: 'Sua peça soltou da mesa? Confira o filamento no fatiador',
    tipo: 'Primeira camada',
    sintoma: 'A peça solta no meio da impressão, mesmo com a mesa limpa e a impressora calibrada.',
    quando: 'Antes de fatiar qualquer impressão, principalmente multicor e com rolos trocados no AMS ou ACE.',
    intro: 'A peça soltou no meio da impressão, mesmo com a mesa limpa e a impressora calibrada? Confira se o fatiador sabe qual filamento está em cada slot. Material trocado muda a temperatura, e peça pequena solta primeiro. Veja o que conferir antes de imprimir.',
    abas: [
      { nome: 'Lista de filamentos', onde: 'À esquerda no fatiador, filamentos do projeto', intro: 'É daqui que o fatiador tira a temperatura de cada cor.' },
      { nome: 'Na impressora', onde: 'Tela da impressora ou app, em cada slot do AMS ou ACE', intro: 'A impressora também guarda o material de cada slot, e ele pode estar diferente do fatiador.' },
      { nome: 'Ao fatiar', onde: 'Botão Fatiar', intro: 'O fatiador avisa quando algo não bate. O aviso é a pista.' },
      { nome: 'Outros', onde: 'Processo › Outros', intro: 'Peça pequena e fina tem pouca área encostada na mesa. A borda aumenta essa área.' },
    ],
    caso: {
      aconteceu: 'Fui imprimir um emblema pequeno e fino, em 3 cores. No meio da impressão, a peça soltou da mesa. A mesa estava limpa e a impressora calibrada.',
      pista: 'O Anycubic Slicer Next mostrou o aviso "Selected nozzle temperatures are incompatible" (temperaturas de bico incompatíveis). Fechei sem ler.',
      causa: 'Um dos slots estava marcado como PETG, mas o rolo era PLA. Com isso, o fatiador usou temperaturas de dois materiais diferentes na mesma peça. Peça pequena e fina tem pouca área encostada na mesa, então qualquer desacerto na primeira camada já faz ela soltar.',
      resumo: 'O fatiador só acerta a temperatura se souber qual material você colocou.',
    },
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { aba: 'Lista de filamentos', campo: 'Material de cada slot no fatiador', onde: 'Lista de filamentos do projeto, à esquerda: compare com o que está escrito em cada rolo', valor: 'igual ao rolo', explica: 'Cada slot precisa estar com o mesmo material do rolo. PETG marcado num rolo de PLA muda a temperatura do bico e da mesa.' },
        { aba: 'Na impressora', campo: 'Cadastro do slot na impressora', onde: 'Na tela da impressora ou no app, em cada slot do AMS ou ACE: pode estar diferente do fatiador', valor: 'igual ao rolo', explica: 'Quando a impressora sincroniza com o fatiador, ela pode trazer o material errado de volta. Confira nos dois lugares.' },
        { aba: 'Ao fatiar', campo: 'Fatiar de novo', onde: 'Fatie e leia os avisos que aparecerem', valor: 'sem aviso', explica: 'Depois de corrigir os materiais, fatie de novo para o fatiador recalcular as temperaturas.' },
        { aba: 'Ao fatiar', campo: 'Aviso amarelo', onde: 'Leia antes de fechar: quase sempre é algo sério', valor: 'lido', explica: 'Um aviso como "temperaturas de bico incompatíveis" quer dizer que há materiais diferentes na mesma peça. Leia antes de fechar.' },
        { aba: 'Outros', campo: 'Borda (brim) em peça pequena e fina', onde: 'Processo › Outros › Tipo de borda e Largura da borda', valor: '3 a 5 mm', explica: 'A borda é uma aba fina em volta da peça que aumenta a área grudada na mesa. Depois sai com a mão.' },
      ],
    }],
    porque: 'Cada material tem a sua faixa de temperatura de bico e de mesa. O fatiador monta a impressão com o material que está marcado no slot, não com o que está no rolo. Se os dois não batem, a temperatura sai errada para aquele filamento, e a primeira camada é a primeira a sentir.',
    duvidas: [
      { pergunta: 'O que o aviso de temperaturas incompatíveis quer dizer?', resposta: 'Que a temperatura de bico de cada filamento precisa caber na faixa recomendada dos outros filamentos da mesma peça. Se não cabe, o fatiador avisa que pode entupir o bico ou até danificar a impressora. Quando aparecer, confira primeiro se algum slot está com o material errado.' },
      { pergunta: 'Como saber qual material está no rolo?', resposta: 'Está escrito na etiqueta do carretel. Se o rolo veio sem etiqueta, anote o material numa fita no próprio carretel assim que abrir.' },
      { pergunta: 'Por que o slot da impressora pode estar diferente do fatiador?', resposta: 'São dois cadastros: um no fatiador, outro na impressora (AMS ou ACE). Quando você troca o rolo e não atualiza os dois, eles ficam diferentes. Alguns rolos com etiqueta eletrônica atualizam sozinhos; os outros, não.' },
      { pergunta: 'Por que peça pequena solta mais fácil?', resposta: 'Tem pouca área encostada na mesa. Qualquer erro pequeno na primeira camada, como temperatura errada ou bico um pouco alto, já é suficiente para ela soltar. A borda (brim) aumenta a área grudada.' },
      { pergunta: 'Posso misturar PLA e PETG na mesma peça de propósito?', resposta: 'Depende da impressora. Na Kobra X, a Anycubic lista como mistura suportada só PLA + TPU, PLA + PVA e TPU + TPU; PLA + PETG não está na lista. Em outras máquinas é um uso avançado (por exemplo, PETG como interface de suporte em peça de PLA). Para logo e emblema comuns, use o mesmo material em todas as cores.' },
      { pergunta: 'A cor errada só entrava na camada 5, mas soltou outra cor. Por quê?', resposta: 'O bico troca de temperatura a cada troca de filamento, então a cor de PLA é impressa na temperatura de PLA. A mesa é uma só para a peça toda: alguns fatiadores aquecem a mesa para o material mais quente da lista, mesmo que ele não encoste na mesa. Com PETG na lista, a mesa pode ter ido para a temperatura de PETG, quente demais para a base de PLA. Para confirmar, olhe a temperatura da mesa na tela da impressora logo no começo da impressão.' },
    ],
    prints: [
      { imagem: 'dicas/aviso-temperaturas-incompativeis.png', legenda: 'O aviso que apareceu ao fatiar com um slot marcado como PETG e o rolo de PLA' },
      { imagem: 'dicas/slot-certo-temperaturas.png', legenda: 'Do jeito certo: os 4 slots como PLA, bico a 220 °C e mesa a 60 °C na Placa PEI Texturizada' },
    ],
    aviso: 'Antes de fatiar, olhe a lista de filamentos e compare com os rolos. Leva 10 segundos e evita perder a impressão.',
    convite: 'Peça que solta no meio é filamento e hora de máquina perdidos. Coloque a taxa de falhas no custo e veja quanto isso pesa no preço.',
  },
  {
    id: 'cantos-levantando',
    titulo: 'Cantos levantando (warping)',
    atualizada: '2026-12-27',
    tipo: 'Primeira camada',
    sintoma: 'As pontas da peça descolam e entortam para cima.',
    quando: 'Peças grandes, compridas ou com cantos retos, principalmente em PETG, ABS e ASA.',
    intro: 'As pontas da peça descolam e entortam para cima? É o warping: o plástico encolhe ao esfriar e puxa os cantos. Veja como segurar a peça na mesa, evitar que a base esfrie rápido e qual valor usar em cada ajuste.',
    abas: [
      { nome: 'Outros', onde: 'Processo › Outros', intro: 'A borda aumenta a área que segura os cantos na mesa.' },
      { nome: 'Filamento', onde: 'Configurações do filamento › aba Filamento', intro: 'Mesa quente mantém a base morna e ela encolhe menos.' },
      { nome: 'Resfriamento', onde: 'Configurações do filamento › aba Resfriamento', intro: 'Pouco vento no começo deixa a base esfriar devagar.' },
      { nome: 'Na bancada', onde: 'Em volta da impressora', intro: 'Vento esfria um lado da peça mais que o outro, e ela entorta.' },
    ],
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { aba: 'Outros', campo: 'Borda (brim)', onde: 'Processo › Outros › Tipo de borda', valor: 'Somente borda externa', explica: 'Uma aba fina em volta da peça, grudada na mesa. Ela segura os cantos, que são os primeiros a levantar.' },
        { aba: 'Outros', campo: 'Largura da borda', onde: 'Processo › Outros › Largura da borda', valor: '5 a 8 mm', explica: 'Quanto mais larga, mais ela segura. Peça grande pede borda maior.' },
        { aba: 'Filamento', campo: 'Temperatura da mesa', onde: 'Filamento › Temperatura da mesa', valor: 'no máximo do rolo', explica: 'Mesa mais quente mantém a base morna e o plástico encolhe menos.' },
        { aba: 'Resfriamento', campo: 'Ventilador nas primeiras camadas', onde: 'Filamento › Resfriamento › Sem resfriamento para as primeiras', valor: '2 a 3 camadas', explica: 'Sem ventoinha nas primeiras camadas, a base esfria devagar e continua grudada.' },
        { aba: 'Na bancada', campo: 'Sem vento', onde: 'Na bancada: longe de janela, ventilador e ar-condicionado; em ABS e ASA, tampa fechada se tiver', valor: 'ambiente parado', explica: 'Corrente de ar esfria um lado mais rápido e puxa a peça. Tampa fechada ajuda muito em ABS e ASA. Em PLA, deixe aberta: calor demais amolece o filamento antes do bico e pode entupir.' },
      ],
    }],
    porque: 'O plástico encolhe ao esfriar. Se a borda esfria mais rápido que o meio, ela puxa a ponta para cima. A borda (brim) aumenta a área grudada e segura os cantos.',
    duvidas: [
      { pergunta: 'A borda (brim) estraga a peça?', resposta: 'Não. Ela sai com a unha ou um estilete. Use "Somente borda externa" para não ficar borda dentro de furos.' },
      { pergunta: 'E se a peça for muito grande?', resposta: 'Arredonde os cantos no desenho, se puder. Canto vivo concentra a força que levanta.' },
    ],
    convite: 'Peça grande que empena no meio custa caro. Calcule o custo antes de imprimir e coloque as falhas no preço.',
  },
  {
    id: 'pe-de-elefante',
    titulo: 'Base mais larga que o resto (pé de elefante)',
    tipo: 'Primeira camada',
    sintoma: 'As primeiras camadas saem "esparramadas" e a peça não encaixa embaixo.',
    quando: 'Peças que precisam encaixar ou ter medida certa na base.',
    intro: 'As primeiras camadas saem esparramadas e a peça não encaixa embaixo? É o pé de elefante: o calor da mesa e o peso das camadas de cima achatam a base. Veja o ajuste do fatiador que compensa isso e o que conferir na impressora.',
    abas: [
      { nome: 'Qualidade', onde: 'Processo › Qualidade › Precisão', intro: 'O fatiador encolhe um pouco a base para compensar o esparramado.' },
      { nome: 'Filamento', onde: 'Configurações do filamento › aba Filamento', intro: 'Mesa menos quente deixa a base firmar mais rápido.' },
      { nome: 'Na impressora', onde: 'Tela ou menu da impressora', intro: 'Bico baixo demais esmaga a primeira camada.' },
    ],
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { aba: 'Qualidade', campo: 'Compensação de pé de elefante', onde: 'Processo › Qualidade › Precisão', valor: '0,1 a 0,2 mm', explica: 'Encolhe a primeira camada para dentro, na medida do esparramado. A base volta a ter a medida do desenho.' },
        { aba: 'Filamento', campo: 'Temperatura da mesa', onde: 'Filamento › Temperatura da mesa', valor: 'baixar 5 °C', opcional: true, explica: 'Mesa muito quente deixa a base mole por mais tempo, e ela abre com o peso de cima. Baixe só se a peça continuar grudando bem.' },
        { aba: 'Na impressora', campo: 'Altura do bico', onde: 'Na impressora: Z-offset', valor: 'conferir se não está baixo demais', opcional: true, explica: 'Com o bico baixo demais, a primeira linha sai esmagada e larga. A linha certa sai achatada, sem raspar.' },
      ],
    }],
    porque: 'A primeira camada é esmagada de propósito para grudar, e o peso das camadas de cima ainda espalha um pouco o plástico mole.',
    duvidas: [{ pergunta: 'Posso só lixar depois?', resposta: 'Pode, ou chanfrar a borda de baixo no desenho (0,5 mm). Mas a compensação resolve sem trabalho extra.' }],
  },

  {
    id: 'placa-e-temperatura-da-mesa',
    titulo: 'Placa de impressão e temperatura da mesa por filamento',
    tituloBusca: 'Temperatura da mesa: PLA, PETG, ABS e TPU em cada placa',
    atualizada: '2026-12-27',
    intro: 'Qual a temperatura da mesa para PLA, PETG, ABS e TPU? Depende da placa: fria, PEI lisa ou PEI texturizada. Veja a tabela e o que conferir.',
    tabela: {
      titulo: 'Temperatura da mesa por filamento e placa',
      colunas: ['Filamento', 'Placa Fria', 'PEI Lisa', 'PEI Texturizada', 'Bico'],
      linhas: [
        ['PLA', '35–45 °C', '45–65 °C', '45–65 °C', '190–230 °C'],
        ['PETG', 'depende da marca', '60–80 °C, com cola', '60–80 °C', '230–260 °C'],
        ['ABS e ASA', 'não usar', '90–110 °C', '90–110 °C', '240–270 °C'],
        ['TPU', 'evitar', '35–45 °C, com cola', '35–45 °C', '200–240 °C'],
      ],
    },
    tipo: 'Primeira camada',
    sintoma: 'Trocou a placa e as peças começaram a soltar, empenar ou sair com a base deformada.',
    quando: 'Sempre que trocar a placa da impressora ou o tipo de filamento. Escolha o filamento abaixo e confira cada item antes de imprimir.',
    rotuloVariacao: 'Filamento',
    ferramenta: ORCA,
    variacoes: [
      {
        fatiador: 'PLA',
        titulo: 'Temperatura da mesa para PLA',
        intro: 'O PLA é o mais fácil: funciona em quase todas as placas, com mesa morna. O erro mais comum é trocar a placa na máquina e deixar a antiga escolhida no fatiador.',
        ajustes: [
          { campo: 'Tipo de placa no fatiador', onde: 'Seletor Tipo de Placa, ao lado da impressora: tem que ser a placa que está na máquina', valor: 'igual à instalada' },
          { campo: 'Temperatura do bico', onde: 'Filamento › Temperatura do bico (vale a do rolo, se for diferente)', valor: '190–230 °C (padrão 210)' },
          { campo: 'Mesa na Placa PEI Texturizada', onde: 'Filamento › Temperatura da mesa › Placa PEI Texturizada', valor: '45–65 °C (padrão 60)' },
          { campo: 'Mesa na Placa PEI Lisa', onde: 'Filamento › Temperatura da mesa › Placa PEI Lisa / Placa de Alta Temperatura', valor: '45–65 °C (padrão 55)' },
          { campo: 'Mesa na Placa Fria', onde: 'Filamento › Temperatura da mesa › Placa Fria. Na Placa Fria da Anycubic, 45 °C', valor: '35–45 °C (padrão 45)' },
          { campo: 'Mesa no vidro', onde: 'Filamento › Temperatura da mesa (vidro não tem opção própria; use a do tipo mais parecido)', valor: '55–65 °C (padrão 60)' },
          { campo: 'Placa de Engenharia', onde: 'A Bambu não recomenda essa placa para PLA', valor: 'evitar' },
          { campo: 'Ventoinha nas primeiras camadas', onde: 'Filamento › Resfriamento › Sem resfriamento para as primeiras', valor: '3 camadas' },
        ],
      },
      {
        fatiador: 'PETG',
        titulo: 'Temperatura da mesa para PETG',
        intro: 'O PETG gruda muito, às vezes até demais. A PEI Texturizada é a melhor escolha. Em placa lisa ou vidro, passe cola bastão para a peça sair sem arrancar a superfície.',
        ajustes: [
          { campo: 'Tipo de placa no fatiador', onde: 'Seletor Tipo de Placa, ao lado da impressora: tem que ser a placa que está na máquina', valor: 'igual à instalada' },
          { campo: 'Temperatura do bico', onde: 'Filamento › Temperatura do bico (vale a do rolo, se for diferente)', valor: '230–260 °C (padrão 245)' },
          { campo: 'Mesa na Placa PEI Texturizada', onde: 'Filamento › Temperatura da mesa › Placa PEI Texturizada. Melhor placa para PETG', valor: '60–80 °C (padrão 70)' },
          { campo: 'Mesa na Placa PEI Lisa', onde: 'Filamento › Temperatura da mesa › Placa PEI Lisa. Só com cola bastão (veja Dúvidas comuns)', valor: '60–80 °C (padrão 70)' },
          { campo: 'Mesa na Placa de Engenharia', onde: 'Filamento › Temperatura da mesa › Placa de Engenharia. Com cola bastão', valor: '60–80 °C (padrão 70)' },
          { campo: 'Mesa na Placa Fria', onde: 'Placa Fria da Bambu: não use. A Placa Fria da Anycubic aceita PETG a 70 °C', valor: 'depende da marca' },
          { campo: 'Mesa no vidro', onde: 'Só com cola bastão: PETG pode arrancar lascas do vidro', valor: '70–90 °C (padrão 80)' },
          { campo: 'Cola bastão como separador', onde: 'Camada fina na Placa PEI Lisa, no vidro e na Placa de Engenharia', valor: 'obrigatória' },
          { campo: 'Tirar a peça', onde: 'Espere a placa esfriar até a temperatura do ambiente', valor: 'placa fria' },
        ],
      },
      {
        fatiador: 'ABS e ASA',
        titulo: 'Temperatura da mesa para ABS e ASA',
        intro: 'ABS e ASA encolhem bastante ao esfriar, por isso pedem mesa bem quente e pouco vento. A Placa Fria não serve para eles.',
        ajustes: [
          { campo: 'Tipo de placa no fatiador', onde: 'Seletor Tipo de Placa, ao lado da impressora: tem que ser a placa que está na máquina', valor: 'igual à instalada' },
          { campo: 'Temperatura do bico', onde: 'Filamento › Temperatura do bico (vale a do rolo, se for diferente)', valor: '240–270 °C (padrão 255)' },
          { campo: 'Mesa na Placa PEI Texturizada', onde: 'Filamento › Temperatura da mesa › Placa PEI Texturizada', valor: '90–110 °C (padrão 100)' },
          { campo: 'Mesa na Placa PEI Lisa ou de Engenharia', onde: 'Filamento › Temperatura da mesa. Cola bastão ajuda a segurar e a soltar', valor: '90–110 °C (padrão 100)' },
          { campo: 'Placa Fria', onde: 'Não aguenta a temperatura nem segura a peça', valor: 'não usar' },
          { campo: 'Impressora fechada', onde: 'Tampa ou gabinete fechado, longe de vento; ambiente ventilado por causa do cheiro', valor: 'de preferência' },
          { campo: 'Ventoinha da peça', onde: 'Filamento › Resfriamento. Desligada nas primeiras camadas e bem baixa no resto', valor: '0 a 15%' },
          { campo: 'Borda (brim)', onde: 'Processo › Outros › Tipo de borda', valor: 'Somente borda externa' },
        ],
      },
      {
        fatiador: 'TPU',
        titulo: 'Temperatura da mesa para TPU',
        intro: 'O TPU é flexível e gruda fácil, então a mesa fica quase fria. O cuidado maior é na hora de tirar a peça: quente, ela estica.',
        ajustes: [
          { campo: 'Tipo de placa no fatiador', onde: 'Seletor Tipo de Placa, ao lado da impressora: tem que ser a placa que está na máquina', valor: 'igual à instalada' },
          { campo: 'Temperatura do bico', onde: 'Filamento › Temperatura do bico (vale a do rolo, se for diferente)', valor: '200–240 °C (padrão 225)' },
          { campo: 'Mesa na Placa PEI Texturizada', onde: 'Filamento › Temperatura da mesa › Placa PEI Texturizada. Melhor placa para TPU, sem cola', valor: '35–45 °C (padrão 40)' },
          { campo: 'Mesa na Placa PEI Lisa', onde: 'Filamento › Temperatura da mesa › Placa PEI Lisa. Use cola bastão: o TPU gruda muito', valor: '35–45 °C (padrão 40)' },
          { campo: 'Mesa na Placa de Engenharia', onde: 'Filamento › Temperatura da mesa › Placa de Engenharia. Com cola bastão', valor: '30–35 °C (padrão 35)' },
          { campo: 'Placa Fria', onde: 'A Bambu não recomenda essa placa para TPU', valor: 'evitar' },
          { campo: 'Tirar a peça', onde: 'Espere esfriar e dobre a placa. Puxar quente estica a peça', valor: 'placa fria' },
        ],
      },
    ],
    porque: 'O fatiador não sabe qual placa está na máquina: ele usa a que você escolheu na lista. Cada placa tem a sua temperatura de mesa, então trocar a placa de verdade e esquecer de trocar no fatiador faz a mesa aquecer na temperatura de outra placa.',
    duvidas: [
      { pergunta: 'Troquei a placa e esqueci de trocar no fatiador. O que acontece?', resposta: 'A mesa aquece na temperatura da placa errada. Se a lista ficou em Placa Fria e você colocou a Placa PEI Texturizada, a mesa fica fria demais para ela (no PLA, 45 °C em vez de 60 °C): a peça solta ou os cantos levantam. Se ficou ao contrário, a mesa esquenta demais: a base amolece, sai mais larga (pé de elefante) e a peça pode grudar demais. Antes de imprimir, olhe a lista de placas no fatiador.' },
      { pergunta: 'Para que serve a placa fria (Cool Plate) na impressora 3D?', resposta: 'Para imprimir PLA com a mesa menos quente. É uma placa lisa feita para esse uso, e gasta menos energia. A da Bambu é uma película lisa e não serve para PETG, ABS nem TPU. A da Anycubic é PEI fosco, imprime PLA a 45 °C e aceita PETG a 70 °C. Deixa a base da peça lisa ou levemente fosca.' },
      { pergunta: 'Placa PEI Lisa (Smooth PEI): como é e para que serve?', resposta: 'Placa de aço com uma folha de PEI lisa por cima. Deixa a base da peça lisa e brilhante, boa para peças que precisam encaixar ou ficar bonitas por baixo. Segura muito bem, às vezes bem até demais: PETG e TPU podem arrancar pedaços dela sem cola bastão.' },
      { pergunta: 'Placa PEI Texturizada (Textured PEI): como é e para que serve?', resposta: 'Placa de aço com pó de PEI, áspera ao toque. Passa uma textura fosca para a base da peça, que esconde pequenas falhas. É a mais versátil: PLA, PETG, ABS, ASA e TPU, geralmente sem cola. A peça solta sozinha quando a placa esfria.' },
      { pergunta: 'Placa de Engenharia ou de Alta Temperatura: como é e para que serve?', resposta: 'Placa com revestimento para materiais técnicos e mesa mais quente (PETG, ABS, ASA e outros). Na Bambu, a de Engenharia pede cola bastão e não é recomendada para PLA. Deixa a base lisa e fosca.' },
      { pergunta: 'Vidro: como é e para que serve?', resposta: 'Placa de vidro, muito plana e firme. Deixa a base da peça lisa e brilhante. Para PLA funciona bem a 60 °C. Para PETG, use cola bastão, porque ele pode grudar tanto que arranca lascas do vidro. Espere esfriar para tirar a peça.' },
      { pergunta: 'Por que a cola bastão no PETG em placa lisa?', resposta: 'Na Placa PEI Lisa limpa, o PETG gruda tanto que pode arrancar a superfície da placa ao sair. Uma camada fina de cola bastão funciona como separador: segura durante a impressão e deixa a peça sair depois. A Prusa recomenda não imprimir PETG na placa lisa sem cola.' },
      { pergunta: 'Por que esperar esfriar no PETG e no TPU?', resposta: 'Na Placa PEI Texturizada, a peça solta sozinha quando a placa esfria, porque plástico e placa encolhem de jeitos diferentes. Puxar quente força a placa e, no TPU, estica a peça. Espere a temperatura do ambiente e dobre a placa de leve.' },
      { pergunta: 'Por que ABS e ASA são mais difíceis?', resposta: 'Eles encolhem bastante ao esfriar. Se a peça esfria rápido ou com vento, os cantos levantam e a peça pode rachar entre as camadas. Por isso pedem mesa a uns 100 °C, ventoinha quase desligada e, de preferência, impressora fechada. Soltam cheiro: deixe o ambiente ventilado.' },
      { pergunta: 'A peça está soltando. O que conferir primeiro?', resposta: 'Nesta ordem: tipo de placa no fatiador igual à instalada, placa limpa (sem gordura), temperatura da mesa dentro da faixa, ventoinha desligada nas 3 primeiras camadas e altura do bico (Z-offset). Veja também a dica "Peça não gruda na mesa".' },
      { pergunta: 'A base saiu mais larga (pé de elefante). E agora?', resposta: 'Mesa quente demais ou bico baixo demais. Confira se a placa certa está escolhida no fatiador, baixe 5 °C na mesa e use a compensação de pé de elefante. Veja a dica "Base mais larga que o resto".' },
      { pergunta: 'Os cantos estão levantando (empenamento). O que fazer?', resposta: 'Mesa fria para a placa escolhida, vento ou ventoinha cedo demais. Confira a placa no fatiador, suba a mesa para o padrão da tabela, desligue a ventoinha nas primeiras camadas e use borda (brim). Veja a dica "Cantos levantando (warping)".' },
      { pergunta: 'A peça grudou demais. Como tirar sem estragar a placa?', resposta: 'Espere a placa esfriar por completo e dobre a placa de leve. Se ainda não sair, com a placa fria, pingue álcool isopropílico em volta da base e espere alguns minutos. Não use espátula de metal na Placa PEI Lisa. Da próxima vez, use cola bastão como separador.' },
      { pergunta: 'Como limpar a placa?', resposta: 'No dia a dia, com a placa fria: papel toalha com álcool isopropílico (90% ou mais). Não use álcool de farmácia para a pele, que pode ter óleo. De tempos em tempos, ou quando a aderência cair: água morna com detergente neutro, enxágue e seque com papel limpo. Nunca use acetona na placa texturizada. E não encoste os dedos na área de impressão: a gordura da pele é a causa mais comum de peça soltando.' },
      { pergunta: 'Por que a texturizada pede a primeira camada mais esmagada?', resposta: 'O bico encosta no alto das ondinhas da textura, então sobra espaço embaixo. Com a primeira camada um pouco mais esmagada, o plástico preenche a textura e gruda melhor. Alguns fatiadores já baixam o bico sozinhos quando a Placa PEI Texturizada está escolhida, outro motivo para escolher a placa certa. Se precisar, ajuste o Z-offset em passos de 0,02 mm.' },
      { pergunta: 'Borda (brim) e ventoinha ajudam mesmo?', resposta: 'Ajudam. A borda (brim) é uma faixa fina em volta da peça que aumenta a área grudada e segura os cantos (sai com a unha). Deixar a ventoinha desligada nas 3 primeiras camadas evita que a base esfrie e encolha antes de grudar.' },
    ],
    aviso: 'As faixas vêm das tabelas da Bambu, da Anycubic e da Prusa. O padrão é um ponto de partida: se o rolo do filamento indicar outra temperatura, vale a do rolo. Teste com uma peça pequena antes de uma grande.',
    convite: 'Peça que solta da mesa é filamento, energia e hora de máquina perdidos. Veja quanto custa uma peça de verdade, com a taxa de falhas na conta.',
  },

  // ===== Acabamento =====
  {
    id: 'superficie-lisa-relevo',
    titulo: 'Superfície lisa antes de imprimir relevo em outra cor',
    atualizada: '2026-12-27',
    tipo: 'Acabamento',
    quando: 'Peça com relevo ou texto em outra cor por cima de uma face plana.',
    intro: 'Vai imprimir texto ou relevo em outra cor por cima de uma face plana? Dois ajustes do fatiador deixam a base lisa antes de a cor de cima começar, e o relevo sai limpo. Veja onde ficam e para que serve cada uma.',
    abas: [
      { nome: 'Multimaterial', onde: 'Processo › Objetos › Multimaterial › Avançado', intro: 'Controla como as cores se encontram dentro da peça.' },
      { nome: 'Qualidade', onde: 'Processo › Objetos › Qualidade', intro: 'Acabamento das faces de cima.' },
      { nome: 'Velocidade', onde: 'Processo › Objetos › Velocidade', intro: 'A passada do alisamento tem velocidade própria.' },
    ],
    variacoes: [{
      fatiador: 'Anycubic Slicer Next',
      ajustes: [
        { aba: 'Multimaterial', campo: 'Cascas de interface', onde: 'Processo › Objetos › Multimaterial › Avançado (ou em Global, se não aparecer em Objetos)', valor: 'marcado', explica: 'Faz a superfície entre uma cor e outra sair como uma camada cheia e lisa, e não como preenchimento.' },
        { aba: 'Qualidade', campo: 'Tipo de alisamento', onde: 'Processo › Objetos › Qualidade › Alisamento', valor: 'Todas as superfícies superiores', explica: 'O bico passa de novo por cima da face, quase sem soltar plástico, como um ferro de passar. A face fica lisa para receber o relevo. No Bambu Studio, a mesma opção aparece como Top surfaces.' },
        { aba: 'Qualidade', campo: 'Fluxo do alisamento', onde: 'Processo › Objetos › Qualidade › Alisamento', valor: '10%', explica: 'Quanto plástico sai na passada extra. É pouco de propósito: só o bastante para preencher os riscos. Fluxo demais deixa sobra na face.' },
        { aba: 'Qualidade', campo: 'Espaçamento de linha do alisamento', onde: 'Processo › Objetos › Qualidade › Alisamento', valor: '0,2 mm', explica: 'A distância entre uma passada e outra. Menor alisa mais, mas demora mais.' },
        { aba: 'Velocidade', campo: 'Velocidade do alisamento', onde: 'Processo › Objetos › Velocidade › Velocidade de outras camadas', valor: '60 mm/s', explica: 'A velocidade do bico durante a passada extra.' },
      ],
    }],
    porque: 'As Cascas de interface fecham a camada entre as cores e o Alisamento passa o bico quente por cima da última camada. Assim a face fica uniforme antes do relevo.',
    prints: [
      { imagem: 'dicas/interface-shells.png', legenda: 'Cascas de interface (Interface shells) marcado em Avançado. Print do fatiador em inglês' },
      { imagem: 'dicas/ironing.png', legenda: 'Tipo de alisamento (Ironing type) em Todas as superfícies superiores. Print do fatiador em inglês, de um teste com espaçamento de 0,15 mm' },
    ],
    aviso: 'Fluxo, espaçamento e velocidade são os de uma logo aprovada na Anycubic Kobra X. Em outra impressora, use como ponto de partida. Fatie de novo e confira a última camada na pré-visualização antes de imprimir.',
  },
  {
    id: 'topo-liso-ironing',
    titulo: 'Topo liso com passada de ferro (Alisamento)',
    atualizada: '2026-12-27',
    tipo: 'Acabamento',
    sintoma: 'A face de cima fica com riscos e linhas aparentes.',
    quando: 'Tampas, placas, chaveiros e qualquer peça com face de cima plana e à mostra.',
    intro: 'A face de cima da peça fica com riscos e linhas aparentes? O alisamento faz o bico passar de novo sobre o topo, como um ferro de passar, e deixa a superfície lisa. Veja o que ligar no fatiador e como conferir antes de imprimir.',
    abas: [
      { nome: 'Qualidade', onde: 'Processo › Qualidade', intro: 'Onde se liga o alisamento.' },
      { nome: 'Resistência', onde: 'Processo › Resistência', intro: 'Um topo grosso dá base firme para o alisamento.' },
      { nome: 'Pré-visualização', onde: 'Fatiar › Pré-visualizar', intro: 'Confira o resultado antes de mandar imprimir.' },
    ],
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { aba: 'Qualidade', campo: 'Tipo de alisamento', onde: 'Processo › Qualidade › Alisamento', valor: 'Todas as superfícies superiores', explica: 'Liga a passada extra do bico nas faces de cima, quase sem soltar plástico. Ela preenche os riscos entre as linhas. No Bambu Studio, a mesma opção aparece como Top surfaces.' },
        { aba: 'Resistência', campo: 'Camadas de topo da casca', onde: 'Processo › Resistência › Cascas de topo/base', valor: '5 ou mais', explica: 'Com poucas camadas de topo, o alisamento afunda nos buracos do preenchimento. Mais camadas deixam o topo cheio e firme.' },
        { aba: 'Pré-visualização', campo: 'Conferir na pré-visualização', onde: 'Fatiar › Pré-visualizar, última camada', valor: 'passada extra no topo', explica: 'Na última camada aparece uma passada a mais sobre o topo. Se não aparecer, o alisamento não está ligado.' },
      ],
    }],
    porque: 'O bico passa de novo sobre a última camada, quase sem soltar plástico, e alisa as linhas. Mais camadas de topo deixam a base firme para essa passada.',
    duvidas: [
      { pergunta: 'Qual a diferença entre as opções de alisamento?', resposta: 'Todas as superfícies superiores alisa todas as faces de cima, inclusive degraus no meio da peça. Apenas superfície superior mais alta alisa só o topo mais alto e gasta menos tempo. Todas as camadas sólidas passa também nas camadas cheias de dentro, que ninguém vê, e demora bem mais.' },
      { pergunta: 'Funciona em face curva?', resposta: 'Não. Só em face plana. Em face inclinada pode até piorar.' },
    ],
    aviso: 'Aumenta o tempo de impressão. Use só nas peças em que o topo aparece.',
  },
  {
    id: 'curvar-logo-impressa',
    titulo: 'Curvar logo impressa para colar em superfície redonda',
    atualizada: '2026-12-27',
    intro: 'A logo plana não assenta no copo, na garrafa ou no cano? Imprima plana e curve depois, com água quente ou soprador, sem gastar suporte.',
    tipo: 'Acabamento',
    sintoma: 'A logo plana não assenta no copo, garrafa ou cano, e imprimir já curvada gasta muito suporte.',
    quando: 'Logo, placa ou etiqueta para colar em caneca, garrafa, cano, pote ou qualquer superfície cilíndrica.',
    rotuloVariacao: 'Método',
    ferramenta: BANCADA,
    variacoes: [
      {
        fatiador: 'Água quente (mais seguro)',
        titulo: 'Como curvar com água quente',
        intro: 'Comece por este. A água aquece a peça por igual e não passa de 100 °C, então é mais difícil estragar a logo.',
        ajustes: [
          { campo: 'Espessura da base', onde: 'No desenho: base fina curva sem rachar; o relevo da logo fica por cima', valor: '0,8–1,2 mm' },
          { campo: 'Preenchimento', onde: 'Processo › Resistência › Densidade do preenchimento esparso. Vazado marca por fora ao curvar', valor: '100%' },
          { campo: 'Imprimir deitada', onde: 'Base na mesa, face da logo para cima', valor: 'sem suporte' },
          { campo: 'Molde', onde: 'Garrafa, cano ou pote com o diâmetro de onde a logo vai ficar (ou a própria peça)', valor: 'mesmo diâmetro' },
          { campo: 'Água quente', onde: 'Chaleira ou panela. O PLA amolece a partir de uns 60 °C', valor: '70–80 °C' },
          { campo: 'Mergulhar', onde: 'Segure com pinça, sem soltar', valor: '10 a 20 s' },
          { campo: 'Moldar', onde: 'Encoste no molde e pressione pelas bordas com um pano; prenda com elástico ou fita', valor: 'até esfriar' },
          { campo: 'Fixar o formato', onde: 'Água fria por cima ou espere esfriar no molde', valor: '1 a 2 min' },
          { campo: 'Secar', onde: 'Papel toalha; espere secar bem antes de colar', valor: 'seca' },
          { campo: 'Limpar as superfícies', onde: 'Álcool isopropílico no verso da logo e no lugar onde vai colar', valor: 'sem gordura' },
          { campo: 'Colar', onde: 'Epóxi de duas partes (preenche folgas) ou fita dupla face de espuma (tipo VHB)', valor: 'epóxi ou fita' },
          { campo: 'Segurar até curar', onde: 'Elástico ou fita em volta, pelo tempo que a cola pede', valor: 'tempo da cola' },
        ],
      },
      {
        fatiador: 'Soprador térmico',
        titulo: 'Como curvar com soprador térmico',
        intro: 'Bom quando a peça não pode molhar ou a curva é só num pedaço. Exige mais cuidado: o soprador passa de 300 °C e amassa o relevo se ficar parado.',
        ajustes: [
          { campo: 'Espessura da base', onde: 'No desenho: base fina curva sem rachar; o relevo da logo fica por cima', valor: '0,8–1,2 mm' },
          { campo: 'Preenchimento', onde: 'Processo › Resistência › Densidade do preenchimento esparso. Vazado marca por fora ao curvar', valor: '100%' },
          { campo: 'Imprimir deitada', onde: 'Base na mesa, face da logo para cima', valor: 'sem suporte' },
          { campo: 'Molde', onde: 'Garrafa, cano ou pote com o diâmetro de onde a logo vai ficar (ou a própria peça)', valor: 'mesmo diâmetro' },
          { campo: 'Potência do soprador', onde: 'Comece no mínimo. Secador de cabelo no máximo também serve para PLA fino', valor: 'mínima' },
          { campo: 'Distância e movimento', onde: 'Esquente pelo verso, nunca parado no mesmo ponto', valor: '~15 cm' },
          { campo: 'Moldar', onde: 'Quando a peça ficar flexível, encoste no molde com luva e prenda com elástico', valor: 'até esfriar' },
          { campo: 'Limpar as superfícies', onde: 'Álcool isopropílico no verso da logo e no lugar onde vai colar', valor: 'sem gordura' },
          { campo: 'Colar', onde: 'Epóxi de duas partes (preenche folgas) ou fita dupla face de espuma (tipo VHB)', valor: 'epóxi ou fita' },
          { campo: 'Segurar até curar', onde: 'Elástico ou fita em volta, pelo tempo que a cola pede', valor: 'tempo da cola' },
        ],
      },
    ],
    porque: 'O PLA fica mole e dobrável um pouco acima de 60 °C e endurece de novo ao esfriar, mantendo a forma nova. Imprimir plano e curvar depois é rápido e não gasta suporte. A água aquece a peça por igual e não passa de 100 °C, por isso é mais segura que o soprador, que pode derreter detalhes finos.',
    duvidas: [
      { pergunta: 'Por que não imprimir a logo já curvada?', resposta: 'Deitada na mesa, a curva fica no ar e precisa de muito suporte, que gasta filamento, tempo e marca a peça. Curvar depois evita tudo isso.' },
      { pergunta: 'Dá para imprimir curvada sem suporte?', resposta: 'Às vezes. Se você imprimir a logo em pé, com a curva "deitada" no plano da mesa (como um pedaço da parede de um copo), ela sai sem suporte. A desvantagem: a face da logo fica com linhas de camada e não dá para trocar de cor por altura, como numa logo multicor comum.' },
      { pergunta: 'Que temperatura de água usar?', resposta: 'Entre 70 e 80 °C basta para PLA: a Bambu indica cerca de 60 °C como o ponto em que o PLA Basic começa a amolecer. Água fervendo também funciona, mas amolece rápido demais e pode amassar relevos finos.' },
      { pergunta: 'E se a logo for de PETG ou ABS?', resposta: 'Eles amolecem em temperatura mais alta que o PLA. Água muito quente pode não bastar; use o soprador com cuidado. Se ainda puder escolher, imprima a logo em PLA.' },
      { pergunta: 'Logo multicor curva do mesmo jeito?', resposta: 'Sim, é uma peça só. Pressione pelas bordas e pelo verso, com pano, para não amassar o relevo das cores.' },
      { pergunta: 'O relevo ou a base trincou. O que fiz de errado?', resposta: 'Peça fria demais, curva rápida demais ou base grossa. Aqueça mais uns segundos, curve devagar e, se o diâmetro for pequeno, deixe a base mais fina.' },
      { pergunta: 'Curvou, mas voltou um pouco ao esfriar.', resposta: 'É normal. Use um molde um pouco menor que o diâmetro final ou segure no molde até esfriar por completo.' },
      { pergunta: 'Preciso secar a peça depois da água?', resposta: 'Sim. Seque bem antes de colar, porque cola não pega em superfície úmida. O PLA também absorve um pouco de umidade: não deixe de molho.' },
      { pergunta: 'Qual cola usar?', resposta: 'Epóxi de duas partes é a melhor em superfície curva, porque preenche pequenas folgas. Cola instantânea em gel só se o encaixe estiver perfeito. Fita dupla face de espuma (tipo VHB) segura bem em cilindro e permite tirar depois. Em peça que vai ser lavada, prefira epóxi.' },
      { pergunta: 'Tem jeito sem calor?', resposta: 'Imprima a logo em TPU, que é flexível: ela curva sozinha no cilindro. Outra saída é curvar no desenho, no Blender (modificador Simple Deform › Bend), e imprimir em pé como explicado acima.' },
    ],
    aviso: 'Água a 80 °C queima e o soprador passa de 300 °C: use pinça ou luva, não aponte o soprador para a mão e não deixe parado no mesmo ponto. Teste antes com uma logo de sobra.',
    convite: 'Logo personalizada é um bom produto para vender. Calcule o custo com filamento, energia e o seu tempo de acabamento na conta.',
  },

  {
    id: 'logo-com-detalhe-fino',
    titulo: 'Logo multicor com letras e traços finos bem definidos',
    atualizada: '2026-12-27',
    tipo: 'Acabamento',
    sintoma: 'Letras e traços finos saem falhados, borrados ou somem no fatiamento.',
    quando: 'Emblemas, chaveiros e placas com letras pequenas e traços finos em outra cor.',
    intro: 'Logo multicor com letras pequenas e traços finos que somem ou saem borrados? Linha mais fina e camada mais baixa deixam o bico desenhar detalhes menores. Veja o que mudar no fatiador, para que serve cada ajuste e como conferir antes de imprimir.',
    abas: [
      { nome: 'Qualidade', onde: 'Processo › Qualidade', intro: 'Quase tudo desta dica está aqui: altura da camada, largura da linha e paredes.' },
      { nome: 'Pré-visualização', onde: 'Fatiar › Pré-visualizar', intro: 'Detalhe fino demais some no fatiamento. Confira antes de imprimir.' },
    ],
    caso: {
      aconteceu: 'Imprimi um emblema de 3 cores, com uma âncora e letras finas em amarelo por cima do vermelho e do preto.',
      causa: 'Com a configuração padrão, traço fino vira linha grossa ou some. Ajustando camada, largura de linha e gerador de paredes, os contornos da âncora e das letras saíram bem definidos.',
      resumo: 'Detalhe fino pede camada fina, linha estreita na parede de fora e o gerador Arachne.',
    },
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { aba: 'Qualidade', campo: 'Altura de camada', onde: 'Processo › Qualidade › Altura da camada', valor: '0,12 mm', explica: 'Camada mais baixa desenha melhor as curvas e os detalhes pequenos. A impressão demora mais.' },
        { aba: 'Qualidade', campo: 'Largura da parede externa', onde: 'Processo › Qualidade › Largura da Linha › Parede externa', valor: '0,3 mm', explica: 'Linha mais fina contorna letras pequenas com mais precisão. Traço mais fino que a linha não sai.' },
        { aba: 'Qualidade', campo: 'Largura padrão e 1ª camada', onde: 'Processo › Qualidade › Largura da Linha › Padrão e Primeira camada', valor: '0,3 mm', explica: 'Deixa as outras linhas com a mesma largura, para os detalhes da primeira camada também aparecerem.' },
        { aba: 'Qualidade', campo: 'Gerador de paredes', onde: 'Processo › Qualidade › Gerador de paredes', valor: 'Arachne', explica: 'O Arachne varia a largura da linha para caber em traços finos, em vez de deixar buraco ou apagar o traço.' },
        { aba: 'Qualidade', campo: 'Alisamento', onde: 'Processo › Qualidade › Alisamento', valor: 'Todas as superfícies superiores', opcional: true, explica: 'Passada extra do bico sobre o topo, que deixa a face lisa.' },
        { aba: 'Qualidade', campo: 'Evitar atravessar paredes', onde: 'Processo › Qualidade › Paredes e superfícies', valor: 'marcado', explica: 'O bico contorna em vez de passar por cima das letras, e deixa menos fio e borrão.' },
        { aba: 'Pré-visualização', campo: 'Conferir na pré-visualização', onde: 'Fatiar › Pré-visualizar: suba até as camadas da logo e veja se nenhuma letra sumiu', valor: 'tudo aparece', explica: 'Suba até as camadas da logo. Letra que sumiu aqui não vai sair na peça.' },
      ],
    }],
    porque: 'Com bico de 0,4 mm, a linha padrão tem uns 0,42 mm: traço mais fino que isso some ou engorda. Linha de 0,3 mm na parede de fora desenha o contorno mais justo, a camada de 0,12 mm deixa as bordas mais nítidas e o Arachne ajusta a largura da linha ao traço, em vez de pular o que é fino.',
    duvidas: [
      { pergunta: 'Por que não usar camada ainda mais fina?', resposta: 'Abaixo de 0,1 mm o tempo cresce muito e o ganho é pequeno com bico de 0,4 mm. 0,12 mm é um bom equilíbrio para logo.' },
      { pergunta: 'O que é o Arachne?', resposta: 'Um jeito de montar as paredes que varia a largura da linha conforme o traço. Em vez de deixar um traço fino sem linha nenhuma, ele imprime uma linha mais estreita no lugar.' },
      { pergunta: 'Letras muito pequenas continuam sumindo. E agora?', resposta: 'Engrosse as letras no desenho (pelo menos 0,8 mm de traço para bico de 0,4 mm) ou use bico de 0,2 mm para peças com muito detalhe.' },
      { pergunta: 'Vale para logo de uma cor só?', resposta: 'Vale para qualquer peça com traço fino. Na logo multicor, combine com as dicas de purga e de fios para a cor de cima sair limpa.' },
    ],
    aviso: 'Valores do emblema testado na Anycubic Kobra X com bico de 0,4 mm. Em outra impressora, use como ponto de partida.',
    convite: 'Logo personalizada vende bem. Calcule o custo com purga, filamento e tempo de máquina antes de dar o preço.',
  },
  {
    id: 'chaveiro-verso-chapado-frente-3d',
    titulo: 'Chaveiro com verso chapado e frente em 3D leve',
    tituloBusca: 'Chaveiro 3D em duas cores: configuração completa no fatiador',
    atualizada: '2027-01-01',
    tipo: 'Acabamento',
    sintoma: 'O nome gravado no verso sai torto, com as letras cedendo, e a frente fica cheia de fios e riscos.',
    quando: 'Chaveiro, medalha ou plaquinha em duas cores, com nome no verso e logo ou nome em relevo na frente, com traços de 1 mm ou mais.',
    intro: 'Quer um chaveiro em duas cores com o nome liso no verso e a frente em relevo? O segredo é não gravar o verso: a letra entra rente, na outra cor. Veja as medidas do desenho e cada ajuste do fatiador, com o valor aprovado na peça impressa e o porquê.',
    tabela: {
      titulo: 'Medidas do chaveiro',
      colunas: ['Parte', 'Medida', 'Por quê'],
      linhas: [
        ['Chaveiro', '50 mm, com cerca de 3 mm de altura total', 'Tamanho da peça testada'],
        ['Base', '2 mm', 'Dá o corpo firme. O resto é só cor'],
        ['Texto do verso', '0,4 mm (2 camadas), rente e espelhado', 'Vira apoio: nada imprime no ar'],
        ['Traço do nome no verso', 'de 1 a 2 mm', 'Cabe mais de uma linha do bico'],
        ['Relevo da frente', '0,6 mm (3 camadas)', 'Dá o efeito 3D sem exagero'],
        ['Detalhe principal da frente', 'até 0,96 mm (5 camadas)', 'Destaca uma parte do desenho sobre as outras'],
      ],
    },
    abas: [
      { nome: 'No desenho', onde: 'No programa em que você cria a peça, antes do fatiador', intro: 'O que mais mudou o resultado foi o desenho. Configuração nenhuma segura uma letra que imprime no ar.' },
      { nome: 'Qualidade', onde: 'Processo › Qualidade', intro: 'Altura da camada, largura das linhas e alisamento. A regra é: linha fina onde aparece, linha larga onde ninguém vê.' },
      { nome: 'Resistência', onde: 'Processo › Resistência', intro: 'A peça é fina e quase tudo já sai cheio. Aqui o que importa é o topo firme para o alisamento.' },
      { nome: 'Velocidade', onde: 'Processo › Velocidade', intro: 'Devagar só na primeira camada (o verso) e no contorno (a frente). O resto pode ir rápido.' },
      { nome: 'Multimaterial', onde: 'Processo › Multimaterial, mais as opções da placa e o botão Volumes de Purga', intro: 'Como as duas cores se encontram e quanto filamento vai embora na troca.' },
      { nome: 'Outros', onde: 'Processo › Outros', intro: 'Só a borda, que aqui fica desligada.' },
      { nome: 'Filamento do relevo (silk)', onde: 'Configurações do filamento do slot com o silk', intro: 'O silk escorre mais que o PLA comum e era ele que enchia a peça de fios. Valores do PLA Silk prata da Sol3D.' },
      { nome: 'Filamento da base (PLA comum)', onde: 'Configurações do filamento do slot com a cor da base', intro: 'Valores do PLA Basic preto da Sol3D, que faz o corpo do chaveiro.' },
    ],
    caso: {
      aconteceu: 'A primeira versão tinha o nome gravado 0,6 mm para dentro no verso, a face que encosta na mesa. As letras saíram tortas, principalmente o "O", e o prata silk encheu a peça de fios.',
      causa: 'Com o nome gravado, o preto passava no ar por cima do vazio das letras, cedia e entortava. Nos fios, o silk escorria nas viagens entre uma letra e outra.',
      resumo: 'Não grave o verso: preencha a letra com a outra cor, rente à base. E deixe o relevo da frente baixo.',
    },
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { aba: 'No desenho', campo: 'Texto do verso rente, na outra cor', onde: 'Encaixado na face de baixo da base, sem sobra e sem buraco', valor: '0,4 mm (2 camadas)', explica: 'A letra preenchida serve de apoio para a base. Nada imprime no ar, então nada cede. Duas camadas bastam para a cor de trás não aparecer.' },
        { aba: 'No desenho', campo: 'Espelhar o texto do verso', onde: 'Espelhe só o texto do verso, na direção da largura', valor: 'espelhado', explica: 'O verso é lido por baixo. Sem espelhar, o nome sai ao contrário quando você vira a peça.', exemplo: 'no fatiador, gire a vista e olhe a peça por baixo: o nome tem que estar legível.' },
        { aba: 'No desenho', campo: 'Traço das letras do verso', onde: 'Engrosse a fonte ou aumente o texto', valor: '1 a 2 mm', explica: 'Com 1 mm ou mais cabe mais de uma linha do bico de 0,4 mm e a letra sai inteira. Se o buraco do "O" ou do "A" fechar, aumente a letra.' },
        { aba: 'No desenho', campo: 'Altura da base', onde: 'Corpo do chaveiro, na primeira cor', valor: '2 mm', explica: 'É o que deixa o chaveiro firme na mão. O texto do verso fica dentro desses 2 mm.' },
        { aba: 'No desenho', campo: 'Relevo da frente', onde: 'Logo ou nome por cima da base, na segunda cor', valor: '0,6 mm; detalhe até 0,96 mm', explica: 'São 3 camadas de relevo, e até 5 no detalhe principal. Quanto menos camadas com duas cores, menos troca, fio, purga e tempo.' },

        { aba: 'Qualidade', campo: 'Altura da camada', onde: 'Processo › Qualidade › Altura da camada', valor: '0,2 mm', explica: 'Com traço de 1 mm ou mais, 0,2 mm desenha bem e usa poucas camadas de duas cores. O alisamento cuida do acabamento.' },
        { aba: 'Qualidade', campo: 'Altura da primeira camada', onde: 'Processo › Qualidade › Altura da camada › Primeira camada', valor: '0,2 mm', explica: 'É a camada que forma a face do verso. Com 0,2 mm, as 2 camadas do texto fecham certo nos 0,4 mm.' },
        { aba: 'Qualidade', campo: 'Largura da linha na primeira camada', onde: 'Processo › Qualidade › Largura da Linha › Primeira camada', valor: '0,42 mm', explica: 'Um pouco mais larga que o bico, gruda melhor na mesa sem borrar a letra do verso.' },
        { aba: 'Qualidade', campo: 'Largura da parede externa', onde: 'Processo › Qualidade › Largura da Linha › Parede externa', valor: '0,3 mm', explica: 'O contorno fino desenha melhor as curvas e os cantos das letras da frente.' },
        { aba: 'Qualidade', campo: 'Largura das linhas de dentro', onde: 'Processo › Qualidade › Largura da Linha › parede interna, preenchimento esparso e preenchimento sólido interno', valor: '0,45 mm', explica: 'Ninguém vê essas linhas. Mais largas, elas enchem a peça com menos voltas e economizam tempo.' },
        { aba: 'Qualidade', campo: 'Largura da linha do topo', onde: 'Processo › Qualidade › Largura da Linha › superfície superior', valor: '0,42 mm', explica: 'O topo aparece. Uma linha um pouco mais estreita que as de dentro deixa a face mais uniforme para o alisamento.' },
        { aba: 'Qualidade', campo: 'Gerador de paredes', onde: 'Processo › Qualidade › Gerador de paredes', valor: 'Arachne', explica: 'Ajusta a largura da linha ao traço da letra, em vez de deixar buraco ou pular o que é fino.' },
        { aba: 'Qualidade', campo: 'Evitar atravessar paredes', onde: 'Processo › Qualidade › Paredes e superfícies', valor: 'marcado', explica: 'O bico desvia em vez de cruzar o vão entre as letras, que é onde o fio aparece.' },
        { aba: 'Qualidade', campo: 'Compensação de pé de elefante', onde: 'Processo › Qualidade › Precisão', valor: '0,1 mm', explica: 'A primeira camada espalha um pouco. Encolher 0,1 mm evita uma cor espremer a outra no verso.' },
        { aba: 'Qualidade', campo: 'Tipo de alisamento', onde: 'Processo › Qualidade › Alisamento', valor: 'Todas as superfícies superiores', explica: 'O bico passa de novo por cima, como um ferro, e tira os riscos. Vale para a base em volta do relevo e para o topo das letras.' },
        { aba: 'Qualidade', campo: 'Espaçamento de linha do alisamento', onde: 'Processo › Qualidade › Alisamento', valor: '0,2 mm', explica: 'A distância entre uma passada e outra. Com 0,15 mm a peça demorava muito mais.' },
        { aba: 'Qualidade', campo: 'Fluxo do alisamento', onde: 'Processo › Qualidade › Alisamento', valor: '10%', explica: 'Só o plástico que falta para preencher os riscos. Fluxo demais deixa sobra na face.' },

        { aba: 'Resistência', campo: 'Voltas da parede', onde: 'Processo › Resistência › Paredes', valor: '3', explica: 'Contorno firme em volta da peça e do furo da argola.' },
        { aba: 'Resistência', campo: 'Camadas de topo da casca', onde: 'Processo › Resistência › Cascas de topo/base', valor: '5', explica: 'Topo cheio dá base firme para o alisamento. Com poucas camadas, o bico afunda no preenchimento.' },
        { aba: 'Resistência', campo: 'Camadas de base da casca', onde: 'Processo › Resistência › Cascas de topo/base', valor: '3', explica: 'Fecha o verso: 2 camadas com o texto e mais 1 inteira por cima.' },
        { aba: 'Resistência', campo: 'Preenchimento', onde: 'Processo › Resistência › Preenchimento', valor: 'Giroide, 15%', explica: 'A peça é fina e quase tudo já é camada cheia. Subir o preenchimento não muda quase nada.' },

        { aba: 'Velocidade', campo: 'Primeira camada', onde: 'Processo › Velocidade › Velocidade da primeira camada (parede e preenchimento)', valor: '20 mm/s', explica: 'Ela é a face do verso. Devagar, a letra sai nítida e gruda na mesa.' },
        { aba: 'Velocidade', campo: 'Parede externa', onde: 'Processo › Velocidade › Velocidade de outras camadas', valor: '60 mm/s', explica: 'O contorno das letras é o que mais aparece na frente, então vai devagar.' },
        { aba: 'Velocidade', campo: 'Perímetros pequenos', onde: 'Processo › Velocidade › Velocidade de outras camadas (Small perimeters)', valor: '30 mm/s', explica: 'São as voltas bem pequenas, como o buraco do "O" e o furo da argola. Mais devagar, saem redondas.' },
        { aba: 'Velocidade', campo: 'Parede interna e topo', onde: 'Processo › Velocidade › Velocidade de outras camadas', valor: '150 mm/s', explica: 'A parede interna fica escondida, e o topo ainda vai receber o alisamento.' },
        { aba: 'Velocidade', campo: 'Preenchimento sólido e esparso', onde: 'Processo › Velocidade › Velocidade de outras camadas', valor: '250 e 300 mm/s', explica: 'É miolo, pode ir rápido. Na prática, quem segura a velocidade é o fluxo máximo do filamento, mais abaixo.', exemplo: 'com fluxo máximo de 13 mm³/s, camada de 0,2 mm e linha de 0,45 mm, a conta dá uns 144 mm/s.' },
        { aba: 'Velocidade', campo: 'Velocidade do alisamento', onde: 'Processo › Velocidade › Velocidade de outras camadas', valor: '60 mm/s', explica: 'A 30 mm/s demorava muito mais. A 60 mm/s o topo foi aprovado.' },
        { aba: 'Velocidade', campo: 'Aceleração', onde: 'Processo › Velocidade › Aceleração', valor: 'parede externa 1000, resto 6000 mm/s²', explica: 'Arrancada suave no contorno diminui a vibração, que aparece como ondas perto dos cantos.' },

        { aba: 'Multimaterial', campo: 'Cascas de interface', onde: 'Processo › Multimaterial › Avançado', valor: 'marcado', explica: 'Fecha uma camada lisa da base embaixo do relevo, em vez de preenchimento.' },
        { aba: 'Multimaterial', campo: 'Ordem das cores na primeira camada', onde: 'Opções da placa, no ícone ao lado dela (First layer filament sequence)', valor: 'base primeiro, letra depois', explica: 'O contorno da base já está pronto quando a cor da letra preenche o espaço, e o nome sai com a borda limpa.' },
        { aba: 'Multimaterial', campo: 'Multiplicador de purga', onde: 'Botão Volumes de Purga, ao lado dos filamentos do projeto', valor: '0,7', explica: 'Gasta menos filamento em cada troca. Se a cor clara sair manchada, aumente só a troca da escura para a clara.' },
        { aba: 'Multimaterial', campo: 'Torre de purga', onde: 'Processo › Multimaterial › Torre de purga (largura e borda da torre)', valor: '20 mm, com borda de 5 mm', explica: 'Torre estreita gasta menos. A borda segura ela na mesa.' },
        { aba: 'Multimaterial', campo: 'Purgar no preenchimento dos objetos', onde: 'Botão direito na peça › Opções de Purga', valor: 'desmarcado', explica: 'Em peça grossa essa opção economiza. Aqui a peça é fina e a cor da purga apareceria.' },

        { aba: 'Outros', campo: 'Borda (brim)', onde: 'Processo › Outros › Tipo de borda', valor: 'sem borda', explica: 'Na placa PEI Texturizada limpa, a 60 °C, a peça grudou sem ela. Sem borda, não sobra rebarba para limpar no contorno.' },

        { aba: 'Filamento do relevo (silk)', campo: 'Silk: temperatura do bico', onde: 'Filamento › Temperatura de impressão › Bico', valor: '215 °C na primeira camada, 210 °C nas outras', explica: 'Estava em 220 °C. Mais frio, o silk escorre menos nas viagens.' },
        { aba: 'Filamento do relevo (silk)', campo: 'Silk: retração', onde: 'Filamento › Sobrescrever configurações › Retração › Comprimento', valor: '1 mm', explica: 'Estava em 0,6 mm. Puxa o filamento de volta antes de o bico viajar. Suba aos poucos: retração longa em silk pode travar o bico.' },
        { aba: 'Filamento do relevo (silk)', campo: 'Silk: fluxo', onde: 'Filamento › Informações básicas (Flow ratio)', valor: '0,95', explica: 'Um pouco menos de plástico evita sobra na borda das letras. Cada rolo pede um valor: o teste de fluxo mostra o seu.' },
        { aba: 'Filamento do relevo (silk)', campo: 'Silk: fluxo volumétrico máximo', onde: 'Filamento › Limitação de fluxo volumétrico', valor: '12 mm³/s', explica: 'O limite de plástico por segundo. Silk empurrado rápido demais perde o brilho.' },
        { aba: 'Filamento do relevo (silk)', campo: 'Silk: ventoinha', onde: 'Resfriamento › Ventilador de resfriamento da peça › limiares mínimo e máximo', valor: '60 a 90%', explica: 'Firma cada camada do relevo antes da próxima.' },
        { aba: 'Filamento do relevo (silk)', campo: 'Silk: tempo mínimo da camada', onde: 'Resfriamento › Ventilador de resfriamento da peça (Layer time)', valor: '10 s', explica: 'Camada de letra é pequena e acaba rápido. O fatiador desacelera para dar tempo de esfriar.' },

        { aba: 'Filamento da base (PLA comum)', campo: 'PLA: temperatura do bico', onde: 'Filamento › Temperatura de impressão › Bico', valor: '215 °C na primeira camada, 210 °C nas outras', explica: 'Um pouco mais quente no começo para grudar, e mais frio depois para não escorrer.' },
        { aba: 'Filamento da base (PLA comum)', campo: 'Temperatura da mesa', onde: 'Filamento › Temperatura da mesa › Placa PEI Texturizada, igual nos dois filamentos', valor: '60 °C', explica: 'Segura a peça sem precisar de borda. O verso sai com a textura da placa.' },
        { aba: 'Filamento da base (PLA comum)', campo: 'PLA: retração', onde: 'Filamento › Sobrescrever configurações › Retração › Comprimento', valor: '1,3 mm', explica: 'O PLA comum aguenta retração maior que o silk.' },
        { aba: 'Filamento da base (PLA comum)', campo: 'PLA: fluxo', onde: 'Filamento › Informações básicas (Flow ratio)', valor: '0,96', explica: 'Evita que a base transborde em cima da letra do verso.' },
        { aba: 'Filamento da base (PLA comum)', campo: 'PLA: fluxo volumétrico máximo', onde: 'Filamento › Limitação de fluxo volumétrico', valor: '13 mm³/s', explica: 'É ele que limita a velocidade real do miolo.' },
        { aba: 'Filamento da base (PLA comum)', campo: 'PLA: ventoinha', onde: 'Resfriamento › Ventilador de resfriamento da peça › limiares mínimo e máximo', valor: '60 a 100%', explica: 'Esfria a base rápido para o topo ficar firme antes do alisamento.' },
      ],
    }],
    porque: 'O verso é a face que encosta na mesa. Se o nome é gravado ali, a camada de cima precisa atravessar o vazio da letra sem apoio, e cede. Preenchendo a letra com a outra cor, a primeira camada vira uma face inteira. Na frente, o relevo baixo dá o efeito 3D com poucas camadas de duas cores, e cada camada a menos corta viagens (fios), troca de cor e tempo.',
    duvidas: [
      { pergunta: 'Por que não gravar o texto no verso?', resposta: 'Porque o fundo da letra fica no ar durante a impressão. O plástico cede e a letra entorta, principalmente nas redondas, como o "O". Com a letra preenchida na outra cor, tudo tem apoio.' },
      { pergunta: 'Por que espelhar o texto?', resposta: 'O verso é impresso virado para a mesa e lido por baixo. Espelhado no desenho, ele aparece certo quando você vira o chaveiro.' },
      { pergunta: 'Vale a pena usar o alisamento?', resposta: 'Nesta peça, valeu. Numa mesa de 10 chaveiros, o fatiador estimou 4h27 com alisamento e cerca de 3h35 sem: uns 5 minutos a mais por peça. Comparei impresso e com alisamento ficou melhor. Se o prazo apertar, é o primeiro que dá para desligar.' },
      { pergunta: 'Por que 1 ou 10 chaveiros gastam a mesma purga?', resposta: 'Porque a troca de cor é por camada, não por peça. Aqui são 3 trocas por mesa. Com 1 chaveiro, ele paga as 3 sozinho. Com 10, elas se dividem por 10.' },
      { pergunta: 'Camada de 0,2 ou 0,12 mm?', resposta: 'Com traço de 1 mm ou mais, use 0,2 mm. Com traço mais fino ou letra muito pequena, use 0,12 mm e siga a dica "Logo multicor com letras e traços finos bem definidos".' },
      { pergunta: 'Quanto tempo e filamento gasta?', resposta: 'Estimativa do fatiador: mesa de 10 chaveiros, 4h27 e 52,4 g; mesa de 2, 51 minutos e 11,4 g. A primeira versão, com relevo mais alto e alisamento lento, levava 6h37 na mesa de 10.' },
      { pergunta: 'Ainda apareceram fios. Por onde começo?', resposta: 'Alguns fiapos bem finos ainda sobram e quase não se veem a olho nu (na foto do artigo eles foram retocados). Uma passada rápida de soprador térmico, sem parar no mesmo ponto, costuma tirar. Se forem muitos, comece pelo filamento úmido e pela temperatura das outras camadas, uma coisa por vez. O passo a passo está na dica "Fios finos na logo multicor, sem ter secadora".' },
    ],
    fotos: [
      { imagem: 'dicas/chaveiro-frente.jpg', legenda: 'Frente: relevo prata sobre a base preta, com alisamento. Foto de perto, com os fiapos finos retocados' },
      { imagem: 'dicas/chaveiro-verso.jpg', legenda: 'Verso: nome rente na outra cor, sem letra torta, com a textura da placa PEI' },
    ],
    relacionadas: ['logo-com-detalhe-fino', 'fios-em-logo-sem-secadora', 'topo-liso-ironing', 'superficie-lisa-relevo', 'menos-purga', 'sol3d-pla'],
    aviso: 'Aprovado na Anycubic Kobra X com bico de 0,4 mm de aço endurecido, placa PEI Texturizada, PLA Basic preto e PLA Silk prata da Sol3D. Em outra impressora ou filamento, use como ponto de partida. Os ajustes contra fios foram feitos juntos, então não dá para dizer quanto cada um ajudou.',
    convite: 'Um chaveiro sozinho e uma mesa de 10 têm custos bem diferentes por peça. Coloque peso, purga e tempo na calculadora e dê o preço certo para cada pedido.',
  },
  {
    id: 'costura-aparente',
    titulo: 'Costura vertical aparente (Z seam)',
    tipo: 'Acabamento',
    sintoma: 'Uma linha de pontinhos ou um risco vertical de cima a baixo na lateral da peça.',
    quando: 'Peças redondas, vasos, figuras e qualquer lateral lisa à mostra.',
    intro: 'Aparece uma linha vertical ou pontinhos na lateral da peça? É a costura: o ponto onde cada camada começa e termina. Ela não some, mas dá para esconder. Veja onde mudar no fatiador e qual opção usar em cada caso.',
    abas: [
      { nome: 'Qualidade', onde: 'Processo › Qualidade › Costura', intro: 'Aqui você escolhe onde a costura fica e como ela é feita.' },
      { nome: 'Na mesa', onde: 'Vista 3D do fatiador', intro: 'Girar a peça decide qual lado fica atrás.' },
    ],
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { aba: 'Qualidade', campo: 'Posição da costura', onde: 'Processo › Qualidade › Costura', valor: 'Atrás ou Alinhada', explica: 'Atrás coloca a costura no lado de trás da peça. Alinhada faz uma linha só, reta e fácil de esconder.' },
        { aba: 'Na mesa', campo: 'Girar a peça', onde: 'Vista 3D: deixe a face que não aparece virada para trás', valor: 'costura escondida', explica: 'Gire a peça para a face que ninguém vê ficar virada para trás. A costura vai para lá.' },
        { aba: 'Qualidade', campo: 'Costura em bisel', onde: 'Processo › Qualidade › Costura', valor: 'Contorno', opcional: true, explica: 'A emenda de cada volta é feita em rampa, sobrepondo o começo e o fim. A marca fica bem mais discreta.' },
        { aba: 'Qualidade', campo: 'Posição da costura aleatória', onde: 'Processo › Qualidade › Costura', valor: 'Aleatória', opcional: true, explica: 'Espalha o começo de cada camada pela peça. A linha some, mas aparecem pontinhos por toda a volta.' },
      ],
    }],
    porque: 'Toda camada começa e termina em algum ponto. Esse ponto empilhado vira a costura. Não dá para eliminar, mas dá para esconder em um canto, atrás da peça, ou suavizar.',
    duvidas: [
      { pergunta: 'Qual escolher?', resposta: 'Peça com cantos: Alinhada, porque a costura vai para o canto. Peça redonda: Atrás e gire a peça para esconder. Aleatória espalha os pontos pela peça inteira; some a linha, mas a superfície fica levemente áspera.' },
      { pergunta: 'O que é a costura em bisel?', resposta: 'Uma emenda em rampa, que sobrepõe o começo e o fim da volta. Disfarça bem a costura, mas aumenta um pouco o tempo. Se não aparecer no seu fatiador, atualize a versão.' },
    ],
  },
  {
    id: 'esconder-linhas-camada',
    titulo: 'Esconder as linhas de camada',
    tipo: 'Acabamento',
    sintoma: 'As camadas aparecem como "degraus" nas laterais e nas curvas.',
    quando: 'Peças decorativas, cabos, caixas e peças que vão ser vendidas.',
    intro: 'As linhas de camada aparecem muito na lateral da peça? Uma textura leve por fora disfarça as linhas, e camadas mais finas nas curvas diminuem o degrau. Veja onde fica cada opção no fatiador e quando usar.',
    abas: [
      { nome: 'Outros', onde: 'Processo › Outros', intro: 'A textura difusa fica aqui.' },
      { nome: 'Altura variável', onde: 'Peça selecionada › botão Altura de Camada Variável', intro: 'O fatiador afina as camadas só onde precisa.' },
      { nome: 'Qualidade', onde: 'Processo › Qualidade', intro: 'Altura de camada da peça inteira.' },
    ],
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { aba: 'Outros', campo: 'Textura difusa', onde: 'Processo › Outros › Textura difusa', valor: 'Contorno (só por fora)', explica: 'O bico treme de leve só na parede de fora e deixa uma textura fosca, onde as linhas de camada somem.' },
        { aba: 'Altura variável', campo: 'Altura de camada variável', onde: 'Com a peça selecionada: botão Altura de Camada Variável › Adaptativo', valor: 'camada fina nas curvas', opcional: true, explica: 'Camadas finas nas curvas e grossas nas partes retas. Diminui o degrau sem deixar a peça toda lenta.' },
        { aba: 'Qualidade', campo: 'Altura de camada', onde: 'Processo › Qualidade › Altura da camada', valor: '0,12 mm', opcional: true, explica: 'Camada mais fina na peça toda: linha menos visível, mas a impressão demora mais.' },
      ],
    }],
    porque: 'Duas saídas: ou você esconde a linha com textura (Textura difusa), ou deixa a camada mais fina onde ela mais aparece, que são as curvas suaves.',
    duvidas: [
      { pergunta: 'A Textura difusa estraga furos e encaixes?', resposta: 'Se aplicar em todas as paredes, sim. Com "Contorno" ela age só no contorno de fora, e furos e encaixes ficam lisos.' },
      { pergunta: 'Funciona no topo da peça?', resposta: 'Não. A textura é só nas paredes. O topo continua liso.' },
      { pergunta: 'Camada fina não demora muito?', resposta: 'Demora. Por isso a altura variável é melhor: fina só nas curvas, normal no resto.' },
    ],
    convite: 'Camada mais fina deixa a peça mais bonita e a impressão mais longa. Calcule quanto a hora a mais custa.',
  },
  {
    id: 'fios-stringing',
    titulo: 'Fios entre as partes (stringing)',
    tipo: 'Acabamento',
    sintoma: 'Fiapos de plástico parecidos com teia de aranha entre torres e vãos.',
    quando: 'Peças com várias partes separadas na mesma camada, principalmente com PETG.',
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Secar o filamento', onde: 'Na bancada: secadora ou forno baixo (veja a dica de filamento úmido)', valor: 'filamento seco' },
        { campo: 'Temperatura do bico', onde: 'Filamento › Temperatura do bico', valor: 'baixar 5 °C por vez' },
        { campo: 'Teste de retração', onde: 'Menu Calibração › Teste de retração', valor: 'menor retração sem fios' },
        { campo: 'Comprimento da retração', onde: 'Filamento › Sobrescrever configurações › Retração › Comprimento', valor: 'o valor do teste' },
        { campo: 'Evitar atravessar paredes', onde: 'Processo › Qualidade › Paredes e superfícies', valor: 'marcado', opcional: true },
      ],
    }],
    porque: 'O bico continua pingando plástico enquanto viaja de uma parte para outra. Filamento úmido e temperatura alta pioram muito. A retração puxa o filamento de volta antes da viagem.',
    duvidas: [
      { pergunta: 'Por onde começo?', resposta: 'Pelo filamento. Úmido, ele estala no bico e solta fio de qualquer jeito. Seque antes de mexer em configuração.' },
      { pergunta: 'Tem como limpar os fios depois?', resposta: 'Fios finos saem com uma passada rápida de soprador térmico ou isqueiro, sem parar no lugar para não derreter a peça.' },
    ],
    aviso: 'Mude uma coisa por vez e teste. Mudar tudo junto não mostra o que resolveu.',
  },
  {
    id: 'fios-em-logo-sem-secadora',
    titulo: 'Fios finos na logo multicor, sem ter secadora',
    tipo: 'Acabamento',
    sintoma: 'Fiapos finos (tipo cabelo) entre as letras e os traços da logo.',
    quando: 'Logo ou peça com várias partes separadas na mesma camada, principalmente com rolo aberto há tempo.',
    intro: 'Fios finos entre as letras da logo multicor e você não tem secadora de filamento? Bico um pouco mais frio, retração maior e o bico desviando das letras resolvem a maior parte. Veja o que mudar e como secar o rolo na própria mesa da impressora.',
    abas: [
      { nome: 'Filamento', onde: 'Configurações do filamento › aba Filamento', intro: 'Temperatura do bico: quanto mais quente, mais o plástico escorre.' },
      { nome: 'Sobrescrever configurações', onde: 'Configurações do filamento › aba Sobrescrever configurações', intro: 'Ajustes da impressora que valem só para este filamento. Marque a caixa ao lado de cada um para liberar.' },
      { nome: 'Qualidade', onde: 'Processo › Qualidade', intro: 'O caminho que o bico faz entre as letras.' },
      { nome: 'Ao terminar', onde: 'Configurações do filamento', intro: 'Salve para não perder o que você ajustou.' },
      { nome: 'Na bancada', onde: 'Na mesa da impressora', intro: 'Filamento úmido escorre mais. Dá para secar sem secadora.' },
    ],
    caso: {
      aconteceu: 'O emblema saiu bonito, mas cheio de fios amarelos finos entre a âncora e as letras.',
      pista: 'A tela da impressora mostrava 220 °C, e parecia que bastava baixar para 210 °C. Só que 220 °C era a primeira camada: as outras já estavam em 205 °C. Baixar "para 210" teria deixado mais quente.',
      causa: 'O bico viaja entre partes separadas (letras e âncora) e solta um pouco de plástico no caminho. Com filamento que pegou umidade, isso piora. A temperatura já estava baixa; faltava retração.',
      resumo: 'Antes de baixar a temperatura, confira qual é a das outras camadas. Sem secadora, ajuste a retração e seque o rolo na mesa da impressora.',
    },
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { aba: 'Filamento', campo: 'Conferir a temperatura das outras camadas', onde: 'Filamento › Temperatura de impressão › Bico › Outras camadas (a tela da impressora mostra a da 1ª camada no começo)', valor: 'saber o valor real', explica: 'No começo, a tela da impressora mostra a temperatura da primeira camada. Para ajustar, você precisa saber a das outras.' },
        { aba: 'Filamento', campo: 'Bico nas outras camadas', onde: 'Filamento › Temperatura de impressão › Bico › Outras camadas', valor: '5 °C a menos', explica: 'Plástico mais frio escorre menos enquanto o bico viaja entre as letras.' },
        { aba: 'Sobrescrever configurações', campo: 'Retração (comprimento)', onde: 'Filamento › Sobrescrever configurações › Retração › Comprimento', valor: '+0,3 mm (ex.: 1,3 → 1,6)', explica: 'Quanto o filamento volta antes de o bico viajar. Mais retração, menos plástico pingando no caminho.' },
        { aba: 'Sobrescrever configurações', campo: 'Velocidade de retração', onde: 'Filamento › Sobrescrever configurações › Retração › Velocidade de retração', valor: '40 mm/s', explica: 'A rapidez com que o filamento é puxado para trás.' },
        { aba: 'Qualidade', campo: 'Evitar atravessar paredes', onde: 'Processo › Qualidade › Paredes e superfícies', valor: 'marcado', explica: 'O bico contorna por dentro da peça em vez de cruzar o vazio entre as letras, que é onde o fio aparece.' },
        { aba: 'Ao terminar', campo: 'Salvar como perfil seu', onde: 'Ícone de salvar na janela do filamento, nome pelo material (veja a dica de perfil personalizado)', valor: 'perfil novo', explica: 'Guarda os ajustes com o nome do material, para usar de novo sem refazer.' },
        { aba: 'Na bancada', campo: 'Secar o rolo na mesa', onde: 'Rolo deitado na mesa a 50 °C, coberto com uma caixa de papelão', valor: '3 a 4 h', explica: 'A mesa quente com uma caixa por cima funciona como uma secadora simples e tira a umidade que faz o PLA escorrer.' },
      ],
    }],
    porque: 'O fio nasce quando o bico pinga plástico durante a viagem entre duas partes. Retração maior e mais rápida puxa o filamento de volta antes da viagem, e um pouco menos de temperatura deixa o plástico menos mole. A umidade faz o filamento "ferver" no bico e pingar mais, por isso secar ajuda tanto.',
    duvidas: [
      { pergunta: 'Por que a impressora mostra 220 °C se o perfil diz 205 °C?', resposta: 'O perfil tem duas temperaturas: a da primeira camada (mais quente, para grudar) e a das outras camadas. No começo da impressão a tela mostra a da primeira. Confira as duas antes de mudar qualquer coisa.' },
      { pergunta: 'Dá para secar sem secadora?', resposta: 'Dá: rolo deitado na mesa aquecida a 50 °C, coberto com uma caixa de papelão, por 3 a 4 horas. Não passe de 55 °C para não deformar o carretel. Gire o rolo na metade do tempo.' },
      { pergunta: 'Quanto de retração é seguro?', resposta: 'Em impressora de extrusão direta (como a Kobra X), aumente aos poucos, 0,2 a 0,3 mm por vez. Retração demais pode entupir. O teste de retração do fatiador (menu Calibração) mostra o melhor valor.' },
      { pergunta: 'Mudou para todas as cores. Tem problema?', resposta: 'Se todos os slots usam o mesmo filamento (mesma marca e tipo), não: o ajuste vale para todos e evita fios em qualquer cor. Por isso o perfil deve ter o nome do material, não da cor.' },
      { pergunta: 'Ainda ficaram alguns fios. Como tirar?', resposta: 'Uma passada rápida de soprador térmico, sem parar no mesmo ponto, faz os fios finos sumirem sem deformar a peça.' },
    ],
    aviso: 'Mude uma coisa por vez e imprima de novo. Se aparecer falha ou buraco na cor de cima, volte a temperatura 5 °C.',
    convite: 'Peça com fio dá retrabalho, e retrabalho é tempo. Coloque o tempo de acabamento no custo da peça.',
  },
  {
    id: 'suporte-facil-de-tirar',
    titulo: 'Suporte fácil de tirar e só onde precisa',
    tipo: 'Acabamento',
    sintoma: 'O suporte gruda na peça, deixa marca ou aparece onde não precisa.',
    quando: 'Peças com partes no ar: braços, pontes, tetos e saliências.',
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Ativar suporte', onde: 'Processo › Suporte', valor: 'marcado' },
        { campo: 'Tipo', onde: 'Processo › Suporte', valor: 'Árvore (automático)' },
        { campo: 'Pintar suporte', onde: 'Com a peça selecionada: ferramenta Pintura de Suportes', valor: 'só nas áreas certas', opcional: true },
        { campo: 'Ângulo limiar', onde: 'Processo › Suporte', valor: '30° a 40°', opcional: true },
        { campo: 'Girar a peça', onde: 'Vista 3D: botão de orientação automática ou manual', valor: 'menos áreas no ar' },
      ],
    }],
    porque: 'O suporte em árvore toca a peça em poucos pontos e sai mais fácil. Girar a peça, às vezes, elimina a necessidade de suporte.',
    duvidas: [
      { pergunta: 'O que é o Ângulo limiar?', resposta: 'O ângulo a partir do qual o fatiador põe suporte. Quanto menor o número, menos suporte. A maioria das impressoras imprime bem até uns 45° sem suporte.' },
      { pergunta: 'Posso usar outro material só no contato com a peça?', resposta: 'Com multicor, sim: PETG como interface em peça de PLA (e o contrário) quase não gruda. É um ajuste avançado em Suporte › Interface de suporte/jangada.' },
    ],
  },

  // ===== Cortar e emendar =====
  {
    id: 'cortar-peca',
    titulo: 'Cortar uma peça no fatiador',
    tipo: 'Cortar e emendar',
    quando: 'A peça não cabe na mesa, ou fica melhor impressa em partes (sem suporte, em cores diferentes).',
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Abrir a ferramenta Cortar', onde: 'Selecione a peça e aperte a tecla C (ou o ícone de faca na barra de cima)', valor: 'plano de corte aparece' },
        { campo: 'Posicionar o corte', onde: 'Arraste a seta ou digite a altura; gire o plano pelos anéis', valor: 'onde a emenda some' },
        { campo: 'Conectores', onde: 'Botão Adicionar conectores (veja as dicas de Cavilha e Pino)', valor: 'se for colar ou encaixar', opcional: true },
        { campo: 'Deitar a face cortada', onde: 'Opção Apoiar no corte, na parte de cima e na de baixo', valor: 'face do corte na mesa' },
        { campo: 'Confirmar', onde: 'Botão Executar corte', valor: 'duas peças na lista' },
      ],
    }],
    porque: 'Cortar no fatiador é mais rápido que voltar ao programa de desenho, e ele já faz os encaixes para remontar a peça.',
    duvidas: [
      { pergunta: 'Onde é melhor cortar?', resposta: 'Numa linha que já existe na peça: dobra, mudança de cor, borda de roupa, base de pescoço. Assim a emenda some.' },
      { pergunta: 'Dá para cortar em mais de duas partes?', resposta: 'Sim, cortando uma de cada vez: corta, seleciona uma das partes e corta de novo.' },
      { pergunta: 'Por que deitar a face cortada na mesa?', resposta: 'A face que encosta na mesa sai lisa e reta, o que deixa a colagem firme e a emenda fina.' },
    ],
    convite: 'Peça grande dividida em partes: calcule o custo de cada parte e da peça montada.',
  },
  {
    id: 'emenda-com-dowel',
    titulo: 'Emenda com pino solto (conector Cavilha)',
    tipo: 'Cortar e emendar',
    quando: 'Você quer alinhar as duas partes com precisão. É o conector mais fácil de acertar.',
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Adicionar conectores', onde: 'Ferramenta Cortar (tecla C) › Adicionar conectores', valor: 'aberto' },
        { campo: 'Tipo', onde: 'Nas opções do conector', valor: 'Cavilha' },
        { campo: 'Forma', onde: 'Nas opções do conector', valor: 'Quadrado ou Prisma' },
        { campo: 'Tamanho e profundidade', onde: 'Nas opções do conector', valor: 'pino grosso, 1/3 da espessura' },
        { campo: 'Tolerância', onde: 'Nas opções do conector', valor: '0,2 mm' },
        { campo: 'Clicar na face do corte', onde: 'Um clique para cada pino; pelo menos 2, longe da borda', valor: '2 pinos ou mais' },
        { campo: 'Confirmar', onde: 'Botão Confirmar conectores e depois Executar corte', valor: 'pinos separados na lista' },
      ],
    }],
    porque: 'A Cavilha faz furo nas duas metades e imprime o pino como peça à parte. Como o pino é impresso deitado, ele fica forte e não quebra na camada. Dois pinos impedem que a peça gire.',
    duvidas: [
      { pergunta: 'Por que pino quadrado e não redondo?', resposta: 'O quadrado não gira, imprime melhor e aceita uma folga um pouco maior. O redondo pode sair oval por causa das camadas.' },
      { pergunta: 'O pino ficou apertado ou frouxo. E agora?', resposta: 'Apertado: aumente a Tolerância (0,25 a 0,3). Frouxo: diminua (0,1 a 0,15) ou use cola. Imprima um teste pequeno antes da peça grande.' },
      { pergunta: 'Preciso colar mesmo com pino?', resposta: 'Para peça de enfeite, o pino só alinha e a cola segura. Para desmontar depois, deixe a folga menor e não cole.' },
    ],
    aviso: 'Os pinos aparecem como peças separadas. Não apague da placa, eles são impressos junto.',
  },
  {
    id: 'emenda-com-plug',
    titulo: 'Emenda com pino fixo (conector Pino)',
    tipo: 'Cortar e emendar',
    quando: 'Você não quer pino solto: um lado já sai com o pino e o outro com o furo.',
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Adicionar conectores', onde: 'Ferramenta Cortar (tecla C) › Adicionar conectores', valor: 'aberto' },
        { campo: 'Tipo', onde: 'Nas opções do conector', valor: 'Pino' },
        { campo: 'Forma', onde: 'Nas opções do conector', valor: 'Quadrado ou Prisma' },
        { campo: 'Tolerância', onde: 'Nas opções do conector', valor: '0,2 mm' },
        { campo: 'Clicar na face do corte', onde: 'Pelo menos 2 plugs, longe da borda', valor: '2 plugs ou mais' },
        { campo: 'Conferir a orientação', onde: 'Depois do corte: a parte com o pino deve ficar com o pino para cima', valor: 'pino em pé' },
      ],
    }],
    porque: 'O pino nasce colado em uma das metades, então não tem peça solta para perder. Em troca, ele é impresso em pé e fica mais fraco na camada.',
    duvidas: [
      { pergunta: 'Pino ou Cavilha?', resposta: 'Cavilha quando a peça precisa de força ou precisão. Pino quando é enfeite e você quer menos peças para montar.' },
      { pergunta: 'O pino quebrou ao encaixar. Por quê?', resposta: 'Pino em pé quebra entre as camadas. Use um pino maior, folga um pouco maior, ou troque por Cavilha.' },
      { pergunta: 'Por que a parte com o pino precisa de suporte?', resposta: 'Se a face com o pino ficar virada para a mesa, o pino fica no ar. Deixe essa face para cima.' },
    ],
  },
  {
    id: 'emenda-encaixe-snap-dovetail',
    titulo: 'Encaixe sem cola (conector Plugue e cauda de andorinha)',
    tipo: 'Cortar e emendar',
    quando: 'Peça que você quer montar e desmontar, como brinquedo, organizador ou caixa grande.',
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Encaixe de pressão', onde: 'Ferramenta Cortar › Adicionar conectores › Tipo', valor: 'Plugue' },
        { campo: 'Cauda de andorinha', onde: 'Ferramenta Cortar › modo Cauda de Andorinha', valor: 'em vez de Plano', opcional: true },
        { campo: 'Folga', onde: 'Tolerância nas opções', valor: '0,2 a 0,3 mm' },
        { campo: 'Imprimir um teste', onde: 'Corte uma peça pequena com o mesmo encaixe', valor: 'encaixa sem forçar' },
      ],
    }],
    porque: 'O Plugue tem abas que flexionam e travam. A cauda de andorinha desliza e prende. Os dois dispensam cola, mas dependem de folga certa.',
    duvidas: [
      { pergunta: 'O Plugue quebra fácil?', resposta: 'Em PLA, se ficar justo demais, sim, porque o PLA é rígido. PETG flexiona mais e aguenta melhor.' },
      { pergunta: 'Não acho o modo Cauda de Andorinha.', resposta: 'Ele existe no Bambu Studio e nas versões recentes do Orca. Se não aparecer no seu fatiador, use a Cavilha.' },
    ],
  },
  {
    id: 'emenda-sem-conector',
    titulo: 'Emenda sem conector, só com cola',
    tipo: 'Cortar e emendar',
    quando: 'Peça de enfeite já cortada por quem fez o arquivo, sem pinos.',
    variacoes: [{
      fatiador: BANCADA,
      ajustes: [
        { campo: 'Face lisa', onde: 'Imprima as faces da emenda deitadas na mesa (Apoiar no corte)', valor: 'faces planas' },
        { campo: 'Testar sem cola', onde: 'Encoste as partes e veja se fecham sem luz no meio', valor: 'sem fresta' },
        { campo: 'Lixar de leve', onde: 'Lixa 220 nas faces da emenda', valor: 'fosco, sem brilho' },
        { campo: 'Cola', onde: 'Cola instantânea em gel (cianoacrilato)', valor: 'gotas pequenas, longe da borda' },
        { campo: 'Segurar', onde: 'Pressione 30 a 60 s; elástico ou fita para segurar', valor: 'esperar curar' },
        { campo: 'Disfarçar a emenda', onde: 'Massa (ou pó de bicarbonato com cola), lixa e pintura', valor: 'se a emenda aparecer', opcional: true },
      ],
    }],
    porque: 'A cola segura melhor em face lisa e áspera de leve. Gotas longe da borda evitam que a cola escorra para fora e manche.',
    duvidas: [
      { pergunta: 'Qual cola usar?', resposta: 'Cola instantânea em gel é a mais prática para PLA e PETG. Para peça grande ou que leva peso, cola epóxi de duas partes.' },
      { pergunta: 'Dá para adicionar pino num arquivo que já veio cortado?', resposta: 'Dá: crie um cilindro como "Negative part" na mesma posição nas duas peças, para virar furo, e imprima um pino separado com 0,2 mm a menos.' },
    ],
    aviso: 'Cola instantânea deixa marca branca (névoa) em volta. Use pouca e areje o lugar.',
    convite: 'Cola, lixa e tinta também custam. Some os itens comprados ao custo da peça na calculadora.',
  },

  // ===== Peças funcionais =====
  {
    id: 'folga-de-encaixe',
    titulo: 'Folga para peças encaixarem',
    tipo: 'Peças funcionais',
    sintoma: 'O pino não entra no furo, a tampa não fecha, ou fica tudo frouxo.',
    quando: 'Ao desenhar peças que encaixam: tampa, pino, eixo, dobradiça, gaveta.',
    variacoes: [{
      fatiador: 'No desenho (Tinkercad, Fusion, Onshape)',
      ajustes: [
        { campo: 'Pino e furo (justo)', onde: 'Furo maior que o pino', valor: '0,2 mm por lado' },
        { campo: 'Peça que gira ou desliza', onde: 'Furo maior que o eixo', valor: '0,3 a 0,4 mm por lado' },
        { campo: 'Tampa de caixa', onde: 'Borda interna da tampa maior que a caixa', valor: '0,2 a 0,25 mm por lado' },
        { campo: 'Teste de tolerância', onde: 'Fatiador: menu Calibração › Teste de tolerância', valor: 'ver qual folga sua impressora pede' },
      ],
    }],
    porque: 'A impressora sempre espalha um pouco o plástico. Peças com medidas iguais no desenho não encaixam. A folga desconta isso.',
    duvidas: [
      { pergunta: 'O que é "por lado"?', resposta: 'Um pino de 10 mm com 0,2 mm por lado pede furo de 10,4 mm: 0,2 de um lado e 0,2 do outro.' },
      { pergunta: 'Por que a tampa pede mais folga?', resposta: 'São duas paredes impressas se encontrando, e cada uma tem seu erro. Os erros se somam.' },
      { pergunta: 'Toda impressora usa os mesmos números?', resposta: 'Não. Esses são pontos de partida. Imprima o teste de tolerância uma vez e anote o que vale para a sua.' },
    ],
  },
  {
    id: 'furo-sai-menor',
    titulo: 'Furo saindo menor que o desenho',
    tipo: 'Peças funcionais',
    sintoma: 'O parafuso ou o eixo não passa no furo, mesmo com a medida certa no desenho.',
    quando: 'Peças com furo para parafuso, eixo, ímã ou rolamento.',
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Compensação de furos XY', onde: 'Processo › Qualidade › Precisão', valor: '0,05 a 0,15 mm' },
        { campo: 'Furo deitado', onde: 'Vista 3D: gire para o furo ficar em pé (eixo vertical)', valor: 'furo redondo' },
        { campo: 'Medir', onde: 'Paquímetro no furo impresso', valor: 'igual ao desenho' },
      ],
    }],
    porque: 'Furos pequenos encolhem porque o bico arredonda as curvas por dentro. Furo deitado ainda sai oval por causa das camadas.',
    duvidas: [
      { pergunta: 'E se o furo tiver que ficar deitado?', resposta: 'Desenhe o furo em forma de gota ou losango no topo. Assim ele imprime sem suporte e não desaba.' },
      { pergunta: 'Posso só passar uma broca depois?', resposta: 'Pode, e é o jeito mais preciso para rolamento e eixo. Use a broca na mão ou em rotação baixa, para não derreter.' },
    ],
  },
  {
    id: 'peca-mais-resistente',
    titulo: 'Peça mais resistente',
    atualizada: '2026-12-27',
    tipo: 'Peças funcionais',
    sintoma: 'A peça quebra ou racha no uso, geralmente "na camada".',
    quando: 'Suportes, ganchos, presilhas, peças de máquina e tudo que leva força.',
    intro: 'Sua peça quebra ou racha no uso, quase sempre "na camada"? A força vem mais das paredes e da posição na mesa do que do preenchimento. Veja o que mudar no fatiador, para que serve cada ajuste e qual valor usar.',
    abas: [
      { nome: 'Resistência', onde: 'Processo › Resistência', intro: 'É aqui que mora a força da peça. Paredes e camadas de topo e de base formam a casca; o preenchimento só segura essa casca por dentro.' },
      { nome: 'Na mesa', onde: 'Vista 3D do fatiador', intro: 'Não é um número, é a posição da peça. E muda mais do que qualquer configuração.' },
    ],
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { aba: 'Resistência', campo: 'Voltas da parede', onde: 'Processo › Resistência › Paredes', valor: '3 a 4', explica: 'Quantas linhas de contorno a impressora faz em volta da peça. Cada volta a mais engrossa a casca, e é a casca que aguenta dobrar e torcer.', exemplo: 'com bico de 0,4 mm, cada volta soma uns 0,4 mm de parede.' },
        { aba: 'Resistência', campo: 'Camadas de topo e de base da casca', onde: 'Processo › Resistência › Cascas de topo/base', valor: '5', explica: 'Quantas camadas cheias fecham a peça em cima e embaixo. Mais camadas deixam o topo e a base firmes para parafuso, encaixe e apoio.' },
        { aba: 'Resistência', campo: 'Densidade do preenchimento esparso', onde: 'Processo › Resistência › Preenchimento', valor: '20 a 30%', explica: 'Quanto do miolo é preenchido. Passar disso deixa a peça mais pesada e demorada, e o ganho de força costuma ser menor que o de uma parede a mais.' },
        { aba: 'Resistência', campo: 'Padrão de preenchimento esparso', onde: 'Processo › Resistência › Preenchimento', valor: 'Giroide', explica: 'O desenho do miolo. O giroide reparte a força por igual para todos os lados.' },
        { aba: 'Na mesa', campo: 'Orientação', onde: 'Vista 3D: deite a peça para a força ir ao longo das camadas', valor: 'força ao longo da camada', explica: 'A peça é muito mais fraca entre uma camada e outra do que ao longo dela. Imagine onde ela quebraria: se for separando as camadas, gire até as camadas ficarem na direção da força.', exemplo: 'um gancho de parede impresso em pé quebra na camada; deitado de lado, aguenta muito mais.' },
      ],
    }],
    porque: 'A força está mais nas paredes do que no preenchimento. E a peça é muito mais fraca entre uma camada e outra do que ao longo dela, por isso a posição na mesa muda tudo.',
    duvidas: [
      { pergunta: 'Preenchimento 100% não é o mais forte?', resposta: 'Costuma ser mais forte, mas pesa e demora muito mais. Na maioria das peças, 1 ou 2 paredes a mais resolvem com bem menos filamento. Guarde o 100% para peças pequenas que levam força, como pinos e encaixes.' },
      { pergunta: 'Como sei qual é a melhor posição?', resposta: 'Imagine a peça quebrando. Se ela partiria separando as camadas, gire a peça para essas camadas ficarem na direção da força.' },
    ],
    convite: 'Mais paredes deixam a peça mais forte, mas gastam mais filamento e tempo. Veja quanto isso muda no preço.',
  },
  {
    id: 'inserto-roscado',
    titulo: 'Rosca firme com inserto metálico',
    tipo: 'Peças funcionais',
    sintoma: 'O parafuso espana a rosca impressa depois de apertar algumas vezes.',
    quando: 'Peças que você vai montar e desmontar com parafuso: caixas de eletrônica, tampas, suportes.',
    variacoes: [{
      fatiador: BANCADA,
      ajustes: [
        { campo: 'Furo no desenho', onde: 'Medida que o fabricante do inserto indica (vem na embalagem)', valor: 'um pouco menor que o inserto' },
        { campo: 'Paredes em volta do furo', onde: 'Fatiador: Processo › Resistência › Voltas da parede', valor: '3 ou mais' },
        { campo: 'Ferro de solda', onde: 'Ponta cônica ou ponta própria para inserto', valor: 'temperatura de imprimir o filamento' },
        { campo: 'Colocar o inserto', onde: 'Apoie o inserto reto e deixe afundar só com o peso do ferro', valor: 'nivelado com a face' },
        { campo: 'Esfriar', onde: 'Sem mexer por alguns segundos', valor: 'inserto firme' },
      ],
    }],
    porque: 'A rosca de plástico desgasta. O inserto de latão derrete o plástico em volta, trava e dá uma rosca de metal que aguenta muitas montagens.',
    duvidas: [
      { pergunta: 'O inserto entrou torto. Tem conserto?', resposta: 'Esquente de novo e endireite enquanto o plástico está mole. Por isso, empurre devagar e reto desde o começo.' },
      { pergunta: 'Onde compro?', resposta: 'Procure "inserto roscado latão M3" (o mais usado). Kits com M2, M3 e M4 são baratos.' },
    ],
    convite: 'Inserto, ímã e parafuso entram no custo como itens comprados. Veja o preço final da peça montada.',
  },
  {
    id: 'pausa-para-ima',
    titulo: 'Pausar para colocar ímã ou porca dentro da peça',
    tipo: 'Peças funcionais',
    quando: 'Peça com ímã escondido, porca embutida ou peso dentro.',
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Cavidade no desenho', onde: 'Buraco com 0,2 mm de folga a mais que o ímã ou a porca', valor: 'fechado por cima' },
        { campo: 'Achar a camada', onde: 'Fatiar › Pré-visualizar: suba o controle de camadas até a última camada antes de fechar a cavidade', valor: 'cavidade aberta' },
        { campo: 'Adicionar pausa', onde: 'Clique com o botão direito no "+" do controle de camadas › Adicionar Pausa', valor: 'pausa na camada certa' },
        { campo: 'Colocar e continuar', onde: 'Na impressora: encaixe o item, confira que não sobra para cima, retome', valor: 'item rente à camada' },
      ],
    }],
    porque: 'A impressora para antes de fechar o teto da cavidade. Você coloca a peça e ela continua por cima, deixando tudo preso por dentro.',
    duvidas: [
      { pergunta: 'O ímã pulou para o bico.', resposta: 'Ímã forte é puxado pelo bico de metal. Use uma gota de cola no fundo da cavidade antes de retomar.' },
      { pergunta: 'Minha impressora não pausou.', resposta: 'Algumas impressoras usam outro comando de pausa. Teste antes numa peça pequena e confira o manual da sua impressora.' },
      { pergunta: 'Ímã com polo certo?', resposta: 'Marque o lado do ímã com caneta antes. Na hora da pausa é fácil colocar ao contrário.' },
    ],
    aviso: 'Não deixe a impressora pausada muito tempo: a peça esfria e pode descolar da mesa.',
    convite: 'Inserto, ímã e parafuso entram no custo como itens comprados. Veja o preço final da peça montada.',
  },

  // ===== Multicor =====
  {
    id: 'peca-como-torre-de-purga',
    titulo: 'Usar uma peça como torre de purga',
    tipo: 'Multicor',
    quando: 'Impressão com troca de cor e uma peça em que a cor não importa (calço, peça interna, bloco de teste, caixa organizadora).',
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Torre de purga', onde: 'Processo › Global › Multimaterial', valor: 'ligada' },
        { campo: 'Peça de purga na placa', onde: 'Adicione a peça e dê um filamento qualquer a ela', valor: 'cor não importa' },
        { campo: 'Purgar neste objeto', onde: 'Botão direito na peça de purga › Opções de Purga', valor: 'marcado' },
        { campo: 'Purgar no preenchimento dos objetos', onde: 'Botão direito na peça principal › Opções de Purga', valor: 'marcado', opcional: true },
        { campo: 'Altura da peça de purga', onde: 'Vista 3D › tamanho da peça', valor: '≥ peça principal' },
        { campo: 'Sequência de impressão', onde: 'Processo › Outros', valor: 'Por Camada' },
        { campo: 'Conferir o resultado', onde: 'Fatiar › resumo de filamento (coluna da purga)', valor: 'menor que antes' },
      ],
    }],
    porque: 'A sobra da troca de cor vai para uma peça útil em vez de virar lixo. A torre continua, mas recebe bem menos.',
    duvidas: [
      { pergunta: 'O que é a purga?', resposta: 'Quando a cor muda, o bico ainda tem um pouco da cor anterior. A impressora empurra filamento novo até a cor sair limpa. Esse filamento empurrado é a purga, e normalmente vira lixo.' },
      { pergunta: 'Posso desligar a torre e deixar só a peça no lugar dela?', resposta: 'Pela documentação, não: as opções de purga em peça só funcionam com a torre ligada. Se você desligar a torre, o fatiador ignora a peça de purga e a sobra volta para o descarte. Deixe a torre ligada: ela fica pequena e serve para estabilizar o bico.' },
      { pergunta: 'Para onde vai o que não cabe na peça?', resposta: 'Primeiro a sobra vai para a peça de purga. O que não couber naquela camada vai para a torre ou para o descarte da impressora. Por isso, quanto maior e mais cheia a peça de purga, mais ela absorve.' },
      { pergunta: 'Que peça usar?', resposta: 'Algo que você usaria de qualquer jeito e em que a cor não importa: calço, peça interna, bloco de teste, caixa organizadora. Peças com mais preenchimento absorvem mais purga.' },
      { pergunta: 'Por que a peça precisa ter a mesma altura?', resposta: 'Ela só recebe purga nas camadas em que existe. Se for mais baixa que a peça principal, as trocas de cor acima dela voltam para a torre.' },
      { pergunta: 'Como sei que funcionou?', resposta: 'Fatie uma vez sem marcar e anote o total de purga no resumo. Depois marque, fatie de novo e compare. Na pré-visualização, a peça de purga aparece com as cores misturadas.' },
    ],
    aviso: 'A peça de purga sai com as cores misturadas, mesmo que você tenha escolhido uma cor para ela. Não desligue a torre: sem ela, a purga na peça não acontece.',
    convite: 'Quanto a purga pesa no preço da peça? No modo Avançado da calculadora, purga e torre entram separadas no custo de cada cor.',
  },
  {
    id: 'menos-purga',
    titulo: 'Gastar menos filamento na troca de cor',
    tipo: 'Multicor',
    sintoma: 'A purga pesa quase tanto quanto a peça.',
    quando: 'Qualquer impressão multicor, principalmente com muitas trocas.',
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Purgar no preenchimento dos objetos', onde: 'Botão direito na peça › Opções de Purga', valor: 'marcado' },
        { campo: 'Volumes de purga', onde: 'Botão Volumes de Purga, ao lado dos filamentos do projeto', valor: 'multiplicador menor, testando' },
        { campo: 'Ordem das cores', onde: 'Pinte com menos trocas: claro depois de escuro custa mais', valor: 'menos trocas por camada' },
        { campo: 'Várias peças juntas', onde: 'Ponha várias cópias na mesma placa', valor: 'purga dividida entre elas', opcional: true },
        { campo: 'Comparar', onde: 'Fatiar › resumo de filamento', valor: 'purga menor' },
      ],
    }],
    porque: 'Cada troca gasta purga, não importa o tamanho da peça. Menos trocas, purga para dentro da peça e cópias na mesma placa diluem esse gasto.',
    duvidas: [
      { pergunta: 'Se eu diminuir muito a purga, o que acontece?', resposta: 'A cor nova sai manchada com a anterior. Diminua aos poucos e imprima um teste, principalmente de escuro para claro (preto para branco).' },
      { pergunta: 'Purga no preenchimento mancha a peça?', resposta: 'Por fora, não, porque o preenchimento fica escondido. Só aparece se a parede for transparente.' },
    ],
    convite: 'Veja em reais quanto a troca de cor custa: no modo Avançado, a calculadora separa peça, purga e torre.',
  },

  // ===== Ajustes e cuidados =====
  {
    id: 'pontos-pretos-na-cor-clara',
    titulo: 'Pontinhos escuros na cor clara? Aumente a purga só dessa troca',
    tipo: 'Multicor',
    sintoma: 'Pontos ou manchas pretas aparecem no amarelo, no branco ou em outra cor clara.',
    quando: 'Logo ou peça multicor em que uma cor clara vem logo depois de uma escura.',
    caso: {
      aconteceu: 'No emblema de 3 cores, a âncora amarela saiu com alguns pontinhos pretos espalhados.',
      pista: 'Os pontos só apareciam no amarelo, nunca no vermelho. Preto no vermelho quase não aparece; no amarelo, aparece na hora.',
      causa: 'A troca do preto para o amarelo estava com 700 mm³ de purga na tabela, e o multiplicador geral era 0,7: na prática, uns 490 mm³. Pouco para limpar o preto do bico antes de imprimir uma cor clara.',
      resumo: 'Escuro para claro precisa de mais purga. Aumente só essa troca, não a tabela inteira.',
    },
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Tabela de purga', onde: 'Botão Volumes de Purga, ao lado da lista de filamentos', valor: 'aberta' },
        { campo: 'Achar a troca', onde: 'Linha da cor escura (de), coluna da cor clara (para)', valor: 'escura → clara' },
        { campo: 'Aumentar só essa célula', onde: 'No emblema: de 700 para 1000 (com multiplicador 0,7, cerca de 700 mm³)', valor: '+40% mais ou menos' },
        { campo: 'Deixar o resto igual', onde: 'Trocas entre cores escuras ou de claro para escuro não precisam de mais', valor: 'sem mudar' },
        { campo: 'Fatiar e comparar', onde: 'Resumo de filamento: coluna da purga', valor: 'purga um pouco maior' },
        { campo: 'Conferir depois de trocar cor', onde: 'O fatiador recalcula a tabela quando a cor de um filamento muda', valor: 'valor mantido' },
      ],
    }],
    porque: 'Na troca de cor, o bico ainda tem plástico da cor anterior. A purga empurra filamento novo até a cor sair limpa. De escuro para claro, qualquer resto aparece; de claro para escuro, quase nada aparece. Por isso vale aumentar só essas trocas, sem gastar purga a mais nas outras.',
    duvidas: [
      { pergunta: 'Por que não subir o multiplicador geral?', resposta: 'Ele aumenta todas as trocas, inclusive as que já saem limpas. Gasta filamento à toa. Mexendo só na célula escuro → claro, a purga extra vai só para onde precisa.' },
      { pergunta: 'Quanto aumentar?', resposta: 'Comece com uns 40% a mais nessa troca. Se ainda aparecer ponto, suba mais 20% e teste de novo. Se sumir, tente baixar um pouco na próxima para economizar.' },
      { pergunta: 'Meu valor voltou ao antigo. Por quê?', resposta: 'O fatiador recalcula a tabela quando você troca a cor de algum filamento. Depois de mudar cor, abra a tabela de novo e confira. Dá para desligar o recálculo automático nas preferências.' },
      { pergunta: 'E se mesmo com mais purga continuar sujando?', resposta: 'Pode ser plástico preso fora do bico, que cai na peça. Limpe o bico e a escova de limpeza da impressora. Pontos pretos também podem vir de fios da cor escura arrastados na viagem.' },
    ],
    aviso: 'Mais purga é mais filamento gasto. Ajuste só as trocas que sujam e confira o custo da purga na calculadora.',
    convite: 'Purga também é custo. No modo Avançado, a calculadora separa peça, purga e torre para você ver quanto cada troca de cor pesa no preço.',
  },
  {
    id: 'calibrar-filamento-novo',
    titulo: 'Calibrar um filamento novo (na ordem certa)',
    tipo: 'Ajustes e cuidados',
    sintoma: 'Um rolo novo imprime pior que o anterior, com fios, falhas ou cantos inchados.',
    quando: 'Ao trocar de marca de filamento ou quando a qualidade cai sem motivo.',
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: '1. Temperatura', onde: 'Menu Calibração › Temperatura', valor: 'andar com melhor acabamento' },
        { campo: '2. Fluxo', onde: 'Menu Calibração › Fluxo', valor: 'quadrado mais liso' },
        { campo: '3. Pressure Advance', onde: 'Menu Calibração › Pressure Advance', valor: 'cantos mais retos' },
        { campo: '4. Retração', onde: 'Menu Calibração › Teste de retração', valor: 'menos fios' },
        { campo: 'Salvar o perfil', onde: 'Filamento › ícone de salvar, com o nome da marca', valor: 'perfil próprio do rolo' },
      ],
    }],
    porque: 'Cada teste depende do anterior. Fluxo com temperatura errada dá resultado errado, e retração com fluxo errado também. Por isso a ordem.',
    duvidas: [
      { pergunta: 'Preciso fazer toda vez?', resposta: 'Uma vez por marca e tipo de filamento. Depois é só escolher o perfil salvo.' },
      { pergunta: 'Minha impressora já calibra sozinha.', resposta: 'Algumas fazem o pressure advance (ou "flow dynamics") automático. Então pule esse passo e faça os outros.' },
    ],
    aviso: 'Imprima um teste por vez e anote o resultado antes de passar para o próximo.',
    convite: 'Trocou de marca de filamento? Compare o custo por peça de cada rolo na calculadora.',
  },
  {
    id: 'perfil-personalizado-no-slot',
    titulo: 'Seu ajuste some quando sincroniza? Use perfil personalizado no slot',
    tipo: 'Ajustes e cuidados',
    sintoma: 'Você ajusta o filamento no fatiador, sincroniza com a impressora e volta tudo para o perfil padrão.',
    quando: 'Depois de criar um perfil de filamento seu (temperatura, retração, fluxo) em impressora com AMS ou ACE.',
    caso: {
      aconteceu: 'Criei um perfil com menos fios para o PLA, mas toda vez que sincronizava com a impressora o fatiador voltava para o "Anycubic PLA" padrão.',
      pista: 'O slot do ACE só mostrava o tipo (PLA) e a cor. O fatiador escolhia sozinho o perfil padrão que combinava.',
      causa: 'O slot guardava o filamento padrão da marca, não o meu perfil. Na Kobra X dá para escolher o perfil personalizado no próprio slot, e aí o sincronismo passa a trazer o perfil certo.',
      resumo: 'O ajuste vai junto no arquivo de impressão; o slot só precisa apontar para o perfil certo.',
    },
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Criar o perfil', onde: 'Lista de filamentos › ⋯ › Editar › ajuste › ícone de salvar', valor: 'perfil novo' },
        { campo: 'Nome do perfil', onde: 'Pelo material e marca, não pela cor (ex.: "Anycubic PLA menos fios")', valor: 'material + ajuste' },
        { campo: 'Escolher no slot', onde: 'Na tela da impressora ou no app: slot do ACE/AMS › filamento › perfil personalizado', valor: 'seu perfil' },
        { campo: 'Sincronizar', onde: 'Botão de sincronizar filamentos no fatiador', valor: 'traz o seu perfil' },
        { campo: 'Conferir antes de fatiar', onde: 'Lista de filamentos: cada slot com o nome do seu perfil', valor: 'nome certo' },
      ],
    }],
    porque: 'Temperatura, retração e purga vão dentro do arquivo de impressão que o fatiador gera. A impressora só executa. O slot guarda qual filamento está ali; se ele apontar para o perfil padrão, o fatiador usa o padrão. Apontando para o seu, o ajuste vem junto em toda impressão.',
    duvidas: [
      { pergunta: 'Preciso mandar a configuração para a impressora?', resposta: 'Não. Os valores vão no arquivo de cada impressão. O que precisa é o slot apontar para o perfil certo, para o fatiador escolher ele sozinho.' },
      { pergunta: 'Minha impressora não mostra perfis personalizados no slot.', resposta: 'Depende do modelo e da versão do firmware. Nesse caso, sincronize e troque o perfil de cada slot no fatiador antes de fatiar.' },
      { pergunta: 'Um perfil por cor ou por material?', resposta: 'Por material e marca. O mesmo PLA em 4 cores usa o mesmo perfil. Crie outro só quando trocar de marca ou de tipo (PETG, TPU).' },
      { pergunta: 'Editei o perfil de novo. Preciso refazer o slot?', resposta: 'Confira na tela da impressora se o slot mostra a versão nova antes de imprimir. Na dúvida, escolha o perfil de novo no slot e sincronize.' },
    ],
    aviso: 'Antes de imprimir, olhe a lista de filamentos no fatiador: o nome do seu perfil tem que aparecer em cada slot que você ajustou.',
  },
  {
    id: 'filamento-umido',
    titulo: 'Filamento úmido: como saber e secar',
    tipo: 'Ajustes e cuidados',
    sintoma: 'Estalos no bico, bolhas, fios demais, superfície áspera ou filamento quebradiço.',
    quando: 'Rolo aberto há semanas, tempo úmido, ou PETG e TPU (que puxam muita umidade).',
    variacoes: [{
      fatiador: BANCADA,
      ajustes: [
        { campo: 'Teste do estalo', onde: 'Ouça o bico enquanto imprime', valor: 'estalos = úmido' },
        { campo: 'Secar PLA', onde: 'Secadora de filamento ou forno bem baixo', valor: '45–50 °C por 4 a 6 h' },
        { campo: 'Secar PETG', onde: 'Secadora de filamento', valor: '60–65 °C por 4 a 6 h' },
        { campo: 'Guardar', onde: 'Saco com fecho ou pote com sílica gel', valor: 'fechado' },
      ],
    }],
    porque: 'A água dentro do filamento vira vapor no bico. Ela estoura, faz bolha e solta fio, e nenhuma configuração resolve isso.',
    duvidas: [
      { pergunta: 'Posso usar o forno de casa?', resposta: 'Com cuidado: muitos fornos não seguram temperatura baixa e podem deformar o carretel. Use termômetro e porta entreaberta. Uma secadora é mais segura.' },
      { pergunta: 'Não tenho secadora. E agora?', resposta: 'Dá para usar a mesa da impressora: rolo deitado a 50 °C, coberto com uma caixa de papelão, por 3 a 4 horas, girando na metade. Não passe de 55 °C.' },
      { pergunta: 'Rolo novo, lacrado, precisa secar?', resposta: 'Geralmente não. Mas se der os sinais, seque. Alguns já chegam úmidos.' },
    ],
    aviso: 'Temperaturas são ponto de partida. Confira a recomendação do fabricante do filamento e não passe do que o carretel aguenta.',
    convite: 'Rolo estragado é dinheiro perdido. Veja quanto o filamento pesa no custo de cada peça.',
  },
  {
    id: 'bico-entupido',
    titulo: 'Bico entupido: limpeza a frio (cold pull)',
    tipo: 'Ajustes e cuidados',
    sintoma: 'Sai pouco ou nada de plástico, o extrusor "clica" ou o filamento sai torto do bico.',
    quando: 'Depois de trocar de material, imprimir com filamento sujo ou deixar o bico quente parado.',
    variacoes: [{
      fatiador: BANCADA,
      ajustes: [
        { campo: 'Aquecer o bico', onde: 'Na impressora', valor: 'temperatura de imprimir' },
        { campo: 'Empurrar filamento', onde: 'À mão, até sair limpo pelo bico', valor: 'bico cheio' },
        { campo: 'Esfriar', onde: 'Baixe a temperatura sem tirar o filamento', valor: 'PLA: perto de 90 °C' },
        { campo: 'Puxar firme', onde: 'Puxe o filamento num movimento só', valor: 'ponta com a sujeira' },
        { campo: 'Repetir', onde: 'Até a ponta sair limpa, no formato do bico', valor: 'ponta limpa' },
      ],
    }],
    porque: 'O plástico morno gruda na sujeira e no resto de material velho. Ao puxar, ele arranca tudo de dentro do bico de uma vez.',
    duvidas: [
      { pergunta: 'Funciona em toda impressora?', resposta: 'Em impressoras com extrusor de fácil acesso, sim. Em algumas fechadas, o fabricante tem um procedimento próprio. Siga o manual.' },
      { pergunta: 'E se não resolver?', resposta: 'Troque o bico. É uma peça barata e de desgaste.' },
    ],
    aviso: 'O bico fica muito quente. Use luva e não encoste no bloco aquecido.',
  },

  // ===== Filamentos =====
  {
    id: 'onyon3d-pla-special-marble',
    titulo: 'Onyon3D PLA Special Marble: como configurar no fatiador',
    atualizada: '2026-12-14',
    tipo: 'Filamentos',
    quando: 'Ao colocar um rolo de PLA Special Marble da Onyon3D na impressora pela primeira vez. Crie o perfil uma vez e use em todas as peças com esse rolo.',
    intro: 'Comprou o Onyon3D PLA Special Marble e não sabe como configurar? Veja como criar o perfil dele no fatiador com os valores da etiqueta, para que serve cada ajuste e o que conferir antes da primeira impressão.',
    abas: [
      { nome: 'Perfil do filamento', onde: 'Filamento › botão ⋯ do slot › Editar', intro: 'Cada rolo diferente merece um perfil com o nome dele. Você parte de um perfil parecido e muda só o que é diferente.' },
      { nome: 'Filamento', onde: 'Configurações do filamento › aba Filamento', intro: 'Dados do rolo e temperaturas. Os valores de partida vêm da etiqueta.' },
      { nome: 'Resfriamento', onde: 'Configurações do filamento › aba Resfriamento', intro: 'A ventoinha que esfria a peça enquanto ela é impressa.' },
      { nome: 'Na bancada', onde: 'Fora do fatiador', intro: 'O que fazer na mesa, na peça ou no rolo, antes de mexer no fatiador.' },
      { nome: 'Ao terminar', onde: 'Configurações do filamento', intro: 'Salve para não perder o que você ajustou.' },
    ],
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { aba: 'Perfil do filamento', campo: 'Perfil próprio do filamento', onde: 'Filamento › botão ⋯ do slot › Editar. Parta do PLA da sua impressora e salve com o nome Onyon PLA Marble', valor: 'perfil novo', explica: 'Um perfil com o nome do rolo guarda todos os ajustes dele. Partindo de um perfil parecido, você só muda o que é diferente.' },
        { aba: 'Filamento', campo: 'Tipo', onde: 'Configurações de material › Filamento › Informações básicas › Tipo', valor: 'PLA', explica: 'Diz ao fatiador qual é o material. Ele usa isso para escolher temperaturas e avisar quando há materiais diferentes na mesma peça.' },
        { aba: 'Filamento', campo: 'Diâmetro', onde: 'Informações básicas › Diâmetro (está na etiqueta do rolo)', valor: '1,75 mm', explica: 'O fatiador calcula quanto filamento empurrar a partir do diâmetro. Valor errado faz sair plástico demais ou de menos.' },
        { aba: 'Filamento', campo: 'Preço', onde: 'Informações básicas › Preço: quanto você pagou no rolo de 1 kg', valor: 'o seu preço', explica: 'Com o preço do rolo, o fatiador mostra quanto custa o filamento de cada peça.' },
        { aba: 'Filamento', campo: 'Temperatura recomendada do bico', onde: 'Informações básicas › Temperatura recomendada do bico: Mín e Máx da etiqueta', valor: '190 a 220 °C', explica: 'A faixa escrita na etiqueta. O fatiador avisa quando uma temperatura sai dela.' },
        { aba: 'Filamento', campo: 'Bico na primeira camada', onde: 'Filamento › Temperatura de impressão › Bico › Primeira camada', valor: '215 °C', explica: 'Um pouco mais quente na primeira camada ajuda o plástico a grudar na mesa.' },
        { aba: 'Filamento', campo: 'Bico nas outras camadas', onde: 'Filamento › Temperatura de impressão › Bico › Outras camadas', valor: '210 °C', explica: 'A temperatura do resto da peça. Quente demais escorre e faz fio; fria demais gruda mal entre as camadas.' },
        { aba: 'Filamento', campo: 'Mesa (Placa PEI Texturizada)', onde: 'Filamento › Temperatura da mesa › Placa PEI Texturizada, primeira e outras camadas. A etiqueta pede 55 a 65 °C', valor: '60 °C', explica: 'Mesa morna segura a peça durante a impressão. Use a faixa da etiqueta como limite.' },
        { aba: 'Resfriamento', campo: 'Ventoinha na primeira camada', onde: 'Resfriamento › Resfriamento para camada específica › Special layers (First layer): velocidade do ventilador', valor: '0%', explica: 'Desligada na primeira camada, para o plástico grudar bem na mesa antes de esfriar.' },
        { aba: 'Resfriamento', campo: 'Ventoinha no resto da peça', onde: 'Resfriamento › Ventilador de resfriamento da peça › limiares mínimo e máximo', valor: '60 a 100%', explica: 'Esfria cada camada para ela segurar o formato antes da próxima chegar.' },
        { aba: 'Filamento', campo: 'Fluxo volumétrico máximo', onde: 'Filamento › Limitação de fluxo volumétrico. Se a peça sair com falhas em alta velocidade, baixe', valor: '13 mm³/s', explica: 'Quanto plástico o bico consegue derreter por segundo. É ele que limita a velocidade real da impressão.' },
        { aba: 'Na bancada', campo: 'Bico da impressora', onde: 'Na bancada: as partículas do efeito mármore pedem bico de 0,4 mm ou maior', valor: '0,4 mm ou maior', explica: 'As partículas que fazem o efeito mármore podem entupir um bico pequeno.' },
        { aba: 'Ao terminar', campo: 'Salvar o perfil', onde: 'Ícone de disquete no topo das Configurações de material', valor: 'salvo', explica: 'Sem salvar, os ajustes se perdem quando você troca de projeto.' },
      ],
    }],
    porque: 'O PLA Marble leva partículas que imitam pedra, por isso a peça sai fosca, com pintinhas, e as linhas de camada aparecem menos. Fora isso, imprime como um PLA comum, dentro da faixa da etiqueta. Começar no meio da faixa (210 °C) dá margem para subir se a peça sair fraca ou baixar se aparecerem fiapos.',
    duvidas: [
      { pergunta: 'O que diz a etiqueta do rolo?', resposta: 'Onyon3D, PLA Special Marble, item ASP0101: bico de 190 a 220 °C, mesa de 55 a 65 °C, rolo de 1 kg e filamento de 1,75 mm.' },
      { pergunta: 'Por que criar um perfil só para esse rolo?', resposta: 'Para não mexer no perfil de PLA que você usa nos outros rolos. Com o nome da marca no perfil, você vê na lista de filamentos qual rolo está em cada slot e o fatiador usa a temperatura certa.' },
      { pergunta: 'O campo Fornecedor continua mostrando outra marca. Tem problema?', resposta: 'Não. O perfil herda o fornecedor do PLA que serviu de base. O que conta para a impressão são as temperaturas, o tipo e o diâmetro.' },
      { pergunta: 'Posso usar bico de 0,2 mm?', resposta: 'Não é recomendado. As partículas do efeito mármore podem entupir bicos finos. Com 0,4 mm ou maior não precisa trocar nada.' },
      { pergunta: 'A peça saiu fraca ou com falhas. O que ajustar primeiro?', resposta: 'Suba o bico de 5 em 5 °C, sem passar de 220 °C. Se aparecerem fiapos, desça de 5 em 5 °C, sem passar de 190 °C. Uma torre de temperatura (menu Calibração) mostra o melhor valor para o seu rolo.' },
      { pergunta: 'Precisa secar o filamento?', resposta: 'Como todo PLA, guarde o rolo fechado e com sílica quando não estiver usando. Rolo úmido estala no bico e deixa a superfície áspera.' },
    ],
    prints: [
      { imagem: 'dicas/onyon-marble-etiqueta.jpg', legenda: 'Etiqueta do rolo: PLA Special Marble, bico 190 a 220 °C, mesa 55 a 65 °C, 1 kg, 1,75 mm' },
      { imagem: 'dicas/onyon-marble-slots.png', legenda: 'Perfil Onyon PLA Marble escolhido nos slots da lista de filamentos' },
      { imagem: 'dicas/onyon-marble-informacoes.png', legenda: 'Informações básicas: tipo PLA, 1,75 mm e temperatura recomendada do bico de 190 a 220 °C' },
      { imagem: 'dicas/onyon-marble-temperaturas.png', legenda: 'Bico a 215 °C na primeira camada e 210 °C nas outras; mesa a 60 °C na Placa PEI Texturizada' },
      { imagem: 'dicas/onyon-marble-resfriamento.png', legenda: 'Resfriamento: ventoinha desligada na primeira camada e de 60 a 100% no resto da peça' },
    ],
    aviso: 'Valores testados no Anycubic Slicer Next com a Kobra X e bico de 0,4 mm. Em outra impressora, use como ponto de partida e respeite a faixa da etiqueta.',
    convite: 'Filamento especial custa mais que o PLA comum. Coloque o preço do seu rolo na calculadora e veja quanto custa cada peça.',
  },

  {
    id: 'gtmax3d-pla-speed-plus',
    titulo: 'GTMax3D PLA Speed+: como configurar no fatiador',
    tipo: 'Filamentos',
    sintoma: 'Filamento que escorre e faz fios, principalmente quando a impressora imprime rápido.',
    quando: 'Ao colocar um rolo de PLA Speed+ da GTMax3D na impressora pela primeira vez. Crie o perfil uma vez e depois ajuste pelos testes do menu Calibração.',
    intro: 'Vai usar o GTMax3D PLA Speed+ e quer imprimir rápido sem fios? Veja como criar o perfil dele no fatiador, os valores de partida de cada ajuste, para que serve cada um e os testes que mostram o valor certo para o seu rolo.',
    abas: [
      { nome: 'Perfil do filamento', onde: 'Filamento › botão ⋯ do slot › Editar', intro: 'Cada rolo diferente merece um perfil com o nome dele. Você parte de um perfil parecido e muda só o que é diferente.' },
      { nome: 'Filamento', onde: 'Configurações do filamento › aba Filamento', intro: 'Dados do rolo e temperaturas. Os valores de partida vêm da etiqueta.' },
      { nome: 'Resfriamento', onde: 'Configurações do filamento › aba Resfriamento', intro: 'A ventoinha que esfria a peça enquanto ela é impressa.' },
      { nome: 'Sobrescrever configurações', onde: 'Configurações do filamento › aba Sobrescrever configurações', intro: 'Ajustes da impressora que valem só para este filamento. Marque a caixa ao lado de cada um para liberar.' },
      { nome: 'Calibração', onde: 'Menu Calibração do fatiador', intro: 'Os testes imprimem peças pequenas que mostram o melhor valor para o seu rolo.' },
    ],
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { aba: 'Perfil do filamento', campo: 'Perfil próprio do filamento', onde: 'Filamento › botão ⋯ do slot › Editar. Parta do PLA da sua impressora e salve com o nome GTMax PLA Speed+', valor: 'perfil novo', explica: 'Um perfil com o nome do rolo guarda todos os ajustes dele. Partindo de um perfil parecido, você só muda o que é diferente.' },
        { aba: 'Filamento', campo: 'Temperatura recomendada do bico', onde: 'Filamento › Informações básicas: Mín e Máx da etiqueta', valor: '190 a 220 °C', explica: 'A faixa escrita na etiqueta. O fatiador avisa quando uma temperatura sai dela.' },
        { aba: 'Filamento', campo: 'Preço', onde: 'Filamento › Informações básicas › Preço: quanto você pagou no rolo', valor: 'o seu preço', explica: 'Com o preço do rolo, o fatiador mostra quanto custa o filamento de cada peça.' },
        { aba: 'Filamento', campo: 'Bico na primeira camada', onde: 'Filamento › Temperatura de impressão › Bico › Primeira camada (ponto de partida)', valor: '215 °C', explica: 'Um pouco mais quente na primeira camada ajuda o plástico a grudar na mesa.' },
        { aba: 'Filamento', campo: 'Bico nas outras camadas', onde: 'Filamento › Temperatura de impressão › Bico › Outras camadas (ponto de partida; a torre de temperatura decide)', valor: '205 °C', explica: 'A temperatura do resto da peça. Quente demais escorre e faz fio; fria demais gruda mal entre as camadas.' },
        { aba: 'Filamento', campo: 'Mesa (Placa PEI Texturizada)', onde: 'Filamento › Temperatura da mesa. A etiqueta pede 0 a 60 °C; suba para 60 se a peça soltar', valor: '55 °C', explica: 'Mesa morna segura a peça durante a impressão. Use a faixa da etiqueta como limite.' },
        { aba: 'Filamento', campo: 'Fluxo volumétrico máximo', onde: 'Filamento › Limitação de fluxo volumétrico. Ponto de partida; o teste Fluxo máximo mostra o real', valor: '18 mm³/s', explica: 'Quanto plástico o bico consegue derreter por segundo. É ele que limita a velocidade real da impressão.' },
        { aba: 'Resfriamento', campo: 'Ventoinha na primeira camada', onde: 'Resfriamento › Resfriamento para camada específica › Special layers (First layer)', valor: '0%', explica: 'Desligada na primeira camada, para o plástico grudar bem na mesa antes de esfriar.' },
        { aba: 'Resfriamento', campo: 'Ventoinha mínima e máxima', onde: 'Resfriamento › Limiar de velocidade mínima e máxima do ventilador', valor: '80% e 100%', explica: 'Esfria cada camada para ela segurar o formato antes da próxima chegar.' },
        { aba: 'Sobrescrever configurações', campo: 'Comprimento da retração', onde: 'Sobrescrever configurações › Retração › Comprimento (marque a caixa ao lado para liberar)', valor: '1,6 mm', explica: 'Quanto o filamento volta antes de o bico viajar sem imprimir. Mais retração, menos fio entre as partes da peça.' },
        { aba: 'Sobrescrever configurações', campo: 'Velocidade de retração', onde: 'Sobrescrever configurações › Retração › Velocidade de retração (marque a caixa ao lado)', valor: '40 mm/s', explica: 'A rapidez com que o filamento é puxado para trás.' },
        { aba: 'Calibração', campo: 'Calibrar na ordem', onde: 'Menu Calibração: Temperatura, Fluxo (Passo 1 e Passo 2), Teste de retração e Fluxo máximo', valor: '4 testes', explica: 'Os testes mostram os valores certos para o seu rolo. Os números acima são ponto de partida.' },
      ],
    }],
    porque: 'PLA de alta velocidade foi feito para derreter mais rápido e aguentar mais plástico por segundo, mas pede temperatura na parte de cima da faixa e ventoinha forte. Quem limita a velocidade real é o Fluxo volumétrico máximo: velocidade = fluxo ÷ (altura da camada × largura da linha). Com 18 mm³/s, camada de 0,2 mm e linha de 0,42 mm, a velocidade fica em uns 214 mm/s.',
    duvidas: [
      { pergunta: 'O que diz a etiqueta do rolo?', resposta: 'GTMax3D PLA Speed+, 1,75 mm, bico de 190 a 220 °C e mesa de 0 a 60 °C.' },
      { pergunta: 'Até que velocidade posso imprimir na Kobra X?', resposta: 'A Anycubic indica 300 mm/s como velocidade recomendada e 600 mm/s como máxima. Fique nos 300 mm/s, desde que o fluxo volumétrico calibrado aguente: para 300 mm/s com camada de 0,2 mm e linha de 0,42 mm são precisos uns 25 mm³/s.' },
      { pergunta: 'Como escolher a temperatura na torre?', resposta: 'Imprima a torre de 220 a 190 °C e escolha o andar mais baixo que ainda tem boa ponte, boa saliência e quase nenhum fio. Use esse valor nas outras camadas e 5 a 10 °C a mais na primeira.' },
      { pergunta: 'Como escolher o fluxo volumétrico máximo?', resposta: 'O teste Fluxo máximo aumenta o fluxo até o plástico falhar. Anote onde a superfície começou a falhar e use 10 a 20% abaixo desse valor.' },
      { pergunta: 'Continua fazendo fios. O que ajustar?', resposta: 'Primeiro baixe o bico de 5 em 5 °C, sem passar de 190 °C. Depois suba a retração de 0,2 em 0,2 mm, até o melhor valor do Teste de retração. E seque o rolo: PLA úmido escorre muito mais.' },
      { pergunta: 'Cai fio de filamento na peça na troca de cor do ACE. O que fazer?', resposta: 'Ligue a torre de purga em Processo › Multimaterial e a saia em Processo › Outros › Voltas da saia (1 ou 2). Se a cor sair misturada, aumente os Volumes de Purga. Mantenha a vassourinha limpa.' },
    ],
    aviso: 'Temperaturas, fluxo e ventoinha acima são ponto de partida (estimativa), ainda não validados com este rolo. A etiqueta só informa bico de 190 a 220 °C e mesa de 0 a 60 °C. Retração de 1,6 mm a 40 mm/s veio de um perfil de PLA que funcionou na mesma impressora.',
    convite: 'Imprimir rápido economiza hora de máquina. Coloque o tempo e o preço do rolo na calculadora e veja quanto cada peça custa de verdade.',
  },
  {
    id: 'pla-plus-silk-dourado',
    titulo: 'PLA+ Silk dourado: como configurar no fatiador',
    tipo: 'Filamentos',
    quando: 'Ao colocar um rolo de PLA+ Silk (seda) na impressora pela primeira vez. O perfil parte do PLA Silk da Anycubic, que já vem com ajustes de seda.',
    intro: 'Vai imprimir com PLA+ Silk dourado e quer o brilho sem fios nem falhas? Veja como criar o perfil dele a partir do PLA Silk da Anycubic, os valores de partida, para que serve cada ajuste e o teste que acerta a temperatura.',
    abas: [
      { nome: 'Perfil do filamento', onde: 'Filamento › botão ⋯ do slot › Editar', intro: 'Cada rolo diferente merece um perfil com o nome dele. Você parte de um perfil parecido e muda só o que é diferente.' },
      { nome: 'Filamento', onde: 'Configurações do filamento › aba Filamento', intro: 'Dados do rolo e temperaturas. Os valores de partida vêm da etiqueta.' },
      { nome: 'Resfriamento', onde: 'Configurações do filamento › aba Resfriamento', intro: 'A ventoinha que esfria a peça enquanto ela é impressa.' },
      { nome: 'Sobrescrever configurações', onde: 'Configurações do filamento › aba Sobrescrever configurações', intro: 'Ajustes da impressora que valem só para este filamento. Marque a caixa ao lado de cada um para liberar.' },
      { nome: 'Calibração', onde: 'Menu Calibração do fatiador', intro: 'Os testes imprimem peças pequenas que mostram o melhor valor para o seu rolo.' },
    ],
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { aba: 'Perfil do filamento', campo: 'Perfil próprio do filamento', onde: 'Filamento › botão ⋯ do slot › Editar. Parta do Anycubic PLA Silk e salve com o nome PLA+ Silk Dourado', valor: 'perfil novo', explica: 'Um perfil com o nome do rolo guarda todos os ajustes dele. Partindo de um perfil parecido, você só muda o que é diferente.' },
        { aba: 'Filamento', campo: 'Temperatura recomendada do bico', onde: 'Filamento › Informações básicas: Mín e Máx da etiqueta', valor: '200 a 230 °C', explica: 'A faixa escrita na etiqueta. O fatiador avisa quando uma temperatura sai dela.' },
        { aba: 'Filamento', campo: 'Preço', onde: 'Filamento › Informações básicas › Preço: quanto você pagou no rolo', valor: 'o seu preço', explica: 'Com o preço do rolo, o fatiador mostra quanto custa o filamento de cada peça.' },
        { aba: 'Filamento', campo: 'Bico na primeira camada', onde: 'Filamento › Temperatura de impressão › Bico › Primeira camada (ponto de partida)', valor: '225 °C', explica: 'Um pouco mais quente na primeira camada ajuda o plástico a grudar na mesa.' },
        { aba: 'Filamento', campo: 'Bico nas outras camadas', onde: 'Filamento › Temperatura de impressão › Bico › Outras camadas (ponto de partida; a torre de temperatura decide)', valor: '215 °C', explica: 'A temperatura do resto da peça. Quente demais escorre e faz fio; fria demais gruda mal entre as camadas.' },
        { aba: 'Filamento', campo: 'Mesa (Placa PEI Texturizada)', onde: 'Filamento › Temperatura da mesa. A etiqueta pede 45 a 65 °C', valor: '55 °C', explica: 'Mesa morna segura a peça durante a impressão. Use a faixa da etiqueta como limite.' },
        { aba: 'Filamento', campo: 'Fluxo volumétrico máximo', onde: 'Filamento › Limitação de fluxo volumétrico (já vem assim no perfil Silk)', valor: '12 mm³/s', explica: 'Quanto plástico o bico consegue derreter por segundo. É ele que limita a velocidade real da impressão.' },
        { aba: 'Resfriamento', campo: 'Ventoinha', onde: 'Resfriamento: 0% na primeira camada e o resto como no perfil Silk', valor: '0% / 60 a 90%', explica: 'Desligada na primeira camada para grudar na mesa; depois esfria cada camada para segurar o formato.' },
        { aba: 'Sobrescrever configurações', campo: 'Retração', onde: 'Sobrescrever configurações › Retração › Comprimento e Velocidade de retração (como no perfil Silk da Anycubic)', valor: '0,6 mm a 30 mm/s', explica: 'Quanto e com que rapidez o filamento volta antes de o bico viajar sem imprimir. Evita fios entre as partes.' },
        { aba: 'Calibração', campo: 'Torre de temperatura', onde: 'Menu Calibração › Temperatura, de 230 a 200 °C', valor: '1 teste', explica: 'Imprime uma torre com faixas de temperatura diferentes. A faixa mais bonita mostra a temperatura certa para o seu rolo.' },
      ],
    }],
    porque: 'O brilho do silk depende de temperatura alta e velocidade moderada: impresso rápido demais, ele fica fosco. Por isso o fluxo volumétrico é mais baixo que o de um PLA comum. A retração curta do perfil Silk da Anycubic evita travar o bico, porque a seda é mais mole.',
    duvidas: [
      { pergunta: 'O que diz a etiqueta do rolo?', resposta: 'PLA+, cor Silk Bright Gold, diâmetro 1,75 mm ± 0,02, bico de 200 a 230 °C, mesa de 45 a 65 °C e 1 kg. A marca não aparece na parte da etiqueta que foi fotografada.' },
      { pergunta: 'Por que não usar a mesma retração do PLA comum?', resposta: 'A Anycubic deixa o perfil Silk da Kobra X com 0,6 mm a 30 mm/s. Retração longa em seda pode travar o bico. Se aparecerem fios, use o Teste de retração antes de subir.' },
      { pergunta: 'A peça saiu fosca. O que ajustar?', resposta: 'Baixe a velocidade das paredes externas ou o fluxo volumétrico, e confira se o bico está na parte de cima da faixa (215 a 225 °C).' },
    ],
    prints: [
      { imagem: 'dicas/pla-silk-dourado-etiqueta.jpg', legenda: 'Etiqueta do rolo: PLA+ Silk Bright Gold, bico 200 a 230 °C, mesa 45 a 65 °C, 1,75 mm, 1 kg' },
    ],
    aviso: 'Temperaturas e mesa acima são ponto de partida (estimativa), ainda não validados com este rolo. Fluxo, ventoinha e retração são os do perfil Anycubic PLA Silk para a Kobra X.',
    convite: 'Filamento silk costuma custar mais que o PLA comum. Coloque o preço do rolo na calculadora e veja quanto custa cada peça.',
  },

  dicaSol3D({
    id: 'sol3d-pla', material: 'PLA', linhas: 'PLA Basic, PLA Lite, PLA Silk, PLA Luminous e PLA Rainbow',
    bico: [190, 230], mesa: [45, 60], velocidade: 300,
    porque: 'A Sol3D indica os mesmos valores para as cinco linhas de PLA. O que muda é o acabamento, então vale um perfil para cada linha: o ajuste fino do Silk não é o mesmo do Basic.',
    duvidas: [
      { pergunta: 'O PLA Silk saiu fosco. O que ajustar?', resposta: 'Diminua a velocidade da parede externa e suba o bico de 5 em 5 °C, sem passar de 230 °C. O brilho do silk aparece mais com o plástico quente e a impressão mais lenta.' },
      { pergunta: 'O PLA Luminous (que brilha no escuro) pede algum cuidado?', resposta: 'O pó que brilha no escuro costuma ser abrasivo e gasta o bico de latão. Se for usar bastante, prefira bico de aço endurecido.' },
      { pergunta: 'A peça está com fios. O que fazer?', resposta: 'Desça o bico de 5 em 5 °C, sem passar de 190 °C, e confira se o rolo não está úmido.' },
    ],
    convite: 'PLA Basic e Silk têm preços diferentes. Coloque o valor do seu rolo na calculadora e veja quanto custa cada peça.',
  }),
  dicaSol3D({
    id: 'sol3d-petg', material: 'PETG', linhas: 'PETG Basic, PETG Luminous e PETG Rainbow',
    bico: [220, 260], mesa: [70, 75], velocidade: 300,
    porque: 'O PETG precisa de bico e mesa mais quentes que o PLA. Usar o perfil de PLA deixa a peça fraca e ela pode soltar da mesa. A Sol3D indica os mesmos valores para as três linhas de PETG.',
    duvidas: [
      { pergunta: 'Em qual placa imprimir?', resposta: 'A Placa PEI Texturizada é a mais indicada. Na lisa ou no vidro, passe uma camada fina de cola bastão, porque o PETG pode grudar demais e estragar a placa.' },
      { pergunta: 'A peça está com muitos fios. O que fazer?', resposta: 'Seque o rolo primeiro, porque PETG úmido solta muito fio. Depois desça o bico de 5 em 5 °C, sem passar de 220 °C.' },
      { pergunta: 'O PETG Luminous (que brilha no escuro) pede algum cuidado?', resposta: 'O pó que brilha no escuro costuma ser abrasivo e gasta o bico de latão. Se for usar bastante, prefira bico de aço endurecido.' },
    ],
    convite: 'PETG usa mesa mais quente e gasta mais energia. Veja na calculadora quanto isso pesa em cada peça.',
  }),
  dicaSol3D({
    id: 'sol3d-tpu', material: 'TPU', linhas: 'TPU',
    bico: [210, 240], mesa: [45, 60], velocidade: 200,
    porque: 'O TPU é flexível: se o extrusor empurra rápido demais, o filamento dobra em vez de sair pelo bico. Por isso o limite do fabricante é menor que o dos outros materiais.',
    duvidas: [
      { pergunta: 'Posso começar direto em 200 mm/s?', resposta: 'Esse é o máximo do fabricante. Comece bem abaixo e suba aos poucos, enquanto a peça sair sem falhas.' },
      { pergunta: 'Dá para usar no AMS ou no ACE?', resposta: 'Filamento mole pode travar no trocador de cores. Confira no manual da sua impressora se ele aceita TPU; na dúvida, use o rolo no suporte externo.' },
      { pergunta: 'Falhas e estalos no bico. O que pode ser?', resposta: 'Provavelmente umidade: o TPU absorve água rápido. Seque o rolo antes de mexer nas temperaturas.' },
    ],
    convite: 'TPU imprime mais devagar e ocupa a máquina por mais tempo. Veja na calculadora quanto essa hora pesa no preço.',
  }),
  dicaSol3D({
    id: 'sol3d-abs', material: 'ABS', linhas: 'ABS',
    bico: [240, 270], mesa: [85, 110], velocidade: 300,
    porque: 'O ABS encolhe bastante ao esfriar. Com vento ou mesa fria, os cantos levantam e a peça pode rachar entre as camadas.',
    duvidas: [
      { pergunta: 'Precisa de impressora fechada?', resposta: 'É o mais indicado, porque segura o calor em volta da peça. Deixe o ambiente ventilado: o ABS solta cheiro forte.' },
      { pergunta: 'Os cantos estão levantando. O que fazer?', resposta: 'Use borda (brim), deixe a ventoinha da peça desligada ou bem baixa e proteja a impressora do vento.' },
    ],
    convite: 'ABS costuma ter mais perda por empenamento. Coloque a sua taxa de falhas na calculadora e veja o custo real.',
  }),

  // ===== Criar e vender com IA =====
  // Sequência de 7 passos numa mesma conversa com o Claude: da ideia ao anúncio. Prompts escritos para o MakerCusto
  // (inspirados num guia que o dono recebeu em 10/12/2026), ligando cada passo ao que o app já faz: Achados, calculadora e Canais de venda.
  {
    id: 'ia-1-achar-produto',
    titulo: 'Claude no 3D, passo 1: achar um produto que já vende',
    tipo: 'Criar e vender com IA',
    quando: 'Antes de desenhar qualquer coisa. Comece por uma peça que as pessoas já compram.',
    variacoes: [{
      fatiador: CLAUDE,
      ajustes: [
        { campo: 'Conversa nova', onde: 'No Claude, pelo site ou pelo app', valor: 'nova' },
        { campo: 'Busca na web', onde: 'Botão + embaixo da caixa de mensagem › Busca na web', valor: 'ligada' },
        { campo: 'Tipos de peça', onde: 'Troque a lista entre [colchetes] pelo que te interessa', valor: 'o seu nicho' },
        { campo: 'Nada de marca', onde: 'Sem logo, marca ou personagem famoso', valor: 'desenho próprio' },
        { campo: 'Escolher uma ideia', onde: 'Responda na mesma conversa com a ideia escolhida', valor: '1 de 3' },
      ],
    }],
    prompt: 'Quero vender peças impressas em 3D pela internet. Pesquise na web 10 produtos pequenos para casa que estão vendendo bem hoje no Brasil, dentro destes tipos: [suporte de cabo, organizador de gaveta, gancho, vaso, peça de prateleira]. Para cada um, me diga a faixa de preço comum, por que as pessoas compram e do que reclamam nas avaliações. Deixe de fora tudo que tem marca, logo ou personagem famoso. No fim, escolha as 3 melhores para quem está começando, explique o motivo e espere eu escolher uma.',
    porque: 'Peça que já vende tem procura comprovada. E as reclamações nas avaliações mostram o que a sua versão precisa fazer melhor.',
    duvidas: [
      { pergunta: 'Os preços que o Claude traz são confiáveis?', resposta: 'São um retrato do que ele achou na web naquele momento. Abra os anúncios que ele citar e confira antes de decidir.' },
      { pergunta: 'Onde guardo os anúncios que achei?', resposta: 'Nos Achados do MakerCusto: cole o link do anúncio e, se tiver, o do STL. Lá você vê se vale produzir.' },
    ],
    aviso: 'Peça com marca, logo ou personagem famoso pode ser derrubada pela plataforma e dar problema de direito autoral.',
    convite: 'Achou uma ideia? Antes de produzir, veja quanto ela custa de verdade para você imprimir.',
  },
  {
    id: 'ia-2-medidas',
    titulo: 'Claude no 3D, passo 2: foto e link para tirar as medidas',
    tipo: 'Criar e vender com IA',
    quando: 'Com a ideia escolhida, antes de modelar. Na mesma conversa do passo 1.',
    variacoes: [{
      fatiador: CLAUDE,
      ajustes: [
        { campo: 'Mesma conversa', onde: 'Continue a conversa do passo 1', valor: 'mesma' },
        { campo: 'Foto da peça', onde: 'Botão + › foto do celular ou print de um produto', valor: 'anexada' },
        { campo: 'Link de onde encaixa', onde: 'Página da prateleira, mesa ou produto, colada no prompt', valor: 'colado' },
        { campo: 'Medir o que faltar', onde: 'Régua ou paquímetro', valor: 'em mm' },
        { campo: 'Resumo do projeto', onde: 'Leia as 5 linhas antes de seguir', valor: 'conferido' },
      ],
    }],
    prompt: 'Segue a foto de [o objeto] e o link de [onde ele vai encaixar: prateleira, mesa ou produto]: [link]. Leia as medidas na página. Liste cada medida que você vai usar, em milímetros: largura, profundidade, altura e espessura da parede. Se faltar alguma, me peça para medir; não invente. Depois resuma o projeto em 5 linhas para eu conferir antes de você montar qualquer coisa.',
    porque: 'Medida chutada é o motivo número um de peça que não encaixa. Pedir a lista antes obriga a IA a mostrar de onde tirou cada número.',
    duvidas: [
      { pergunta: 'A loja não mostra a espessura da prateleira. E agora?', resposta: 'Meça com paquímetro (ou régua) e mande o número em milímetros. É por isso que o prompt pede para a IA perguntar em vez de chutar.' },
    ],
    aviso: 'Nem toda loja mostra todas as medidas. Na dúvida, meça.',
  },
  {
    id: 'ia-3-gerar-stl',
    titulo: 'Claude no 3D, passo 3: gerar o arquivo STL com código',
    tipo: 'Criar e vender com IA',
    quando: 'Depois de conferir as medidas. Na mesma conversa.',
    variacoes: [{
      fatiador: CLAUDE,
      ajustes: [
        { campo: 'Criar arquivos', onde: 'Configurações › Capacidades › criar e editar arquivos (execução de código)', valor: 'ligado' },
        { campo: 'Espessura da parede', onde: 'No prompt', valor: '2 mm ou mais' },
        { campo: 'Medidas no topo do código', onde: 'No prompt: medidas como variáveis', valor: 'pedido' },
        { campo: 'Quatro vistas', onde: 'Frente, lado, cima e baixo, olhadas com calma', valor: 'conferidas' },
        { campo: 'Plano B: OpenSCAD', onde: 'Se o STL não aparecer para baixar, peça o código em OpenSCAD', valor: 'se precisar', opcional: true },
      ],
    }],
    prompt: 'Agora monte o modelo 3D com código. Siga o visual da foto, inclusive a textura de fora. Crie um encaixe para prender [na beirada da prateleira]. Paredes com no mínimo 2 mm e cantos arredondados. Deixe todas as medidas como variáveis no topo do código. Exporte um arquivo STL para eu baixar e me mostre 4 imagens do modelo geradas pelo código: frente, lado, cima e baixo.',
    porque: 'A IA não desenha como um programa de CAD: ela escreve código que gera a peça e devolve o arquivo. Por isso as vistas são desenhos do código, não fotos. Com as medidas em variáveis, outro tamanho é só trocar os números e pedir um STL novo.',
    duvidas: [
      { pergunta: 'O que é OpenSCAD?', resposta: 'Um programa grátis que transforma código em peça 3D. Cole o código, gere a peça (F6) e exporte o STL.' },
      { pergunta: 'Serve para qualquer peça?', resposta: 'Vai bem em peça funcional e geométrica: suporte, caixa, gancho, encaixe, organizador. Personagem e forma orgânica não são o forte.' },
    ],
    aviso: 'Antes de imprimir, abra o STL no fatiador e confira as medidas com a régua do próprio programa.',
  },
  {
    id: 'ia-4-sem-suporte',
    titulo: 'Claude no 3D, passo 4: conferir para imprimir sem suporte',
    tipo: 'Criar e vender com IA',
    quando: 'Antes da primeira impressão do STL que a IA gerou.',
    variacoes: [{
      fatiador: CLAUDE,
      ajustes: [
        { campo: 'Sem suporte', onde: 'Nenhuma parte inclinada mais que 45 graus', valor: '45° no máximo' },
        { campo: 'Lado para baixo', onde: 'A IA indica qual face vai na mesa', valor: 'fundo reto' },
        { campo: 'Abrir no fatiador', onde: 'Orca, Bambu Studio, Anycubic Slicer Next ou o da sua impressora', valor: 'STL importado' },
        { campo: 'Configurações sugeridas', onde: 'Camada, preenchimento, paredes e material', valor: 'ponto de partida' },
        { campo: 'Tempo e gramas reais', onde: 'O que o fatiador mostra depois de fatiar', valor: 'na calculadora' },
      ],
    }],
    prompt: 'Confira o modelo para impressão 3D antes de eu imprimir. Ele precisa sair sem suporte: nenhuma parte inclinada mais que 45 graus e o fundo reto na mesa. Diga qual lado vai para baixo. Sugira altura de camada, preenchimento, número de paredes, material e uma estimativa de tempo. Se alguma parte puder falhar, corrija o modelo, mande um STL novo e liste o que mudou.',
    porque: 'Suporte gasta filamento e tempo e deixa marca na peça. E o tempo que a IA dá é estimativa: o número certo de tempo e gramas é o que o fatiador mostra.',
    aviso: 'Use no preço o tempo e as gramas do fatiador, não os da IA.',
    convite: 'Fatiou? Coloque o tempo e as gramas na calculadora e veja o custo real da peça.',
  },
  {
    id: 'ia-5-ajustar-e-kit',
    titulo: 'Claude no 3D, passo 5: ajustar depois do teste e montar o kit',
    tipo: 'Criar e vender com IA',
    quando: 'Depois da primeira impressão. Ela é um teste.',
    variacoes: [{
      fatiador: CLAUDE,
      ajustes: [
        { campo: 'Foto da peça no lugar', onde: 'Botão + › foto', valor: 'anexada' },
        { campo: 'O que ficou errado', onde: 'Troque o que está entre [colchetes]', valor: 'um problema por vez' },
        { campo: 'Medidas antes e depois', onde: 'A IA lista cada mudança', valor: 'listadas' },
        { campo: 'Imprimir de novo', onde: 'Até encaixar', valor: 'encaixou' },
        { campo: 'Nome do arquivo final', onde: 'Ex.: suporte-cabo-v3.stl', valor: 'com versão' },
      ],
    }],
    prompt: 'Imprimi. Segue a foto e o problema: [apertado demais / folgado / balança / textura lisa demais]. Mude só o necessário e me diga cada medida antes e depois. Mande o STL novo. Quando eu confirmar que encaixou, faça 3 versões para vender em kit: pequena, média e grande, com o mesmo visual, e estime o tempo e as gramas de cada uma.',
    porque: 'Mudar uma coisa por vez mostra o que resolveu. E o kit de tamanhos aumenta o valor da venda sem desenhar nada do zero.',
    duvidas: [
      { pergunta: 'Como coloco o kit no MakerCusto?', resposta: 'Fatie cada tamanho, calcule cada um e use o kit em Canais de venda para ver o preço do conjunto.' },
    ],
    convite: 'Três tamanhos, três custos diferentes. Calcule cada um antes de montar o preço do kit.',
  },
  {
    id: 'ia-6-anuncio',
    titulo: 'Claude no 3D, passo 6: anúncio para cada marketplace',
    tipo: 'Criar e vender com IA',
    quando: 'Com a peça testada, o custo calculado e as fotos de verdade.',
    variacoes: [{
      fatiador: CLAUDE,
      ajustes: [
        { campo: 'Plataforma', onde: 'Troque [colchetes]: Mercado Livre, Shopee, TikTok Shop ou Elo7', valor: 'uma por vez' },
        { campo: 'Busca na web', onde: 'Botão + › Busca na web (regras mudam)', valor: 'ligada' },
        { campo: 'Custo da peça', onde: 'O custo calculado no MakerCusto', valor: 'valor real' },
        { campo: 'Taxas', onde: 'Página oficial da plataforma ou Canais de venda', valor: 'conferidas' },
        { campo: 'Fotos', onde: 'Da peça impressa, com luz de janela', valor: '7 fotos' },
      ],
    }],
    prompt: 'Escreva o anúncio deste produto para [Mercado Livre]. Pesquise na web as regras atuais de título e de fotos dessa plataforma e siga. Quero: título com as palavras que o comprador digita na busca; descrição com medidas, material, cores e cuidados; e a lista de 7 fotos que devo tirar, dizendo o que cada uma mostra. O custo de produção da peça é R$ [custo do MakerCusto], a embalagem custa R$ [embalagem] e o frete fica em R$ [frete]. Com as taxas atuais da plataforma, mostre quanto sobra por venda.',
    porque: 'A IA não sabe quanto custa a sua energia, o desgaste da máquina e as falhas. Por isso o prompt já leva o custo que você calculou: a conta de quanto sobra parte de um número real.',
    duvidas: [
      { pergunta: 'Posso usar o mesmo texto em todas as plataformas?', resposta: 'Melhor não. Cada uma tem limite de título, regras de foto e taxas próprias. Rode o prompt uma vez para cada plataforma.' },
    ],
    aviso: 'Confira as taxas na página oficial da plataforma antes de fechar o preço. As fotos são suas, da peça de verdade.',
    convite: 'O preço do anúncio começa no custo certo. Calcule grátis e veja quanto sobra em cada canal.',
  },
  {
    id: 'ia-7-plano-30-dias',
    titulo: 'Claude no 3D, passo 7: plano dos primeiros 30 dias',
    tipo: 'Criar e vender com IA',
    quando: 'Com o primeiro produto anunciado ou quase.',
    variacoes: [{
      fatiador: CLAUDE,
      ajustes: [
        { campo: 'Busca na web', onde: 'Botão + › Busca na web', valor: 'ligada' },
        { campo: 'Sem impressora ainda', onde: 'Deixe a parte entre [colchetes] no prompt', valor: 'se for o caso', opcional: true },
        { campo: 'Números marcados como chute', onde: 'A IA indica quais são estimativa', valor: 'marcados' },
        { campo: 'O que medir', onde: 'Visitas, vendas e avaliações', valor: 'toda semana' },
      ],
    }],
    prompt: 'Monte um plano de 30 dias para essa loja, semana a semana: 5 produtos novos, fotos, anúncios e as primeiras avaliações. Diga quantos produtos anunciar e o que medir toda semana para saber o que repetir. [Se eu ainda não tiver impressora: pesquise na web 3 serviços de impressão 3D por encomenda, compare preço e prazo e mostre quanto sobra por venda.] Marque quais números são estimativa.',
    porque: 'Um plano semana a semana tira a loja do improviso. Medir toda semana mostra quais produtos repetir e quais largar.',
    aviso: 'Plano é ponto de partida, não garantia de venda. Confira os números com o que acontecer nas primeiras semanas.',
  },
]

const sem = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Busca no título, sintoma, quando usar, ajustes e dúvidas. Sem texto, devolve tudo. */
/** Nome em inglês dos termos do fatiador (as dicas usam o fatiador em português do Brasil, 14/12/2026).
 * Serve para a busca achar a dica por quem usa o fatiador em inglês. Base para uma opção de idioma no futuro. */
export const NOMES_EN: Record<string, string> = {
  'Processo': 'Process', 'Qualidade': 'Quality', 'Resistência': 'Strength', 'Suporte': 'Support', 'Resfriamento': 'Cooling',
  'Borda': 'Brim', 'Cavilha': 'Dowel', 'Pino': 'Plug', 'Plugue': 'Snap', 'Cauda de andorinha': 'Dovetail', 'Cortar': 'Cut',
  'Alisamento': 'Ironing', 'Cascas de interface': 'Interface shells', 'Costura': 'Seam', 'Costura em bisel': 'Scarf joint seam', 'Textura difusa': 'Fuzzy skin',
  'Placa PEI Texturizada': 'Textured PEI', 'Placa PEI Lisa': 'Smooth PEI', 'Placa Fria': 'Cool Plate', 'Placa de Engenharia': 'Engineering Plate',
  'Torre de purga': 'Prime tower', 'Volumes de Purga': 'Flushing volumes', 'Opções de Purga': 'Flush options', 'Ângulo limiar': 'Threshold angle',
  'Preenchimento esparso': 'Sparse infill', 'Voltas da parede': 'Wall loops', 'Gerador de paredes': 'Wall generator', 'Altura da camada': 'Layer height',
  'Compensação de pé de elefante': 'Elephant foot compensation', 'Compensação de furos XY': 'X-Y hole compensation',
  'Sobrescrever configurações': 'Setting overrides', 'Retração': 'Retraction', 'Evitar atravessar paredes': 'Avoid crossing walls',
  'Pré-visualizar': 'Preview', 'Calibração': 'Calibration', 'Altura de Camada Variável': 'Variable layer height',
}
const EN = Object.entries(NOMES_EN).map(([pt, en]) => [sem(pt), en] as const)

export function buscarDicas(lista: Dica[], q: string): Dica[] {
  const termo = sem(q.trim())
  if (!termo) return lista
  return lista.filter((d) => {
    const texto = sem([
      d.titulo, d.tipo, d.sintoma ?? '', d.quando, d.caso ? `caso real ${d.caso.aconteceu} ${d.caso.pista ?? ''} ${d.caso.causa}` : '',
      ...d.variacoes.flatMap((v) => [v.fatiador, ...v.ajustes.map((a) => `${a.campo} ${a.onde}`)]),
      ...(d.duvidas ?? []).map((x) => x.pergunta), d.prompt ?? '',
    ].join(' '))
    return texto.includes(termo) || EN.some(([pt, en]) => texto.includes(pt) && sem(en).includes(termo))
  })
}
