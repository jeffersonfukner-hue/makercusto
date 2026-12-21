// O que o app entrega ao Laboratório (src/lab). Este arquivo é da frente App: o Laboratório só lê daqui.
// Precisa de um dado ou ação que não está aqui? Pedir em src/lab/NOTAS.md (Pedidos para o app), não buscar no banco por conta própria.
import type { useList } from './useList'
import type { Kind, SavedCalc } from './domain/saved'
import type { CostInput } from './domain/cost'
import type { Linha } from './domain/trabalhos'
import type { Plano } from './domain/planos'
import type { Filament, FilamentDraft } from './domain/filament'
import type { UserPrinter, UserPrinterDraft } from './domain/printers'
import type { ProductInput, SavedProduct } from './domain/product'
import type { Supplier, SupplierDraft } from './domain/supplier'
import type { Brand, BrandDraft, Color, ColorDraft, Material, MaterialDraft } from './domain/marca'
import type { Supply, SupplyDraft } from './domain/supply'
import type { Cliente, ClienteDraft } from './domain/clientes'
import type { Pedido, PedidoDraft } from './domain/pedidos'
import type { Pronto, ProntoDraft } from './domain/prontos'
import type { Canal, CanalDraft, Imposto } from './domain/canais'
import type { Achado, AchadoDraft } from './domain/achados'
import type { Anuncio, AnuncioDraft } from './domain/anuncios'
import type { ContaFixa, ContaFixaDraft, Lancamento, LancamentoDraft } from './domain/financeiro'
import type { ContaFin, ContaFinDraft } from './domain/contasFin'
import type { Compra, CompraDraft } from './domain/compras'
import type { ItemFila, ItemFilaDraft } from './domain/fila'
import type { Socio, SocioDraft } from './domain/socios'
import type { Consignacao, ConsignacaoDraft } from './domain/consignacao'

/** Lista com `items` (ler) e `add`, `update`, `updateMany`, `remove` (gravar). Com conta, grava na nuvem; sem conta, no aparelho. */
export type Lista<T extends { id: string }, D> = ReturnType<typeof useList<T, D>>

export interface DadosLab {
  nome: string; email: string | null; plano: Plano | null
  hoje: string // AAAA-MM-DD
  /** Produtos e cálculos já com o custo atual (use estes para mostrar). */
  linhas: Linha[]; produtos: SavedProduct[]; partes: Linha[]; calculos: SavedCalc[]
  rolos: Filament[] // só os disponíveis
  canais: Canal[] // os da pessoa ou, em conta nova, os sugeridos
  imposto: Imposto
  salvarCalculo: (nome: string, calculo: CostInput, tipo: Kind) => Promise<void>
  /** Listas completas, para ler e gravar. */
  listas: {
    filamentos: Lista<Filament, FilamentDraft>; impressoras: Lista<UserPrinter, UserPrinterDraft>
    produtos: Lista<SavedProduct, { name: string; input: ProductInput; kind?: Kind }>
    fornecedores: Lista<Supplier, SupplierDraft>; marcas: Lista<Brand, BrandDraft>; cores: Lista<Color, ColorDraft>; materiais: Lista<Material, MaterialDraft>
    estoque: Lista<Supply, SupplyDraft>; clientes: Lista<Cliente, ClienteDraft>; pedidos: Lista<Pedido, PedidoDraft>; prontos: Lista<Pronto, ProntoDraft>
    canais: Lista<Canal, CanalDraft>; achados: Lista<Achado, AchadoDraft>; anuncios: Lista<Anuncio, AnuncioDraft>
    lancamentos: Lista<Lancamento, LancamentoDraft>; contasFixas: Lista<ContaFixa, ContaFixaDraft>; contasFin: Lista<ContaFin, ContaFinDraft>
    compras: Lista<Compra, CompraDraft>; fila: Lista<ItemFila, ItemFilaDraft>; socios: Lista<Socio, SocioDraft>; consignacoes: Lista<Consignacao, ConsignacaoDraft>
  }
}

/** Cada tela do Laboratório recebe isto. `tela` é o que vem depois de #/laboratorio/ */
export interface PropsLab { dados: DadosLab; tela: string }
