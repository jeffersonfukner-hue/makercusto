/** Dicas em formato de card de configuração: cada ajuste é uma linha de checklist (campo, onde fica, valor). */
export const TIPOS_DICA = ['Acabamento', 'Multicor'] as const
export type TipoDica = (typeof TIPOS_DICA)[number]

export type Ajuste = { campo: string; onde: string; valor: string; opcional?: boolean }
/** O mesmo ajuste pode ter caminhos diferentes em cada fatiador. Sem diferença, uma variação só. */
export type Variacao = { fatiador: string; ajustes: Ajuste[] }
export type Print = { imagem: string; legenda: string }

export type Dica = {
  id: string
  titulo: string
  tipo: TipoDica
  quando: string
  variacoes: Variacao[]
  porque?: string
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
    quando: 'Impressão com troca de cor e uma peça em que a cor não importa (calço, peça interna, chaveiro, bloco de teste).',
    variacoes: [{
      fatiador: 'Anycubic Slicer Next, Orca e Bambu Studio',
      ajustes: [
        { campo: 'Flush into this object', onde: 'Botão direito na peça de purga › Flush Options', valor: 'marcado' },
        { campo: "Flush into objects' infill", onde: 'Botão direito na peça principal › Flush Options', valor: 'marcado', opcional: true },
        { campo: 'Altura da peça de purga', onde: 'Vista 3D › tamanho da peça', valor: '≥ peça principal' },
        { campo: 'Print sequence', onde: 'Process › Others', valor: 'By layer' },
      ],
    }],
    porque: 'A sobra da troca de cor vai para uma peça útil em vez de virar lixo. A peça só recebe purga nas camadas em que existe; acima dela, a sobra volta para a torre. O menu Flush Options só aparece quando a placa usa mais de um filamento.',
    aviso: 'A peça de purga sai com as cores misturadas e a torre não some, só fica menor. Compare o total de purga no resumo antes e depois.',
  },
]
