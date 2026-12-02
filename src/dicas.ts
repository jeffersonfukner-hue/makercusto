export type Dica = {
  id: string
  titulo: string
  categoria: string
  ferramenta?: string
  resumo: string
  passos: { texto: string; imagem?: string; legenda?: string }[]
  aviso?: string
}

export const DICAS: Dica[] = [
  {
    id: 'superficie-lisa-relevo',
    titulo: 'Superfície lisa antes de imprimir relevo em outra cor',
    categoria: 'Fatiador',
    ferramenta: 'Anycubic Slicer Next',
    resumo: 'Ative o Interface Shells e o Ironing em todas as superfícies superiores. Assim a última camada fica uniforme antes do relevo de outra cor.',
    passos: [
      { texto: 'Interface Shells: Process, Objects, Multimaterial, Advanced. Se não aparecer em Objects, procure em Global, Multimaterial, Advanced.', imagem: 'dicas/interface-shells.png', legenda: 'Interface shells marcado em Advanced' },
      { texto: 'Ironing: Process, Objects, Quality, Ironing. Em Ironing type, escolha All top surfaces.', imagem: 'dicas/ironing.png', legenda: 'Ironing type em All top surfaces' },
    ],
    aviso: 'Fatie de novo e confira a última camada na pré-visualização antes de imprimir.',
  },
  {
    id: 'peca-como-torre-de-purga',
    titulo: 'Usar uma peça como torre de purga',
    categoria: 'Fatiador',
    ferramenta: 'Anycubic Slicer Next (vale também no Orca e no Bambu Studio)',
    resumo: 'Em vez de jogar fora o filamento da troca de cor, mande essa sobra para uma peça útil em que a cor não importa. Você gasta menos filamento e a torre fica menor.',
    passos: [
      { texto: 'Coloque na placa uma peça em que a cor não importa: um calço, uma peça interna, um chaveiro, um bloco de teste. O menu de purga só aparece quando a placa usa mais de um filamento.' },
      { texto: 'Clique com o botão direito nessa peça (na lista de objetos ou na vista 3D), abra Flush Options e marque Flush into this object. Outro caminho: em Process, troque Global por Objects, selecione a peça e marque lá.' },
      { texto: 'Na peça principal, se quiser economizar mais, marque Flush into objects\' infill. A sobra vai para o preenchimento, que fica escondido dentro da peça.' },
      { texto: 'Deixe a peça de purga pelo menos da altura da peça principal. Ela só recebe purga nas camadas em que existe; acima dela, a sobra volta para a torre.' },
      { texto: 'Use a sequência por camada, não por objeto. Fatie e compare o total de purga no resumo antes e depois de marcar.' },
    ],
    aviso: 'A peça de purga sai com as cores misturadas, mesmo que você tenha escolhido uma cor para ela. A torre não some, só fica menor.',
  },
]
