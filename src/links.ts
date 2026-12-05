/** Sites úteis para o maker. Regra do dono (04/12/2026): só sites que não concorrem com o MakerCusto (nada de calculadora de custo ou preço).
 *  Usa a mesma publicação das dicas: nasce "A testar", o dono publica. O id começa com "link-" para não colidir com as dicas. */
export const TIPOS_LINK = ['Fatiadores', 'Consertar arquivo', 'Modelos prontos', 'Personalizar sem modelar', 'Foto para 3D', 'Criar com IA', 'Modelar', 'Imagens para vender'] as const
export type TipoLink = (typeof TIPOS_LINK)[number]
export type Preco = 'Grátis' | 'Grátis com limite' | 'Pago'

export type Link = {
  id: string
  nome: string
  url: string
  tipo: TipoLink
  oQueFaz: string
  preco: Preco
  /** Destaque na lista (ex.: o OrcaSlicer, base da maioria dos fatiadores das marcas). */
  destaque?: string
  /** Só o dono vê: o site tem programa de afiliado. Publicar depois de se cadastrar e trocar a url pelo link de indicação. */
  afiliado?: string
}

export const LINKS: Link[] = [
  // Fatiadores (downloads oficiais). Sempre o link do fabricante ou do projeto, nunca site de terceiros.
  { id: 'link-orcaslicer', nome: 'OrcaSlicer', url: 'https://github.com/OrcaSlicer/OrcaSlicer/releases', tipo: 'Fatiadores', preco: 'Grátis', destaque: 'Recomendado',
    oQueFaz: 'Fatiador livre que funciona com quase todas as marcas e tem o menu de calibração mais completo. O Anycubic Slicer Next, o Creality Print e o ElegooSlicer são versões dele, por isso o que você aprende aqui vale nos outros. Baixe só pelo GitHub ou por orcaslicer.com: sites parecidos com o nome são falsos.' },
  { id: 'link-bambu-studio', nome: 'Bambu Studio', url: 'https://bambulab.com/en/download/studio', tipo: 'Fatiadores', preco: 'Grátis',
    oQueFaz: 'Fatiador oficial das impressoras Bambu Lab (A1, P1, X1, H2). É a base de onde o OrcaSlicer nasceu.' },
  { id: 'link-anycubic-slicer-next', nome: 'Anycubic Slicer Next', url: 'https://anycubic.com/slicerNextDownload', tipo: 'Fatiadores', preco: 'Grátis',
    oQueFaz: 'Fatiador oficial das impressoras Anycubic (Kobra), baseado no OrcaSlicer.' },
  { id: 'link-creality-print', nome: 'Creality Print', url: 'https://www.creality.com/pages/download-software', tipo: 'Fatiadores', preco: 'Grátis',
    oQueFaz: 'Fatiador oficial das impressoras Creality (Ender, K1, K2). Da versão 5 em diante é baseado no OrcaSlicer.' },
  { id: 'link-elegooslicer', nome: 'ElegooSlicer', url: 'https://github.com/ELEGOO-3D/ElegooSlicer/releases', tipo: 'Fatiadores', preco: 'Grátis',
    oQueFaz: 'Fatiador oficial das impressoras Elegoo (Centauri Carbon, Neptune), baseado no OrcaSlicer.' },
  { id: 'link-prusaslicer', nome: 'PrusaSlicer', url: 'https://www.prusa3d.com/page/prusaslicer_424/', tipo: 'Fatiadores', preco: 'Grátis',
    oQueFaz: 'Fatiador da Prusa. É o "avô" da família: o Bambu Studio e o OrcaSlicer vieram dele.' },
  { id: 'link-cura', nome: 'UltiMaker Cura', url: 'https://ultimaker.com/software/ultimaker-cura/', tipo: 'Fatiadores', preco: 'Grátis',
    oQueFaz: 'Fatiador de outra família, com perfis para muitas impressoras antigas. Os nomes dos menus são diferentes dos do Orca.' },
  // Consertar arquivo
  { id: 'link-formware', nome: 'Formware Online STL Repair', url: 'https://www.formware.co/onlinestlrepair', tipo: 'Consertar arquivo', preco: 'Grátis',
    oQueFaz: 'Conserta STL com furos e erros de malha (non-manifold) e devolve o arquivo para baixar. É o que o Bambu Studio sugere quando o modelo vem com erro.' },
  { id: 'link-aspose-repair', nome: 'Aspose 3D Repair', url: 'https://products.aspose.app/3d/repair', tipo: 'Consertar arquivo', preco: 'Grátis',
    oQueFaz: 'Outra opção para consertar STL no navegador, com prévia do modelo antes de baixar.' },
  { id: 'link-tripo-repair', nome: 'Tripo STL Repair', url: 'https://www.tripo3d.ai/en/3d-tools/stl-repair', tipo: 'Consertar arquivo', preco: 'Grátis',
    oQueFaz: 'Verifica e conserta STL e 3MF sem enviar o arquivo para a internet: tudo roda no seu navegador.' },
  // Modelos prontos
  { id: 'link-makerworld', nome: 'MakerWorld', url: 'https://makerworld.com', tipo: 'Modelos prontos', preco: 'Grátis',
    oQueFaz: 'Biblioteca da Bambu Lab com modelos e perfis de impressão prontos. Abre direto no fatiador.' },
  { id: 'link-printables', nome: 'Printables', url: 'https://www.printables.com', tipo: 'Modelos prontos', preco: 'Grátis',
    oQueFaz: 'Biblioteca da Prusa, forte em peças úteis, organizadores e reposição.' },
  { id: 'link-thingiverse', nome: 'Thingiverse', url: 'https://www.thingiverse.com', tipo: 'Modelos prontos', preco: 'Grátis',
    oQueFaz: 'A biblioteca mais antiga, com acervo enorme. Bom para achar peça de reposição rara.' },
  { id: 'link-thangs', nome: 'Thangs', url: 'https://thangs.com', tipo: 'Modelos prontos', preco: 'Grátis com limite',
    oQueFaz: 'Buscador que procura o mesmo modelo em várias bibliotecas de uma vez.' },
  // Personalizar sem modelar
  { id: 'link-makerlab-parametrico', nome: 'MakerLab: Parametric Model Maker', url: 'https://makerworld.com/makerlab/parametricModelMaker', tipo: 'Personalizar sem modelar', preco: 'Grátis',
    oQueFaz: 'Gera chaveiro com nome, placas, caixas e etiquetas mudando texto e medidas em controles simples. Ótimo para personalizado de venda.' },
  // Foto para 3D
  { id: 'link-itslitho', nome: 'ItsLitho', url: 'https://itslitho.com', tipo: 'Foto para 3D', preco: 'Grátis com limite',
    oQueFaz: 'Transforma foto em litofania (a foto aparece com luz por trás), com editor de brilho e contraste.' },
  { id: 'link-lithophanemaker', nome: 'Lithophane Maker', url: 'https://lithophanemaker.com', tipo: 'Foto para 3D', preco: 'Grátis',
    oQueFaz: 'Litofanias em vários formatos: plana, luminária, cilindro e abajur.' },
  { id: 'link-3dp-rocks', nome: '3D Printing Rocks: Image to Lithophane', url: 'https://3dp.rocks/lithophane/', tipo: 'Foto para 3D', preco: 'Grátis',
    oQueFaz: 'O jeito mais rápido de fazer uma litofania simples: envia a foto e baixa o STL.' },
  { id: 'link-imagetostl', nome: 'ImageToSTL', url: 'https://imagetostl.com', tipo: 'Foto para 3D', preco: 'Grátis',
    oQueFaz: 'Converte imagem (PNG, JPG, SVG) em STL com relevo. Bom para logo e placa.' },
  // Criar com IA
  { id: 'link-meshy', nome: 'Meshy', url: 'https://www.meshy.ai', tipo: 'Criar com IA', preco: 'Grátis com limite',
    oQueFaz: 'Cria modelo 3D a partir de texto ou de uma imagem. Bom para bonecos, enfeites e protótipos.',
    afiliado: 'Programa de afiliado: 20% recorrente nos 12 primeiros meses de cada assinante (meshy.ai/affiliates).' },
  { id: 'link-tripo', nome: 'Tripo AI', url: 'https://www.tripo3d.ai', tipo: 'Criar com IA', preco: 'Grátis com limite',
    oQueFaz: 'Transforma imagem em modelo 3D em segundos. Também tem ferramentas gratuitas de conserto de arquivo.',
    afiliado: 'Programa de afiliado: 30% nas vendas dos 12 primeiros meses (tripo3d.ai/affiliate).' },
  // Modelar
  { id: 'link-tinkercad', nome: 'Tinkercad', url: 'https://www.tinkercad.com', tipo: 'Modelar', preco: 'Grátis',
    oQueFaz: 'O mais fácil para começar a desenhar: blocos que você junta e recorta, direto no navegador.' },
  { id: 'link-onshape', nome: 'Onshape', url: 'https://www.onshape.com', tipo: 'Modelar', preco: 'Grátis com limite',
    oQueFaz: 'Desenho técnico de verdade no navegador (funciona no iPad). No plano grátis os projetos ficam públicos.' },
  { id: 'link-blender', nome: 'Blender', url: 'https://www.blender.org', tipo: 'Modelar', preco: 'Grátis',
    oQueFaz: 'Para escultura, personagens e conserto manual de malha. Mais difícil de aprender.' },
  // Imagens para vender
  { id: 'link-removebg', nome: 'remove.bg', url: 'https://www.remove.bg', tipo: 'Imagens para vender', preco: 'Grátis com limite',
    oQueFaz: 'Tira o fundo da foto da peça em segundos. Foto limpa vende mais no Mercado Livre e na Shopee.',
    afiliado: 'Programa de afiliado: 15% de cada venda pelo link (remove.bg/affiliate).' },
  { id: 'link-photopea', nome: 'Photopea', url: 'https://www.photopea.com', tipo: 'Imagens para vender', preco: 'Grátis',
    oQueFaz: 'Editor de imagem parecido com o Photoshop, no navegador. Para montar a foto do anúncio.' },
]
