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
]
