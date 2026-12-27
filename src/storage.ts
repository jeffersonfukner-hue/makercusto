import { parsePlano, type PlanoContas } from './domain/dre'
import { armazem } from './armazem'
import { parseSaved, type SavedCalc } from './domain/saved'

const KEY = 'makercusto:calculos'
export function readSaved(): SavedCalc[] {
  try { return parseSaved(armazem.getItem(KEY)) } catch { return [] }
}
export function writeSaved(list: SavedCalc[]): boolean {
  try { armazem.setItem(KEY, JSON.stringify(list)); return true } catch { return false }
}

import type { Mode } from './modes'
export function readMode(): Mode {
  try { return armazem.getItem('makercusto:modo') === 'avancado' ? 'avancado' : 'basico' } catch { return 'basico' }
}
export function writeMode(m: Mode) {
  try { armazem.setItem('makercusto:modo', m) } catch { /* sem armazenamento: o modo vale só nesta sessão */ }
}

import { parseFilaments, type Filament } from './domain/filament'
const FKEY = 'makercusto:filamentos'
export function readFilaments(): Filament[] {
  try { return parseFilaments(armazem.getItem(FKEY)) } catch { return [] }
}
export function writeFilaments(list: Filament[]): boolean {
  try { armazem.setItem(FKEY, JSON.stringify(list)); return true } catch { return false }
}

import { parseProducts, type SavedProduct } from './domain/product'
import { parsePrinters, type UserPrinter } from './domain/printers'
const rd = <T,>(k: string, parse: (r: string | null) => T[]): T[] => { try { return parse(armazem.getItem(k)) } catch { return [] } }
const wr = (k: string, v: unknown): boolean => { try { armazem.setItem(k, JSON.stringify(v)); return true } catch { return false } }
export const readProducts = () => rd<SavedProduct>('makercusto:produtos', parseProducts)
export const writeProducts = (l: SavedProduct[]) => wr('makercusto:produtos', l)
export const readPrinters = () => rd<UserPrinter>('makercusto:impressoras', parsePrinters)
export const writePrinters = (l: UserPrinter[]) => wr('makercusto:impressoras', l)
export const readDraft = (): unknown => { try { return JSON.parse(armazem.getItem('makercusto:rascunho-produto') ?? 'null') } catch { return null } }
export const writeDraft = (v: unknown) => wr('makercusto:rascunho-produto', v)

import { parseSuppliers, type Supplier } from './domain/supplier'
import { parseSupplies, type Supply } from './domain/supply'
export const readSuppliers = () => rd<Supplier>('makercusto:fornecedores', parseSuppliers)
export const writeSuppliers = (l: Supplier[]) => wr('makercusto:fornecedores', l)
export const readSupplies = () => rd<Supply>('makercusto:insumos', parseSupplies)
export const writeSupplies = (l: Supply[]) => wr('makercusto:insumos', l)
export function readStartPage(): 'calculadora' | 'inicio' { try { return armazem.getItem('makercusto:abrir') === 'inicio' ? 'inicio' : 'calculadora' } catch { return 'calculadora' } }
export function writeStartPage(v: 'calculadora' | 'inicio') { try { armazem.setItem('makercusto:abrir', v) } catch { /* vale só nesta sessão */ } }

import { parseBrands, parseColors, parseMaterials, type Brand, type Color, type Material } from './domain/marca'
export const readBrands = () => rd<Brand>('makercusto:marcas', parseBrands)
export const writeBrands = (l: Brand[]) => wr('makercusto:marcas', l)
import { parseComprovantes, type Comprovante } from './domain/comprovante'
export const readComprovantes = (): Comprovante[] => rd('makercusto:comprovantes', parseComprovantes)
export const writeComprovantes = (l: Comprovante[]) => wr('makercusto:comprovantes', l)
export const readMateriais = () => rd<Material>('makercusto:materiais', parseMaterials)
export const writeMateriais = (l: Material[]) => wr('makercusto:materiais', l)
export const readColors = () => rd<Color>('makercusto:cores', parseColors)
export const writeColors = (l: Color[]) => wr('makercusto:cores', l)

import { parseRespostas, type RespostaQA } from './domain/qa'
const QAKEY = 'makercusto:qa'
export const readQA = (): RespostaQA[] => rd(QAKEY, parseRespostas)
export function writeQA(l: RespostaQA[]): boolean {
  try { armazem.setItem(QAKEY, JSON.stringify(l)); return true } catch { return false }
}

import { parseClientes, type Cliente } from './domain/clientes'
import { parsePedidos, type Pedido } from './domain/pedidos'
import { parseProntos, type Pronto } from './domain/prontos'
export const readClientes = (): Cliente[] => rd('makercusto:clientes', parseClientes)
export const writeClientes = (l: Cliente[]) => wr('makercusto:clientes', l)
export const readPedidos = (): Pedido[] => rd('makercusto:pedidos', parsePedidos)
export const writePedidos = (l: Pedido[]) => wr('makercusto:pedidos', l)
export const readProntos = (): Pronto[] => rd('makercusto:prontos', parseProntos)
export const writeProntos = (l: Pronto[]) => wr('makercusto:prontos', l)

import { parseCanais, parseImposto, type Canal, type Imposto } from './domain/canais'
// Os canais sugeridos não são gravados: valem como padrão enquanto a pessoa não tiver os dela (ver App e Canais).
import { parseContas, parseLancamentos, type ContaFixa, type Lancamento } from './domain/financeiro'
export const readLancamentos = (): Lancamento[] => rd('makercusto:lancamentos', parseLancamentos)
export const writeLancamentos = (l: Lancamento[]) => wr('makercusto:lancamentos', l)
import { parseSocios, type Socio } from './domain/socios'
import { parseCompras, type Compra } from './domain/compras'
import { parseContasFin, type ContaFin } from './domain/contasFin'
export const readContasFin = (): ContaFin[] => rd('makercusto:contas-fin', parseContasFin)
export const writeContasFin = (l: ContaFin[]) => wr('makercusto:contas-fin', l)
export const readCompras = (): Compra[] => rd('makercusto:compras', parseCompras)
export const writeCompras = (l: Compra[]) => wr('makercusto:compras', l)
import { parseFila, type ItemFila } from './domain/fila'
export const readFila = (): ItemFila[] => rd('makercusto:fila', parseFila)
export const writeFila = (l: ItemFila[]) => wr('makercusto:fila', l)
export const readSocios = (): Socio[] => rd('makercusto:socios', parseSocios)
export const writeSocios = (l: Socio[]) => wr('makercusto:socios', l)
export const readContas = (): ContaFixa[] => rd('makercusto:contas-fixas', parseContas)
export const writeContas = (l: ContaFixa[]) => wr('makercusto:contas-fixas', l)
export const readCanais = (): Canal[] => rd('makercusto:canais', parseCanais)
export const writeCanais = (l: Canal[]) => wr('makercusto:canais', l)
import { RESERVA_PADRAO, reservaValida } from './domain/socios'
export const readReserva = (): number => { try { const n = Number(armazem.getItem('makercusto:reserva') ?? RESERVA_PADRAO); return reservaValida(n) ? n : RESERVA_PADRAO } catch { return RESERVA_PADRAO } }
export const writeReserva = (n: number) => { try { armazem.setItem('makercusto:reserva', String(n)) } catch { /* vale só nesta visita */ } }
/** Plano de contas da DRE (categoria → grupo), no aparelho; com conta, também nas preferências da nuvem. */
export const readPlanoContas = (): PlanoContas => { try { return parsePlano(JSON.parse(armazem.getItem('makercusto:plano-contas') ?? '{}')) } catch { return {} } }
export const writePlanoContas = (p: PlanoContas) => { try { armazem.setItem('makercusto:plano-contas', JSON.stringify(p)) } catch { /* vale só nesta visita */ } }
export const readImposto = (): Imposto => { try { return parseImposto(armazem.getItem('makercusto:imposto')) } catch { return parseImposto(null) } }
export const writeImposto = (i: Imposto) => { try { armazem.setItem('makercusto:imposto', JSON.stringify(i)) } catch { /* vale só nesta visita */ } }

import { parseConsig, type Consignacao } from './domain/consignacao'
export const readConsig = (): Consignacao[] => rd('makercusto:consignacoes', parseConsig)
export const writeConsig = (l: Consignacao[]) => wr('makercusto:consignacoes', l)

import { parseAchados, type Achado } from './domain/achados'
import { parseAnuncios, type Anuncio } from './domain/anuncios'
export const readAnuncios = (): Anuncio[] => rd('makercusto:anuncios', parseAnuncios)
export const writeAnuncios = (l: Anuncio[]) => wr('makercusto:anuncios', l)
import { parsePublicados, type Publicado } from './domain/historicoAnuncios'
export const readPublicados = (): Publicado[] => rd('makercusto:anuncios-publicados', parsePublicados)
export const writePublicados = (l: Publicado[]) => wr('makercusto:anuncios-publicados', l)
export const readAchados = (): Achado[] => rd('makercusto:achados', parseAchados)
export const writeAchados = (l: Achado[]) => wr('makercusto:achados', l)

/** Meta de margem dos canais (Onde vender e Achados), guardada no aparelho. Texto como foi digitado; padrão 30. */
export const readMetaCanais = (): string => { try { return armazem.getItem('makercusto:meta-canais') ?? '30' } catch { return '30' } }
export const writeMetaCanais = (v: string) => { try { armazem.setItem('makercusto:meta-canais', v) } catch { /* vale só nesta sessão */ } }
/** Meta em número (0 a 99), com 30 quando o texto não serve. */
export const metaCanaisPct = (): number => { const v = Number(readMetaCanais().replace(',', '.')); return Number.isFinite(v) && v >= 0 && v < 100 ? v : 30 }
