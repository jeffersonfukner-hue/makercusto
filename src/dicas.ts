/** Dicas em formato de card de configuração: cada ajuste é uma linha de checklist (campo, onde fica, valor). */
export const TIPOS_DICA = ['Primeira camada', 'Acabamento', 'Cortar e emendar', 'Peças funcionais', 'Multicor', 'Ajustes e cuidados'] as const
export type TipoDica = (typeof TIPOS_DICA)[number]

export type Ajuste = { campo: string; onde: string; valor: string; opcional?: boolean }
/** O mesmo ajuste pode ter caminhos diferentes em cada fatiador. Sem diferença, uma variação só. */
export type Variacao = { fatiador: string; ajustes: Ajuste[] }
export type Print = { imagem: string; legenda: string }
/** Perguntas de quem está começando, respondidas dentro do próprio card. */
export type Duvida = { pergunta: string; resposta: string }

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
  aviso?: string
  /** Frase do convite para a calculadora, ligada ao assunto da dica. Sem ela, vale o convite padrão. */
  convite?: string
}

export const CONVITE_PADRAO = 'Sabe quanto custa de verdade cada peça que você imprime? Filamento, energia, desgaste e falhas, tudo na conta.'

/** Família Orca: o Anycubic Slicer Next e o Bambu Studio derivam do mesmo código, os nomes costumam ser iguais. */
const ORCA = 'Anycubic Slicer Next, Orca e Bambu Studio'
/** Ajustes feitos fora do fatiador (na mesa, na peça, no filamento). */
const BANCADA = 'Na bancada'

export const DICAS: Dica[] = [
  // ===== Primeira camada =====
  {
    id: 'peca-nao-gruda',
    titulo: 'Peça não gruda na mesa',
    tipo: 'Primeira camada',
    sintoma: 'A primeira camada solta, arrasta ou vira um bolo no bico.',
    quando: 'Logo no começo da impressão, antes de perder tempo e filamento.',
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Limpar a mesa', onde: 'Na bancada: água com detergente, secar bem; álcool isopropílico entre uma impressão e outra', valor: 'sem gordura' },
        { campo: 'Tipo de mesa no fatiador', onde: 'Seletor da mesa (Plate type), ao lado da impressora', valor: 'igual à mesa instalada' },
        { campo: 'Temperatura da mesa', onde: 'Filamento › Bed temperature', valor: 'a do rolo (PLA 55–65 °C)' },
        { campo: 'Velocidade da 1ª camada', onde: 'Process › Speed › First layer speed', valor: 'mais baixa' },
        { campo: 'Calibrar a altura do bico', onde: 'Na impressora: nivelamento automático ou Z-offset', valor: 'linha achatada, sem raspar' },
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
    id: 'cantos-levantando',
    titulo: 'Cantos levantando (warping)',
    tipo: 'Primeira camada',
    sintoma: 'As pontas da peça descolam e entortam para cima.',
    quando: 'Peças grandes, compridas ou com cantos retos, principalmente em PETG, ABS e ASA.',
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Brim (borda)', onde: 'Process › Others › Brim type', valor: 'Outer brim only' },
        { campo: 'Largura do brim', onde: 'Process › Others › Brim width', valor: '5 a 8 mm' },
        { campo: 'Temperatura da mesa', onde: 'Filamento › Bed temperature', valor: 'no máximo do rolo' },
        { campo: 'Ventilador nas primeiras camadas', onde: 'Filamento › Cooling › No cooling for the first', valor: '2 a 3 camadas' },
        { campo: 'Sem vento', onde: 'Na bancada: longe de janela, ventilador e ar-condicionado; tampa fechada se tiver', valor: 'ambiente parado' },
      ],
    }],
    porque: 'O plástico encolhe ao esfriar. Se a borda esfria mais rápido que o meio, ela puxa a ponta para cima. O brim aumenta a área grudada e segura os cantos.',
    duvidas: [
      { pergunta: 'O brim estraga a peça?', resposta: 'Não. Ele sai com a unha ou um estilete. Use "Outer brim only" para não ficar brim dentro de furos.' },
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
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Elephant foot compensation', onde: 'Process › Quality › Precision', valor: '0,1 a 0,2 mm' },
        { campo: 'Temperatura da mesa', onde: 'Filamento › Bed temperature', valor: 'baixar 5 °C', opcional: true },
        { campo: 'Altura do bico', onde: 'Na impressora: Z-offset', valor: 'conferir se não está baixo demais', opcional: true },
      ],
    }],
    porque: 'A primeira camada é esmagada de propósito para grudar, e o peso das camadas de cima ainda espalha um pouco o plástico mole.',
    duvidas: [{ pergunta: 'Posso só lixar depois?', resposta: 'Pode, ou chanfrar a borda de baixo no desenho (0,5 mm). Mas a compensação resolve sem trabalho extra.' }],
  },

  // ===== Acabamento =====
  {
    id: 'superficie-lisa-relevo',
    titulo: 'Superfície lisa antes de imprimir relevo em outra cor',
    tipo: 'Acabamento',
    quando: 'Peça com relevo ou texto em outra cor por cima de uma face plana.',
    variacoes: [{
      fatiador: 'Anycubic Slicer Next',
      ajustes: [
        { campo: 'Interface shells', onde: 'Process › Objects › Multimaterial › Advanced (ou em Global, se não aparecer em Objects)', valor: 'marcado' },
        { campo: 'Ironing type', onde: 'Process › Objects › Quality › Ironing', valor: 'All top surfaces' },
      ],
    }],
    porque: 'O Interface shells fecha a camada entre as cores e o Ironing passa o bico quente por cima da última camada. Assim a face fica uniforme antes do relevo.',
    prints: [
      { imagem: 'dicas/interface-shells.png', legenda: 'Interface shells marcado em Advanced' },
      { imagem: 'dicas/ironing.png', legenda: 'Ironing type em All top surfaces' },
    ],
    aviso: 'Fatie de novo e confira a última camada na pré-visualização antes de imprimir.',
  },
  {
    id: 'topo-liso-ironing',
    titulo: 'Topo liso com passada de ferro (Ironing)',
    tipo: 'Acabamento',
    sintoma: 'A face de cima fica com riscos e linhas aparentes.',
    quando: 'Tampas, placas, chaveiros e qualquer peça com face de cima plana e à mostra.',
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Ironing type', onde: 'Process › Quality › Ironing', valor: 'Top surfaces' },
        { campo: 'Top shell layers', onde: 'Process › Strength › Top/bottom shells', valor: '5 ou mais' },
        { campo: 'Conferir na pré-visualização', onde: 'Fatiar › Preview, última camada', valor: 'passada extra no topo' },
      ],
    }],
    porque: 'O bico passa de novo sobre a última camada, quase sem soltar plástico, e alisa as linhas. Mais camadas de topo deixam a base firme para essa passada.',
    duvidas: [
      { pergunta: 'Qual a diferença entre Top surfaces e All top surfaces?', resposta: 'Top surfaces alisa só a face mais alta. All top surfaces alisa todas as faces de cima, inclusive degraus no meio da peça.' },
      { pergunta: 'Funciona em face curva?', resposta: 'Não. Só em face plana. Em face inclinada pode até piorar.' },
    ],
    aviso: 'Aumenta o tempo de impressão. Use só nas peças em que o topo aparece.',
  },
  {
    id: 'costura-aparente',
    titulo: 'Costura vertical aparente (Z seam)',
    tipo: 'Acabamento',
    sintoma: 'Uma linha de pontinhos ou um risco vertical de cima a baixo na lateral da peça.',
    quando: 'Peças redondas, vasos, figuras e qualquer lateral lisa à mostra.',
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Seam position', onde: 'Process › Quality › Seam', valor: 'Back (atrás) ou Aligned' },
        { campo: 'Girar a peça', onde: 'Vista 3D: deixe a face que não aparece virada para trás', valor: 'costura escondida' },
        { campo: 'Scarf joint seam', onde: 'Process › Quality › Seam', valor: 'Contour', opcional: true },
        { campo: 'Seam position Random', onde: 'Process › Quality › Seam', valor: 'Random', opcional: true },
      ],
    }],
    porque: 'Toda camada começa e termina em algum ponto. Esse ponto empilhado vira a costura. Não dá para eliminar, mas dá para esconder em um canto, atrás da peça, ou suavizar.',
    duvidas: [
      { pergunta: 'Qual escolher?', resposta: 'Peça com cantos: Aligned, porque a costura vai para o canto. Peça redonda: Back e gire a peça para esconder. Random espalha os pontos pela peça inteira; some a linha, mas a superfície fica levemente áspera.' },
      { pergunta: 'O que é o Scarf joint?', resposta: 'Uma emenda em rampa, que sobrepõe o começo e o fim da volta. Disfarça bem a costura, mas aumenta um pouco o tempo. Se não aparecer no seu fatiador, atualize a versão.' },
    ],
  },
  {
    id: 'esconder-linhas-camada',
    titulo: 'Esconder as linhas de camada',
    tipo: 'Acabamento',
    sintoma: 'As camadas aparecem como "degraus" nas laterais e nas curvas.',
    quando: 'Peças decorativas, cabos, caixas e peças que vão ser vendidas.',
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Fuzzy skin (textura)', onde: 'Process › Others › Fuzzy skin', valor: 'Contour (só por fora)' },
        { campo: 'Altura de camada variável', onde: 'Com a peça selecionada: botão Variable layer height › Adaptive', valor: 'camada fina nas curvas', opcional: true },
        { campo: 'Altura de camada', onde: 'Process › Quality › Layer height', valor: '0,12 mm', opcional: true },
      ],
    }],
    porque: 'Duas saídas: ou você esconde a linha com textura (Fuzzy skin), ou deixa a camada mais fina onde ela mais aparece, que são as curvas suaves.',
    duvidas: [
      { pergunta: 'O Fuzzy skin estraga furos e encaixes?', resposta: 'Se aplicar em todas as paredes, sim. Com "Contour" ele age só no contorno de fora, e furos e encaixes ficam lisos.' },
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
        { campo: 'Temperatura do bico', onde: 'Filamento › Nozzle temperature', valor: 'baixar 5 °C por vez' },
        { campo: 'Teste de retração', onde: 'Menu Calibration › Retraction test', valor: 'menor retração sem fios' },
        { campo: 'Retraction length', onde: 'Filamento › Setting overrides › Retraction length', valor: 'o valor do teste' },
        { campo: 'Avoid crossing walls', onde: 'Process › Quality › Walls and surfaces', valor: 'marcado', opcional: true },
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
    id: 'suporte-facil-de-tirar',
    titulo: 'Suporte fácil de tirar e só onde precisa',
    tipo: 'Acabamento',
    sintoma: 'O suporte gruda na peça, deixa marca ou aparece onde não precisa.',
    quando: 'Peças com partes no ar: braços, pontes, tetos e saliências.',
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Enable support', onde: 'Process › Support', valor: 'marcado' },
        { campo: 'Type', onde: 'Process › Support', valor: 'tree (auto)' },
        { campo: 'Pintar suporte', onde: 'Com a peça selecionada: ferramenta Support painting', valor: 'só nas áreas certas', opcional: true },
        { campo: 'Threshold angle', onde: 'Process › Support', valor: '30° a 40°', opcional: true },
        { campo: 'Girar a peça', onde: 'Vista 3D: botão de orientação automática ou manual', valor: 'menos áreas no ar' },
      ],
    }],
    porque: 'O suporte em árvore toca a peça em poucos pontos e sai mais fácil. Girar a peça, às vezes, elimina a necessidade de suporte.',
    duvidas: [
      { pergunta: 'O que é o Threshold angle?', resposta: 'O ângulo a partir do qual o fatiador põe suporte. Quanto menor o número, menos suporte. A maioria das impressoras imprime bem até uns 45° sem suporte.' },
      { pergunta: 'Posso usar outro material só no contato com a peça?', resposta: 'Com multicor, sim: PETG como interface em peça de PLA (e o contrário) quase não gruda. É um ajuste avançado em Support › Support/raft interface.' },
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
        { campo: 'Abrir a ferramenta Cut', onde: 'Selecione a peça e aperte a tecla C (ou o ícone de faca na barra de cima)', valor: 'plano de corte aparece' },
        { campo: 'Posicionar o corte', onde: 'Arraste a seta ou digite a altura; gire o plano pelos anéis', valor: 'onde a emenda some' },
        { campo: 'Conectores', onde: 'Botão Add connectors (veja as dicas de Dowel e Plug)', valor: 'se for colar ou encaixar', opcional: true },
        { campo: 'Deitar a face cortada', onde: 'Opção Place on cut, na parte de cima e na de baixo', valor: 'face do corte na mesa' },
        { campo: 'Confirmar', onde: 'Botão Perform cut', valor: 'duas peças na lista' },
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
    titulo: 'Emenda com pino solto (Dowel)',
    tipo: 'Cortar e emendar',
    quando: 'Você quer alinhar as duas partes com precisão. É o conector mais fácil de acertar.',
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Add connectors', onde: 'Ferramenta Cut (tecla C) › Add connectors', valor: 'aberto' },
        { campo: 'Type', onde: 'Nas opções do conector', valor: 'Dowel' },
        { campo: 'Shape', onde: 'Nas opções do conector', valor: 'Square (quadrado) ou Prism' },
        { campo: 'Tamanho e profundidade', onde: 'Nas opções do conector', valor: 'pino grosso, 1/3 da espessura' },
        { campo: 'Tolerance', onde: 'Nas opções do conector', valor: '0,2 mm' },
        { campo: 'Clicar na face do corte', onde: 'Um clique para cada pino; pelo menos 2, longe da borda', valor: '2 pinos ou mais' },
        { campo: 'Confirmar', onde: 'Botão Confirm connectors e depois Perform cut', valor: 'pinos separados na lista' },
      ],
    }],
    porque: 'O Dowel faz furo nas duas metades e imprime o pino como peça à parte. Como o pino é impresso deitado, ele fica forte e não quebra na camada. Dois pinos impedem que a peça gire.',
    duvidas: [
      { pergunta: 'Por que pino quadrado e não redondo?', resposta: 'O quadrado não gira, imprime melhor e aceita uma folga um pouco maior. O redondo pode sair oval por causa das camadas.' },
      { pergunta: 'O pino ficou apertado ou frouxo. E agora?', resposta: 'Apertado: aumente o Tolerance (0,25 a 0,3). Frouxo: diminua (0,1 a 0,15) ou use cola. Imprima um teste pequeno antes da peça grande.' },
      { pergunta: 'Preciso colar mesmo com pino?', resposta: 'Para peça de enfeite, o pino só alinha e a cola segura. Para desmontar depois, deixe a folga menor e não cole.' },
    ],
    aviso: 'Os pinos aparecem como peças separadas. Não apague da placa, eles são impressos junto.',
  },
  {
    id: 'emenda-com-plug',
    titulo: 'Emenda com pino fixo (Plug)',
    tipo: 'Cortar e emendar',
    quando: 'Você não quer pino solto: um lado já sai com o pino e o outro com o furo.',
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Add connectors', onde: 'Ferramenta Cut (tecla C) › Add connectors', valor: 'aberto' },
        { campo: 'Type', onde: 'Nas opções do conector', valor: 'Plug' },
        { campo: 'Shape', onde: 'Nas opções do conector', valor: 'Square ou Prism' },
        { campo: 'Tolerance', onde: 'Nas opções do conector', valor: '0,2 mm' },
        { campo: 'Clicar na face do corte', onde: 'Pelo menos 2 plugs, longe da borda', valor: '2 plugs ou mais' },
        { campo: 'Conferir a orientação', onde: 'Depois do corte: a parte com o pino deve ficar com o pino para cima', valor: 'pino em pé' },
      ],
    }],
    porque: 'O pino nasce colado em uma das metades, então não tem peça solta para perder. Em troca, ele é impresso em pé e fica mais fraco na camada.',
    duvidas: [
      { pergunta: 'Plug ou Dowel?', resposta: 'Dowel quando a peça precisa de força ou precisão. Plug quando é enfeite e você quer menos peças para montar.' },
      { pergunta: 'O plug quebrou ao encaixar. Por quê?', resposta: 'Pino em pé quebra entre as camadas. Use um plug maior, folga um pouco maior, ou troque por Dowel.' },
      { pergunta: 'Por que a parte com o plug precisa de suporte?', resposta: 'Se a face com o pino ficar virada para a mesa, o pino fica no ar. Deixe essa face para cima.' },
    ],
  },
  {
    id: 'emenda-encaixe-snap-dovetail',
    titulo: 'Encaixe sem cola (Snap e rabo de andorinha)',
    tipo: 'Cortar e emendar',
    quando: 'Peça que você quer montar e desmontar, como brinquedo, organizador ou caixa grande.',
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Encaixe de pressão', onde: 'Ferramenta Cut › Add connectors › Type', valor: 'Snap' },
        { campo: 'Rabo de andorinha', onde: 'Ferramenta Cut › modo Dovetail', valor: 'em vez de Planar', opcional: true },
        { campo: 'Folga', onde: 'Tolerance nas opções', valor: '0,2 a 0,3 mm' },
        { campo: 'Imprimir um teste', onde: 'Corte uma peça pequena com o mesmo encaixe', valor: 'encaixa sem forçar' },
      ],
    }],
    porque: 'O Snap tem abas que flexionam e travam. O rabo de andorinha desliza e prende. Os dois dispensam cola, mas dependem de folga certa.',
    duvidas: [
      { pergunta: 'O Snap quebra fácil?', resposta: 'Em PLA, se ficar justo demais, sim, porque o PLA é rígido. PETG flexiona mais e aguenta melhor.' },
      { pergunta: 'Não acho o modo Dovetail.', resposta: 'Ele existe no Bambu Studio e nas versões recentes do Orca. Se não aparecer no seu fatiador, use Dowel.' },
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
        { campo: 'Face lisa', onde: 'Imprima as faces da emenda deitadas na mesa (Place on cut)', valor: 'faces planas' },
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
        { campo: 'Teste de tolerância', onde: 'Fatiador: menu Calibration › Tolerance test', valor: 'ver qual folga sua impressora pede' },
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
        { campo: 'X-Y hole compensation', onde: 'Process › Quality › Precision', valor: '0,05 a 0,15 mm' },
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
    tipo: 'Peças funcionais',
    sintoma: 'A peça quebra ou racha no uso, geralmente "na camada".',
    quando: 'Suportes, ganchos, presilhas, peças de máquina e tudo que leva força.',
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: 'Wall loops (paredes)', onde: 'Process › Strength › Walls', valor: '3 a 4' },
        { campo: 'Top e bottom shell layers', onde: 'Process › Strength › Top/bottom shells', valor: '5' },
        { campo: 'Sparse infill density', onde: 'Process › Strength › Sparse infill', valor: '20 a 30%' },
        { campo: 'Sparse infill pattern', onde: 'Process › Strength › Sparse infill', valor: 'Gyroid' },
        { campo: 'Orientação', onde: 'Vista 3D: deite a peça para a força ir ao longo das camadas', valor: 'força ao longo da camada' },
      ],
    }],
    porque: 'A força está nas paredes, não no preenchimento. E a peça é muito mais fraca entre uma camada e outra do que ao longo dela, por isso a posição na mesa muda tudo.',
    duvidas: [
      { pergunta: 'Preenchimento 100% não é o mais forte?', resposta: 'É mais pesado e demora muito, mas ganha pouco. Mais paredes dão quase a mesma força com bem menos filamento.' },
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
        { campo: 'Paredes em volta do furo', onde: 'Fatiador: Process › Strength › Wall loops', valor: '3 ou mais' },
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
        { campo: 'Achar a camada', onde: 'Fatiar › Preview: suba o controle de camadas até a última camada antes de fechar a cavidade', valor: 'cavidade aberta' },
        { campo: 'Adicionar pausa', onde: 'Clique com o botão direito no "+" do controle de camadas › Add pause', valor: 'pausa na camada certa' },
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
        { campo: 'Prime tower (torre de purga)', onde: 'Process › Global › Multimaterial', valor: 'ligada' },
        { campo: 'Peça de purga na placa', onde: 'Adicione a peça e dê um filamento qualquer a ela', valor: 'cor não importa' },
        { campo: 'Flush into this object', onde: 'Botão direito na peça de purga › Flush Options', valor: 'marcado' },
        { campo: "Flush into objects' infill", onde: 'Botão direito na peça principal › Flush Options', valor: 'marcado', opcional: true },
        { campo: 'Altura da peça de purga', onde: 'Vista 3D › tamanho da peça', valor: '≥ peça principal' },
        { campo: 'Print sequence', onde: 'Process › Others', valor: 'By layer' },
        { campo: 'Conferir o resultado', onde: 'Fatiar › resumo de filamento (purga ou Flushed)', valor: 'menor que antes' },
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
        { campo: "Flush into objects' infill", onde: 'Botão direito na peça › Flush Options', valor: 'marcado' },
        { campo: 'Volumes de purga', onde: 'Botão Flushing volumes, ao lado dos filamentos do projeto', valor: 'multiplicador menor, testando' },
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
    id: 'calibrar-filamento-novo',
    titulo: 'Calibrar um filamento novo (na ordem certa)',
    tipo: 'Ajustes e cuidados',
    sintoma: 'Um rolo novo imprime pior que o anterior, com fios, falhas ou cantos inchados.',
    quando: 'Ao trocar de marca de filamento ou quando a qualidade cai sem motivo.',
    variacoes: [{
      fatiador: ORCA,
      ajustes: [
        { campo: '1. Temperatura', onde: 'Menu Calibration › Temperature', valor: 'andar com melhor acabamento' },
        { campo: '2. Fluxo', onde: 'Menu Calibration › Flow rate', valor: 'quadrado mais liso' },
        { campo: '3. Pressure advance', onde: 'Menu Calibration › Pressure advance', valor: 'cantos mais retos' },
        { campo: '4. Retração', onde: 'Menu Calibration › Retraction test', valor: 'menos fios' },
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
]

const sem = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Busca no título, sintoma, quando usar, ajustes e dúvidas. Sem texto, devolve tudo. */
export function buscarDicas(lista: Dica[], q: string): Dica[] {
  const termo = sem(q.trim())
  if (!termo) return lista
  return lista.filter((d) => sem([
    d.titulo, d.tipo, d.sintoma ?? '', d.quando,
    ...d.variacoes.flatMap((v) => v.ajustes.map((a) => `${a.campo} ${a.onde}`)),
    ...(d.duvidas ?? []).map((x) => x.pergunta),
  ].join(' ')).includes(termo))
}
