/** Dicas em formato de card de configuração: cada ajuste é uma linha de checklist (campo, onde fica, valor). */
export const TIPOS_DICA = ['Acabamento', 'Multicor'] as const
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
  quando: string
  variacoes: Variacao[]
  porque?: string
  duvidas?: Duvida[]
  prints?: Print[]
  aviso?: string
}

export const DICAS: Dica[] = [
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
    id: 'peca-como-torre-de-purga',
    titulo: 'Usar uma peça como torre de purga',
    tipo: 'Multicor',
    quando: 'Impressão com troca de cor e uma peça em que a cor não importa (calço, peça interna, bloco de teste, caixa organizadora).',
    variacoes: [{
      fatiador: 'Anycubic Slicer Next, Orca e Bambu Studio',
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
      { pergunta: 'Posso desligar a torre e deixar só a peça no lugar dela?', resposta: 'Não. Nesses fatiadores, as opções de purga em peça só funcionam com a torre ligada. Se você desligar a torre, o fatiador ignora a peça de purga e a sobra volta toda para o descarte. Deixe a torre ligada: ela fica pequena e serve para estabilizar o bico.' },
      { pergunta: 'Para onde vai o que não cabe na peça?', resposta: 'Primeiro a sobra vai para a peça de purga. O que não couber naquela camada vai para a torre ou para o descarte da impressora. Por isso, quanto maior e mais cheia a peça de purga, mais ela absorve.' },
      { pergunta: 'Que peça usar?', resposta: 'Algo que você usaria de qualquer jeito e em que a cor não importa: calço, peça interna, bloco de teste, caixa organizadora. Peças com mais preenchimento absorvem mais purga.' },
      { pergunta: 'Por que a peça precisa ter a mesma altura?', resposta: 'Ela só recebe purga nas camadas em que existe. Se for mais baixa que a peça principal, as trocas de cor acima dela voltam para a torre.' },
      { pergunta: 'Como sei que funcionou?', resposta: 'Fatie uma vez sem marcar e anote o total de purga no resumo. Depois marque, fatie de novo e compare. Na pré-visualização, a peça de purga aparece com as cores misturadas.' },
    ],
    aviso: 'A peça de purga sai com as cores misturadas, mesmo que você tenha escolhido uma cor para ela. Não desligue a torre: sem ela, a purga na peça não acontece.',
  },
]
