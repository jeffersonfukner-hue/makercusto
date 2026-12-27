import { AvisoPartes } from './AvisoPartes'
import { alertaAPagar } from './AvisosPainel'
import { AlertasPainel } from './AlertasPainel'
import { CompartilharCalculo } from './CompartilharCalculo'
import { alertaCompra } from './CompraSugeridaPainel'
import { alertaEntregas } from './EntregasPainel'
import { Financeiro } from './Financeiro'
import { addComprovante, ligadoACompra, type Comprovante, type ComprovanteDraft } from './domain/comprovante'
import { Equipe } from './Equipe'
import { PaginaPerfil } from './Perfil'
import { CalcRapida } from './CalcRapida'
import { NotasRapidas } from './NotasRapidas'
import { ligarUsoDiario } from './usoDiario'
import { BotaoInstalar } from './InstalarApp'
import { definirLista, definirListaDoUso } from './CampoLista'
import { MaterialAvancado, corVazia, linhasDoForm, matDoInput, type CorF, type MatModo } from './MaterialCalc'
import { Abas } from './Abas'
import { addConta, addLancamento, categoriasUsadas, normalizarConta, normalizarLancamento, type ContaFixa, type ContaFixaDraft, type Lancamento, type LancamentoDraft } from './domain/financeiro'
import { addSocio, normalizarSocio, type Socio, type SocioDraft } from './domain/socios'
import { addContaFin, nomeContaFin, normalizarContaFin, type ContaFin, type ContaFinDraft } from './domain/contasFin'
import { foldText } from './domain/texto'
import { produtosSemCusto, usosDoProduto } from './domain/vinculos'
import { supplierVazio } from './domain/supplier'
import { BRANDS, COLORS, ehMarketplace } from './domain/catalogo'
import { addCompra, insumosDaCompra, lancamentosDaCompra, normalizarCompra, rolosDaCompra, type Compra, type CompraDraft } from './domain/compras'
import { planoEdicaoCompra } from './domain/editarCompra'
import { AvisoConta, AvisoDemo, REABRIR, AvisoSistema, FaixaLancamento } from './AvisoConta'
import { armazem, emDemo, entrarDemo } from './armazem'
import { ContadorCalculos, OlhoVisitas, registrarVisita, useContarCalculo } from './Contadores'
import { Aviso } from './Aviso'
import { EscolherFilamento, EscolherImpressora } from './Escolher'
import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { VagaFundador } from './domain/fundadores'
import { Composition } from './Composition'
import { SobraCanais } from './SobraCanais'
import { Dicas } from './Dicas'
import { Ajuda } from './Ajuda'
import { VersaoApp } from './VersaoApp'
import { AreaAdmin } from './AreaAdmin'
import { Laboratorio, labNoExemplo } from './Laboratorio'
import { type PecaParaPreco, NOME_PERSONALIZADOR, Personalizador } from './Personalizador'
import { configurarRegistro, registrar } from './registro'
import { Personalizar } from './Personalizar'
import { BotaoAtualizar } from './BotaoAtualizar'
import { Dashboard, type AbaPainel } from './Dashboard'
import { comPartesAtuais, type Linha } from './domain/trabalhos'
import { calcParaProduto, produtoParaCalc, calculateCost, faltasCusto, resumoLinhas, type CostInput, type CostResult } from './domain/cost'
import { BuscaCampo, Cabecalho } from './BuscaCampo'
import { idCampo, ListaFaltas } from './Pendencias'
import { useTabEntreCampos } from './Teclado'
import { MenuPalco, MenuPrincipal } from './Menu'
import { acessoAoLayout, BotaoLayout, usePalco } from './Layout'
import { Deslizar, PalcoTopo, PilhaPreco } from './Palco'
import { mesDe as mesDeData, resultadoMes } from './domain/financeiro'
import type { PlanoContas } from './domain/dre'
import { Inicio } from './Inicio'
import { ChamadaConta, ROTAS_LIVRES, simulandoAssinatura, simulandoFundador, simulandoPlano, simulandoSemConta, TelaBloqueada } from './SemConta'
import { AvisoPlano, Planos } from './Planos'
import { PLANO_MINIMO, RECURSO_DA_ROTA, cabeProduto, nomePlano, pode, type Assinatura, type Plano } from './domain/planos'
import { Clientes } from './Clientes'
import { Pedidos } from './Pedidos'
import { Fila } from './Fila'
import { addFila, faltaImprimir, type ItemFila, type ItemFilaDraft } from './domain/fila'
import { ProdutosProntos } from './ProdutosProntos'
import { Canais } from './Canais'
import { Achados } from './Achados'
import { addAchado, oficinaBase, type Achado, type AchadoDraft } from './domain/achados'
import { gravarLocal, type Anuncio, type AnuncioDraft } from './domain/anuncios'
import { Anuncios } from './Anuncios'
import { addPublicado, type Publicado, type PublicadoDraft } from './domain/historicoAnuncios'
import { readPublicados, writePublicados } from './storage'
import { fotosLocais } from './fotosAnuncio'
import { ConsignacaoTela } from './Consignacao'
import { addConsig, type Consignacao, type ConsignacaoDraft } from './domain/consignacao'
import { CANAIS_SUGERIDOS, addCanal, type Canal, type CanalDraft, type Imposto } from './domain/canais'
import { addCliente, type Cliente, type ClienteDraft } from './domain/clientes'
import { addPedido, hojeISO, type Pedido, type PedidoDraft } from './domain/pedidos'
import { addPronto, type Pronto, type ProntoDraft } from './domain/prontos'
import { faltaEm } from './domain/faltas'
import { IconeMarca, Logo } from './Logo'
import { aplicarTemaDaConta, registrarGuardarTema, TemaSeletor } from './Temas'
import { BotaoIcone, ICONES } from './Icones'
import { addSaved, KINDS, summarize, type Kind, type SavedCalc } from './domain/saved'
import { money, numero, pct } from './format'
import { fromHMS, toHMS } from './domain/time'
import { MATERIALS, addFilament, filamentLabel, pricePerKg, rolosDisponiveis, type Filament, type FilamentDraft } from './domain/filament'
import { addPrinter, type UserPrinter, type UserPrinterDraft } from './domain/printers'
import { addSavedProduct, type ProductInput, type SavedProduct } from './domain/product'
import { addSupplier, normalizarSupplier, type Supplier, type SupplierDraft } from './domain/supplier'
import { addBrand, addColor, addMaterial, type Brand, type BrandDraft, type Color, type ColorDraft, type Material, type MaterialDraft } from './domain/marca'
import { addSupply, type Supply, type SupplyDraft } from './domain/supply'
import { AJUDA } from './ajuda'
import { Combo, Fld, Info, KindPick, Label } from './Campos'
import { BotaoConfirmar } from './Janela'
import { salvando } from './salvamento'
import { groupVersions } from './domain/versions'
import { ImportGcode } from './ImportGcode'
import { FichaImpressaoView } from './FichaImpressaoView'
import type { FichaImpressao } from './domain/fichaImpressao'
import { QuickFilament, QuickPrinter } from './Rapido'
import { Estoque } from './Estoque'
import { Cores, TiposFilamento } from './Cores'
import { Filamentos } from './Filamentos'
import { Marcas } from './Marcas'
import { Fornecedores } from './Fornecedores'
import { LandingHero, LandingSections } from './Landing'
import { Impressoras } from './Impressoras'
import { ImportBar } from './ImportBar'
import { Produto } from './Produto'
import { SecaoItens, itensDoInput, itensParaInput, type ItemF } from './Itens'
import { useList } from './useList'
import { ESSENTIAL, inputForMode, type Mode } from './modes'
import { cloud, onUser, signInWithGoogle, signOut, supabase, type Perfil } from './supabase'
import { readBrands, readColors, writeBrands, writeColors, readFilaments, readMode, readPrinters, readProducts, readSaved, readStartPage, readSuppliers, readSupplies, readClientes, writeClientes, readPedidos, writePedidos, readProntos, writeProntos, readCanais, writeCanais, readAchados, writeAchados, readAnuncios, writeAnuncios, metaCanaisPct, readImposto, writeImposto, readReserva, readPlanoContas, writePlanoContas, writeReserva, readConsig, writeConsig, readLancamentos, writeLancamentos, readContas, writeContas, readSocios, writeSocios, readFila, writeFila, readCompras, writeCompras, readMateriais, writeMateriais, readComprovantes, writeComprovantes, readContasFin, writeContasFin, writeFilaments, writeMode, writePrinters, writeProducts, writeSaved, writeStartPage, writeSuppliers, writeSupplies } from './storage'

const num = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')))

function useRoute() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const on = () => setHash(location.hash)
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  if (/^#\/laboratorio(\/|\?|$)/.test(hash)) return 'laboratorio' as const // #/laboratorio/<tela>
  const r = hash.replace(/^#\/?/, '').split('?')[0] // #/ajuda?p=... abre uma pergunta
  return (['painel', 'filamentos', 'produto', 'impressoras', 'fornecedores', 'marcas', 'cores', 'estoque', 'inicio', 'dicas', 'qa', 'clientes', 'pedidos', 'producao', 'prontos', 'canais', 'achados', 'anuncios', 'personalizador', 'consignacao', 'planos', 'financeiro', 'perfil', 'ajuda'] as const).find((x) => x === r) ?? 'calculadora'
}

type Work = { name: string; kind: Kind }
const toForm = (i: CostInput): Form => {
  const t = (n: number) => String(n).replace('.', ',')
  return {
    grams: t(i.grams), pricePerKg: t(i.pricePerKg), timeH: String(toHMS(i.hours).h), timeM: String(toHMS(i.hours).m), timeS: String(toHMS(i.hours).s), watts: t(i.watts), tariff: t(i.tariff),
    printerPrice: t(i.printerPrice), lifetimeHours: t(i.lifetimeHours), laborMinutes: t(i.laborMinutes),
    laborRate: t(i.laborRate), failurePct: t(i.failurePct), quantity: t(i.quantity), marginPct: t(i.marginPct),
    soldPrice: i.soldPrice === undefined ? '' : t(i.soldPrice), bought: itensDoInput(i.bought),
    // Só os campos de material do padrão (antes espalhava o initial inteiro e apagava peso e tempo do cálculo aberto: bug achado em 05/12).
    matModo: initial.matModo, matNome: initial.matNome, modelG: initial.modelG, flushedG: initial.flushedG, towerG: initial.towerG, cores: initial.cores, ...matDoInput(i.lines),
    ficha: i.ficha ?? null,
  }
}

export default function App() {
  useTabEntreCampos()
  const route = useRoute()
  const [form, setForm] = useState<Form>(() => lerRascunho()?.form ?? initial)
  const [saved, setSaved] = useState<SavedCalc[]>(readSaved)
  const [mode, setModeState] = useState<Mode>(readMode)
  const [work, setWork] = useState<Work>(() => lerRascunho()?.work ?? { name: '', kind: 'produto' })
  // Guarda o cálculo em andamento no aparelho: a volta do login do Google recarrega a página e ele não se perde.
  useEffect(() => { gravarRascunho(form, work) }, [form, work])
  const [user, setUser] = useState<string | null>(null)
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [cloudMsg, setCloudMsg] = useState('')
  const setMode = (m: Mode) => { setModeState(m); writeMode(m) }
  const update = (next: SavedCalc[]) => { setSaved(next); writeSaved(next) }
  const account: Account = supabase ? { user, perfil, signIn: signInWithGoogle, signOut } : null

  // Link direto para a demonstração: #/demo abre o app com a oficina de exemplo (nesta aba).
  useEffect(() => {
    const ver = () => { if (location.hash === '#/demo') { if (emDemo()) location.hash = '#/painel'; else entrarDemo() } }
    ver(); addEventListener('hashchange', ver)
    return () => removeEventListener('hashchange', ver)
  }, [])
  const [authPronto, setAuthPronto] = useState(!supabase)
  useEffect(() => onUser((e, p) => { setUser(e); setPerfil(p); setAuthPronto(true) }), [])
  // Sem conta: só a calculadora (e as dicas). As outras telas mostram um exemplo e o botão para entrar.
  const semConta = supabase ? !user : simulandoSemConta()
  // Enquanto o login confere a sessão (ex.: volta do Google), não mostra nada de "sem conta" para não piscar.
  const carregandoConta = !!supabase && !authPronto
  carregandoAtual = carregandoConta
  // Plano da conta (lido ao entrar). Sem login configurado (desenvolvimento), vale o Pro, salvo simulação para testar.
  const [assinatura, setAssinatura] = useState<Assinatura | null>(null)
  const [oficina, setOficina] = useState<{ donoEmail: string; papel: string } | null>(null) // sou membro da oficina de outra pessoa
  useEffect(() => {
    if (!supabase) { const sim = simulandoPlano(); setAssinatura(simulandoAssinatura() ?? { plano: sim ?? 'pro', efetivo: sim ?? 'pro', testeAte: null, validoAte: null }); return }
    if (!user || !cloud) { setAssinatura(null); return }
    let vivo = true
    // Convite de equipe: aceito antes de ler o plano. Se acabou de entrar na oficina, recarrega para trazer os dados do dono.
    const c = cloud
    void c.equipe.aceitar().then((m) => {
      setOficina(m)
      if (m && Date.now() - Date.parse(m.aceitoEm) < 60_000 && !sessionStorage.getItem('makercusto:entrou-oficina')) { sessionStorage.setItem('makercusto:entrou-oficina', '1'); location.reload(); return }
      return c.planos.minha().then((a) => { if (vivo) setAssinatura(a) })
    }).catch(() => { if (vivo) setAssinatura({ plano: 'gratis', efetivo: 'gratis', testeAte: null, validoAte: null }) })
    return () => { vivo = false }
  }, [user])
  // Dono (teste guiado) e vaga de Fundador. Sem login configurado: dono, e Fundador só simulado.
  const [souDono, setSouDono] = useState(!supabase && !emDemo())
  const [vagaFundador, setVagaFundador] = useState<VagaFundador | null>(null)
  const lerFundador = useCallback(() => {
    if (!supabase) { setVagaFundador(simulandoFundador()); return }
    if (!user || !cloud) { setVagaFundador(null); return }
    void cloud.fundadores.minha().then(setVagaFundador).catch(() => setVagaFundador(null))
  }, [user])
  useEffect(() => {
    lerFundador()
    if (!supabase) return
    if (!user || !cloud) { setSouDono(false); return }
    let vivo = true
    void cloud.planos.souDono().then((d) => { if (vivo) { setSouDono(d); acessoAoLayout({ dono: d }) } })
    return () => { vivo = false }
  }, [user, lerFundador])
  // Laboratório (21/12/2026): versão nova das telas, só para o dono e quem ele liberar (acesso_lab no banco). null: ainda conferindo.
  const [acessoLab, setAcessoLab] = useState<boolean | null>(supabase ? null : !emDemo() || labNoExemplo())
  useEffect(() => {
    if (!supabase) return
    if (!user || !cloud) { setAcessoLab(null); return }
    let vivo = true
    void cloud.planos.acessoLab().then((d) => { if (vivo) { setAcessoLab(d); acessoAoLayout({ lab: d }) } })
    return () => { vivo = false }
  }, [user])
  // Layout palco (padrão) ou clássico (Layout.tsx): sem conta, sempre o clássico. Sem login configurado (desenvolvimento), vale como dono.
  useEffect(() => { acessoAoLayout({ ...(carregandoConta ? {} : { bloqueado: semConta }), ...(!supabase && !emDemo() ? { dono: true } : {}) }) }, [semConta, carregandoConta])
  labAtual = !semConta && acessoLab === true
  const plano: Plano | null = semConta ? null : assinatura?.efetivo ?? null
  assinaturaAtual = semConta ? null : assinatura
  donoAtual = !semConta && souDono
  // Registro de uso (área administrativa): só com conta; uma tela por dia, sem conteúdo.
  useEffect(() => {
    const c = cloud
    if (!user || !c || emDemo()) { configurarRegistro(null); return }
    configurarRegistro((e) => c.admin.evento(e))
    registrar('entrou')
  }, [user])
  useEffect(() => { if (user) registrar('tela', route) }, [user, route])
  // Limites por dia (13/12): só com conta e fora da demonstração; o banco conta.
  useEffect(() => { const c = cloud; ligarUsoDiario(user && c && !emDemo() ? (r, q) => c.uso.usar(r, q) : null) }, [user])
  // Contador de acessos (11/12/2026): 1 por navegador por dia, sem conta e com conta à parte.
  useEffect(() => { if (authPronto) registrarVisita(!!user) }, [authPronto, user])
  fundadorAtual = !semConta && !!vagaFundador?.fundador
  const fil = useList<Filament, FilamentDraft>({ nome: 'rolo de filamento', read: readFilaments, write: writeFilaments, user, api: cloud?.filaments ?? null,
    addLocal: addFilament, toDraft: ({ id: _id, ...d }) => d })
  const prn = useList<UserPrinter, UserPrinterDraft>({ nome: 'impressora', read: readPrinters, write: writePrinters, user, api: cloud?.printers ?? null,
    addLocal: addPrinter, toDraft: ({ id: _id, ...d }) => d })
  const prod = useList<SavedProduct, { name: string; input: ProductInput; kind?: Kind }>({ nome: 'produto', read: readProducts, write: writeProducts, user, api: cloud?.products ?? null,
    addLocal: (l, d, id) => addSavedProduct(l, d.name, d.input, id, new Date().toISOString(), d.kind), toDraft: (p) => ({ name: p.name, input: p.input, kind: p.kind }) })
  const sup = useList<Supplier, SupplierDraft>({ nome: 'fornecedor', read: readSuppliers, write: writeSuppliers, user, api: cloud?.suppliers ?? null,
    addLocal: addSupplier, toDraft: ({ id: _id, ...d }) => d })
  const brd = useList<Brand, BrandDraft>({ nome: 'marca', read: readBrands, write: writeBrands, user, api: cloud?.brands ?? null,
    addLocal: addBrand, toDraft: ({ id: _id, ...d }) => d })
  const col = useList<Color, ColorDraft>({ nome: 'cor', read: readColors, write: writeColors, user, api: cloud?.colors ?? null,
    addLocal: addColor, toDraft: ({ id: _id, ...d }) => d })
  // Campo de cor padrão (CampoCor) em qualquer tela: lista pronta + cores da pessoa, com cadastro rápido.
  const stock = useList<Supply, SupplyDraft>({ nome: 'item do estoque', read: readSupplies, write: writeSupplies, user, api: cloud?.supplies ?? null,
    addLocal: addSupply, toDraft: ({ id: _id, ...d }) => d })
  const cmp = useList<Comprovante, ComprovanteDraft>({ nome: 'comprovante', read: readComprovantes, write: writeComprovantes, user, api: cloud?.comprovantes ?? null,
    addLocal: addComprovante, toDraft: ({ id: _id, ...d }) => d })
  const mat = useList<Material, MaterialDraft>({ nome: 'material', read: readMateriais, write: writeMateriais, user, api: cloud?.materiais ?? null,
    addLocal: addMaterial, toDraft: ({ id: _id, ...d }) => d })
  // Listas padrão (CampoLista) em qualquer tela: a pronta do app + a da pessoa, com cadastro rápido. Uma tabela por lista.
  const addRef = useRef({ col: col.add, brd: brd.add, sup: sup.add, mat: mat.add })
  addRef.current = { col: col.add, brd: brd.add, sup: sup.add, mat: mat.add }
  useEffect(() => { definirLista('cor', col.items.map((c) => c.name), async (name) => { await addRef.current.col({ name }) }) }, [col.items])
  useEffect(() => { definirLista('marca', brd.items.map((c) => c.name), async (name) => { await addRef.current.brd({ name, site: '' }) }) }, [brd.items])
  useEffect(() => { definirLista('fornecedor', sup.items.map((c) => c.name), async (name) => { await addRef.current.sup({ ...supplierVazio(), name }) }) }, [sup.items])
  useEffect(() => { definirLista('material', mat.items.map((c) => c.name), async (name) => { await addRef.current.mat({ name }) }) }, [mat.items])
  const cli = useList<Cliente, ClienteDraft>({ nome: 'cliente', read: readClientes, write: writeClientes, user, api: cloud?.clientes ?? null,
    addLocal: addCliente, toDraft: ({ id: _id, ...d }) => d })
  const ped = useList<Pedido, PedidoDraft>({ nome: 'pedido', read: readPedidos, write: writePedidos, user, api: cloud?.pedidos ?? null,
    addLocal: addPedido, toDraft: ({ id: _id, ...d }) => d })
  const pro = useList<Pronto, ProntoDraft>({ nome: 'produto pronto', read: readProntos, write: writeProntos, user, api: cloud?.prontos ?? null,
    addLocal: addPronto, toDraft: ({ id: _id, ...d }) => d })
  const can = useList<Canal, CanalDraft>({ nome: 'canal de venda', read: readCanais, write: writeCanais, user, api: cloud?.canais ?? null,
    addLocal: addCanal, toDraft: ({ id: _id, ...d }) => d })
  const ach = useList<Achado, AchadoDraft>({ nome: 'achado', read: readAchados, write: writeAchados, user, api: cloud?.achados ?? null,
    addLocal: addAchado, toDraft: ({ id: _id, criadoEm: _c, ...d }) => d })
  const anu = useList<Anuncio, AnuncioDraft>({ nome: 'anúncio', read: readAnuncios, write: writeAnuncios, user, api: cloud?.anuncios ?? null,
    addLocal: gravarLocal, toDraft: ({ id: _id, atualizadoEm: _a, ...d }) => d })
  const pub = useList<Publicado, PublicadoDraft>({ nome: 'histórico', read: readPublicados, write: writePublicados, user, api: cloud?.publicados ?? null,
    addLocal: addPublicado, toDraft: ({ id: _id, criadoEm: _c, ...d }) => d })
  // Sem canal salvo (conta nova), os sugeridos valem para os pedidos até a pessoa salvar os dela.
  const canais = can.items.length ? can.items : CANAIS_SUGERIDOS.map((c, i) => ({ id: `sug-${i}`, ...c }))
  const lan = useList<Lancamento, LancamentoDraft>({ nome: 'lançamento', read: readLancamentos, write: writeLancamentos, user, api: cloud?.lancamentos ?? null,
    addLocal: addLancamento, toDraft: ({ id: _id, ...d }) => d })
  // Listas que nascem do uso (CampoLista): categorias do estoque e das despesas, nomes de insumo.
  useEffect(() => { definirListaDoUso('categoriaEstoque', stock.items.map((s) => s.category)) }, [stock.items])
  useEffect(() => { definirListaDoUso('insumo', stock.items.map((s) => s.name)) }, [stock.items])
  const com = useList<Compra, CompraDraft>({ nome: 'compra', read: readCompras, write: writeCompras, user, api: cloud?.compras ?? null,
    addLocal: addCompra, toDraft: ({ id: _id, ...d }) => d })
  // Nova compra: grava a compra e, ligados pelo ref, os rolos, a entrada no estoque e os lançamentos (pagos ou a pagar).
  // O que foi digitado de novo na compra entra nas listas da pessoa (as do app não mudam). Vale para nova e editada.
  const listasDaCompra = async (c: CompraDraft) => {
    const tem = (l: string[], v: string) => !v.trim() || l.some((x) => foldText(x) === foldText(v.trim()))
    if (c.tipoLocal !== 'marketplace' && !tem(sup.items.map((x) => x.name), c.local)) await sup.add({ ...supplierVazio(), name: c.local })
    for (const i of c.itens.filter((x) => x.tipo === 'filamento')) {
      if (!tem([...BRANDS, ...brd.items.map((b) => b.name)], i.marca)) await brd.add({ name: i.marca, site: '' })
      if (!tem([...COLORS, ...col.items.map((x) => x.name)], i.cor)) await col.add({ name: i.cor })
      if (!tem([...MATERIALS, ...mat.items.map((x) => x.name)], i.material)) await mat.add({ name: i.material })
    }
  }
  const registrarCompra = async (d: CompraDraft) => {
    const c = normalizarCompra(d)
    await com.add(c)
    await listasDaCompra(c)
    for (const r of rolosDaCompra(c)) await fil.add(r)
    for (const i of insumosDaCompra(c)) {
      const s = stock.items.find((x) => foldText(x.name.trim()) === foldText(i.nome.trim()))
      if (s) await stock.update({ ...s, qty: Math.min(1_000_000, s.qty + i.qtd), costCents: i.custoCents })
      else await stock.add({ name: i.nome, category: 'Insumos', qty: i.qtd, min: 0, costCents: i.custoCents, supplier: i.loja })
    }
    for (const l of lancamentosDaCompra(c)) await lan.add(l)
  }
  // Editar a compra (11/12/2026): ajusta no lugar rolos, estoque e lançamentos ligados a ela. Regras em domain/editarCompra.ts.
  const preverEdicao = (antiga: Compra, d: CompraDraft) => planoEdicaoCompra(antiga, normalizarCompra({ ...d, ref: antiga.ref }), { rolos: fil.items, estoque: stock.items, lancs: lan.items })
  const editarCompra = async (antiga: Compra, d: CompraDraft) => {
    const c = normalizarCompra({ ...d, ref: antiga.ref })
    const p = planoEdicaoCompra(antiga, c, { rolos: fil.items, estoque: stock.items, lancs: lan.items })
    if (p.erros.length) throw new Error(p.erros.join(' '))
    await com.update({ id: antiga.id, ...c }, { lancar: true })
    await listasDaCompra(c)
    await fil.updateMany(p.rolos.atualizar)
    if (p.rolos.remover.length) await fil.remove(p.rolos.remover)
    for (const r of p.rolos.criar) await fil.add(r)
    await stock.updateMany(p.estoque.atualizar)
    for (const s of p.estoque.criar) await stock.add(s)
    await lan.updateMany(p.lancs.atualizar)
    if (p.lancs.remover.length) {
      await lan.remove(p.lancs.remover)
      // Comprovante ligado a uma parcela que deixou de existir volta para a fila "A identificar".
      for (const x of cmp.items.filter((x) => p.lancs.remover.includes(x.lancamentoId))) await cmp.update({ ...x, lancamentoId: '' })
    }
    for (const l of p.lancs.criar) await lan.add(l)
  }
  // Excluir a compra: some com os lançamentos dela e com os rolos ainda não usados; o estoque volta.
  const excluirCompra = async (c: Compra) => {
    const ids = lan.items.filter((l) => l.compraId === c.ref).map((l) => l.id)
    if (ids.length) await lan.remove(ids)
    const rolos = fil.items.filter((f) => f.compraId === c.ref && !(f.usedG ?? 0)).map((f) => f.id)
    if (rolos.length) await fil.remove(rolos)
    for (const i of insumosDaCompra(c)) {
      const s = stock.items.find((x) => foldText(x.name.trim()) === foldText(i.nome.trim()))
      if (s) await stock.update({ ...s, qty: Math.max(0, s.qty - i.qtd) })
    }
    // Comprovante anexado na compra volta para a fila "A identificar" (não se perde).
    for (const x of cmp.items.filter((x) => x.lancamentoId === ligadoACompra(c.ref))) await cmp.update({ ...x, lancamentoId: '' })
    await com.remove(c.id)
  }
  const pagarParcela = async (lancs: Lancamento[], data: string, contaFinId = '') => { for (const l of lancs) await lan.update({ ...l, aPagar: false, data, pagoComId: contaFinId }) }
  const cfn = useList<ContaFin, ContaFinDraft>({ nome: 'conta', read: readContasFin, write: writeContasFin, user, api: cloud?.contasFin ?? null,
    addLocal: addContaFin, toDraft: ({ id: _id, ...d }) => d })
  const fila = useList<ItemFila, ItemFilaDraft>({ nome: 'item da fila', read: readFila, write: writeFila, user, api: cloud?.fila ?? null,
    addLocal: addFila, toDraft: ({ id: _id, ...d }) => d })
  const soc = useList<Socio, SocioDraft>({ nome: 'sócio', read: readSocios, write: writeSocios, user, api: cloud?.socios ?? null,
    addLocal: addSocio, toDraft: ({ id: _id, ...d }) => d })
  const cfx = useList<ContaFixa, ContaFixaDraft>({ nome: 'conta fixa', read: readContas, write: writeContas, user, api: cloud?.contasFixas ?? null,
    addLocal: addConta, toDraft: ({ id: _id, ...d }) => d })
  useEffect(() => { definirListaDoUso('categoriaDespesa', categoriasUsadas(lan.items, cfx.items)) }, [lan.items, cfx.items])
  const con = useList<Consignacao, ConsignacaoDraft>({ nome: 'consignação', read: readConsig, write: writeConsig, user, api: cloud?.consignacoes ?? null,
    addLocal: addConsig, toDraft: ({ id: _id, ...d }) => d })
  // Canal novo quando a pessoa ainda usa os sugeridos: grava os sugeridos antes, para eles não sumirem dos pedidos.
  const addCanalMantendo = async (d: CanalDraft) => { if (!can.items.length) for (const s of CANAIS_SUGERIDOS) if (s.nome !== d.nome) await can.add(s); await can.add(d) }
  const [imposto, setImpostoLocal] = useState<Imposto>(readImposto)
  const setImposto = (i: Imposto) => { setImpostoLocal(i); writeImposto(i); if (user && cloud) void cloud.preferences.setImposto(i).catch(() => {}) }
  // Plano de contas da DRE (13/12/2026): no aparelho e, com conta, nas preferências da nuvem.
  const [planoContas, setPlanoLocal] = useState<PlanoContas>(readPlanoContas)
  const setPlanoContas = (p: PlanoContas) => { setPlanoLocal(p); writePlanoContas(p); if (user && cloud) void cloud.preferences.setPlanoContas(p).catch(() => {}) }
  useEffect(() => { if (user && cloud) void cloud.preferences.getPlanoContas().then((p) => { if (p) { setPlanoLocal(p); writePlanoContas(p) } }) }, [user])
  const [reserva, setReservaLocal] = useState<number>(readReserva)
  const setReserva = (n: number) => { setReservaLocal(n); writeReserva(n); if (user && cloud) void cloud.preferences.setReserva(n).catch(() => {}) }
  useEffect(() => { if (user && cloud) void cloud.preferences.getReserva().then((n) => { if (n !== null) { setReservaLocal(n); writeReserva(n) } }) }, [user])
  useEffect(() => { if (user && cloud) void cloud.preferences.getImposto().then((i) => { if (i) { setImpostoLocal(i); writeImposto(i) } }) }, [user])
  // Ao entrar na conta, abre a tela que a pessoa escolheu (padrão: a calculadora).
  const prevUser = useRef<string | null>(null)
  useEffect(() => {
    if (user && !prevUser.current && readStartPage() === 'inicio' && (location.hash === '' || location.hash === '#/' || location.hash === '#/calculadora')) location.hash = '#/inicio'
    prevUser.current = user
  }, [user])
  // Tema na conta: ao entrar, usa o da conta; ao trocar, guarda na conta (sem a tabela, fica só no aparelho).
  useEffect(() => {
    const c = cloud
    if (!(user && c)) { registrarGuardarTema(null); return }
    let vivo = true
    void c.preferences.getTheme().then((t) => { if (vivo && t) aplicarTemaDaConta(t) })
    registrarGuardarTema((t) => { void c.preferences.setTheme(t).catch(() => {}) })
    return () => { vivo = false; registrarGuardarTema(null) }
  }, [user])
  const localCalcs = user && cloud ? readSaved().length : 0
  const importCalcs = async () => {
    if (!(user && cloud)) return
    const local = readSaved(); let sent = 0
    try {
      for (const c of [...local].reverse()) { await cloud.save(c.name, c.input); sent++ }
      writeSaved([]); setCloudMsg(`${sent} cálculos enviados para a nuvem.`)
    } catch (e) { writeSaved(local.slice(0, local.length - sent)); setCloudMsg((e as Error).message) }
    setSaved(await cloud.list())
  }
  useEffect(() => {
    if (!cloud) return
    if (!user) { setSaved(readSaved()); setCloudMsg(''); return }
    cloud.list().then((l) => { setSaved(l); setCloudMsg('') }).catch((e: Error) => setCloudMsg(e.message))
  }, [user])

  const onSave = (name: string, input: CostInput, kind: Kind) => salvando(`Salvando ${kind === 'parte' ? 'parte' : 'cálculo'}`, async (passo) => {
    // Cadastro único: o que sai da Calculadora é salvo como produto de uma parte só, no mesmo lugar do Produto.
    passo('Conferindo o cálculo')
    const primeiro = linhas.length === 0
    await prod.add({ name, input: calcParaProduto(input), kind })
    if (primeiro && !user) dispatchEvent(new Event(REABRIR))
  })
  const onDelete = async (ids: string | string[]) => {
    const list = Array.isArray(ids) ? ids : [ids]
    if (!(user && cloud)) return update(saved.filter((x) => !list.includes(x.id)))
    try { for (const id of list) await cloud.remove(id); setSaved(await cloud.list()); setCloudMsg('') } catch (e) { setCloudMsg((e as Error).message) }
  }


  // Partes reaproveitadas sempre no custo mais novo (opção A): produtos e cálculos que as usam já vêm atualizados.
  const atual = comPartesAtuais(saved, prod.items)
  const linhas = atual.linhas
  const partes = linhas.filter((l) => l.kind === 'parte')
  const rolos = rolosDisponiveis(fil.items)
  const [aberto, setAberto] = useState<SavedProduct | null>(null)
  const [abaPainel, setAbaPainel] = useState<AbaPainel>('geral')
  // Abrir um trabalho salvo: cada origem abre na tela que tem os campos dela (por enquanto).
  // Produto digitado num pedido, sem custo ainda: abre a Calculadora com o mesmo nome (salvar com esse nome liga tudo).
  const calcularProduto = (nome: string) => { setForm(initial); setWork({ name: nome, kind: 'produto' }); location.hash = '#/calculadora' }
  // "Calcular preço" do MakerMolde: leva nome, peso estimado e quantidade; o que é da oficina (filamento, energia, margem) fica como está.
  const [doMolde, setDoMolde] = useState('')
  const precoDoMolde = (p: PecaParaPreco) => {
    const grams = pesoTexto(p.gramas)
    setForm((f) => ({ ...resetado(f), grams, quantity: String(Math.max(1, Math.round(p.pecas))) }))
    setWork({ name: p.nome, kind: 'produto' }); setTravado(false); setDoMolde(grams); location.hash = '#/calculadora'
  }
  // Cálculo salvo abre só para consulta; mexer pede "Editar cálculo" (dono, 05/12: evita mudar custo sem querer).
  const [travado, setTravado] = useState(false)
  const abrirLinha = (l: Linha) => {
    if (l.origem === 'calculo') {
      const c = atual.calcs.find((x) => x.id === l.id)
      if (c) { setForm(toForm(c.input)); setWork({ name: c.name, kind: c.kind === 'parte' ? 'parte' : 'produto' }); setTravado(true); location.hash = '#/calculadora' }
      return
    }
    const p = atual.produtos.find((x) => x.id === l.id)
    if (!p) return
    // Salvo pela Calculadora (um lote simples) volta para a Calculadora; o resto abre no Produto.
    const lote = produtoParaCalc(p.input)
    if (lote) { setForm(toForm(lote)); setWork({ name: p.name, kind: p.kind === 'parte' ? 'parte' : 'produto' }); setTravado(true); location.hash = '#/calculadora'; return }
    setAberto(p); location.hash = '#/produto'
  }
  // Não exclui um produto (a última versão de um nome) que esteja em pedido, produto pronto ou consignação.
  const [avisoExcluir, setAvisoExcluir] = useState('')
  const apagarLinhas = (ls: Linha[]) => {
    setAvisoExcluir('')
    const ids = new Set(ls.map((l) => l.id))
    for (const nome of new Set(ls.map((l) => l.name))) {
      const fica = linhas.some((l) => !ids.has(l.id) && foldText(l.name) === foldText(nome))
      if (fica) continue
      const usos = usosDoProduto(nome, { pedidos: ped.items, prontos: pro.items, consig: con.items.flatMap((c) => c.itens) })
      if (usos.length) { setAvisoExcluir(`Não dá para excluir "${nome}": ele está em ${usos.join(', ')}. Tire de lá primeiro (ou exclua só uma versão antiga).`); return }
    }
    const calc = ls.filter((l) => l.origem === 'calculo').map((l) => l.id)
    const prods = ls.filter((l) => l.origem === 'produto').map((l) => l.id)
    if (calc.length) void onDelete(calc)
    if (prods.length) void prod.remove(prods)
  }

  if (semConta && !(ROTAS_LIVRES as readonly string[]).includes(route)) {
    return (
      <main className="wrap">
        <Nav route={route} account={account} />
        {authPronto ? <TelaBloqueada rota={route} onEntrar={account?.signIn} /> : <p className="note">Carregando...</p>}
      </main>
    )
  }
  // Com conta: a área precisa do plano certo. Enquanto o plano carrega, espera (não pisca a trava).
  const recurso = RECURSO_DA_ROTA[route]
  if (!semConta && recurso && (!plano || !pode(plano, recurso))) {
    return (
      <main className="wrap">
        <Nav route={route} account={account} />
        {plano ? <TelaBloqueada rota={route} plano={nomePlano(PLANO_MINIMO[recurso])} /> : <p className="note">Carregando...</p>}
      </main>
    )
  }
  if (route === 'laboratorio') {
    if (acessoLab) return (
      <Laboratorio dados={{ nome: perfil?.nome ?? '', email: user, plano, hoje: hojeISO(), linhas, produtos: atual.produtos, partes, rolos, canais, imposto,
        calculos: saved, salvarCalculo: onSave,
        listas: { filamentos: fil, impressoras: prn, produtos: prod, fornecedores: sup, marcas: brd, cores: col, materiais: mat, estoque: stock, clientes: cli, pedidos: ped,
          prontos: pro, canais: can, achados: ach, anuncios: anu, lancamentos: lan, contasFixas: cfx, contasFin: cfn, compras: com, fila, socios: soc, consignacoes: con } }} />
    )
    return (
      <main className="wrap">
        <Nav route="laboratorio" account={account} />
        {acessoLab === null ? <p className="note">Carregando...</p> : <Aviso info="Esta área ainda não está aberta." />}
      </main>
    )
  }
  if (route === 'perfil') {
    return (
      <main className="wrap">
        <Nav route="perfil" account={account} />
        <Cabecalho titulo="Meu perfil" />
        <PaginaPerfil nome={perfil?.nome ?? ''} email={semConta ? null : user} foto={perfil?.foto ?? null} plano={assinatura ? nomePlano(assinatura.efetivo) : 'Grátis'}
          fundador={fundadorAtual} onEntrar={account?.signIn} onSair={account?.signOut} />
        {!semConta && cloud && <Equipe api={cloud.equipe} oficina={oficina} meuEmail={user ?? ''} />}
      </main>
    )
  }
  if (route === 'planos') {
    return (
      <main className="wrap">
        <Nav route="planos" account={account} />
        <Cabecalho titulo="Planos" />
        <Planos assinatura={semConta ? null : assinatura} logado={!semConta} onEntrar={account?.signIn}
          fundador={semConta ? null : vagaFundador} listaApi={user && cloud ? cloud.fundadores : null} onMudouLista={lerFundador} />
      </main>
    )
  }
  if (route === 'calculadora') {
    if (semConta) return <Calculator pesoDoMolde={doMolde} canais={canais} imposto={imposto} semConta carregando={carregandoConta} onEntrar={account?.signIn} supplies={[]} savedParts={[]} form={form} setForm={setForm} onSave={async () => {}} work={work} setWork={setWork} mode={mode} setMode={setMode} account={account} filaments={[]} printers={[]} user={null} />
    return <Calculator pesoDoMolde={doMolde} canais={canais} imposto={imposto} travado={travado} onEditar={() => setTravado(false)} trabalhos={linhas} onAbrir={abrirLinha} semGcode={!!plano && !pode(plano, 'gcode')} supplies={stock.items} onAddSupply={!plano || pode(plano, 'estoque') ? stock.add : undefined} savedParts={partes} onAddFilament={fil.add} onAddPrinter={prn.add} form={form} setForm={setForm} onSave={onSave} work={work} setWork={setWork} mode={mode} setMode={setMode} account={account} filaments={rolos} printers={prn.items} user={user} />
  }
  if (route === 'filamentos') {
    return (
      <main className="wrap" data-tab="pagina">
        <Nav route="filamentos" account={account} />
        <Cabecalho titulo="Meus filamentos" ajuda="Cadastre cada rolo com o preço que você pagou. Na calculadora (modo Avançado) você escolhe o rolo e o custo já vem certo." />
        <ImportBar count={fil.localCount} what="filamentos" onImport={fil.importLocal} />
        <Filamentos list={fil.items} onUpdate={fil.update} suppliers={sup.items} brands={brd.items} colors={col.items} onAdd={fil.add} onRemove={fil.remove}
          onAddSupplier={sup.add} onAddBrand={brd.add} onAddColor={col.add} msg={fil.msg} />
      </main>
    )
  }
  if (route === 'fornecedores') {
    return (
      <main className="wrap" data-tab="pagina">
        <Nav route="fornecedores" account={account} />
        <Cabecalho titulo="Fornecedores" ajuda="De onde vêm seus filamentos e insumos. Marcas e lojas diferentes têm preços e condições diferentes." />
        <ImportBar count={sup.localCount} what="fornecedores" onImport={sup.importLocal} />
        <Fornecedores compras={com.items} list={sup.items} clientes={!plano || pode(plano, 'pedidos') ? cli.items : []} onAddCliente={!plano || pode(plano, 'pedidos') ? cli.add : undefined} onAdd={sup.add} onUpdate={(s) => sup.update({ id: s.id, ...normalizarSupplier(s) })} onRemove={sup.remove} msg={sup.msg} />
      </main>
    )
  }
  if (route === 'marcas') {
    return (
      <main className="wrap" data-tab="pagina">
        <Nav route="marcas" account={account} />
        <Cabecalho titulo="Marcas" ajuda="Marcas de filamento além das sugestões, com site e as temperaturas que o fabricante recomenda." />
        <ImportBar count={brd.localCount} what="marcas" onImport={brd.importLocal} />
        <Marcas list={brd.items} onAdd={brd.add} onUpdate={brd.update} onRemove={brd.remove} msg={brd.msg} />
      </main>
    )
  }
  if (route === 'cores') {
    return (
      <main className="wrap" data-tab="pagina">
        <Nav route="cores" account={account} />
        <Cabecalho titulo="Cores e tipos de filamento" ajuda="Cores e tipos além das listas prontas do app. Aparecem em todo campo de cor e de tipo de filamento do app." />
        <ImportBar count={col.localCount} what="cores" onImport={col.importLocal} />
        <Cores list={col.items} onAdd={col.add} onRemove={col.remove} msg={col.msg} />
        <TiposFilamento list={mat.items} onAdd={mat.add} onRemove={mat.remove} msg={mat.msg} />
      </main>
    )
  }
  if (route === 'estoque') {
    return (
      <main className="wrap" data-tab="pagina">
        <Nav route="estoque" account={account} />
        <Cabecalho titulo="Estoque de insumos" ajuda="Chaveiros, copos de alumínio, LEDs, ímãs e tudo que você compra pronto. Esses itens também aparecem no produto com partes." />
        <ImportBar count={stock.localCount} what="itens de estoque" onImport={stock.importLocal} />
        <Estoque list={stock.items} suppliers={sup.items} onAdd={stock.add} onUpdate={stock.update} onRemove={stock.remove} onAddSupplier={sup.add} msg={stock.msg} />
      </main>
    )
  }
  if (route === 'clientes') {
    return (
      <main className="wrap" data-tab="pagina">
        <Nav route="clientes" account={account} />
        <Cabecalho titulo="Clientes" ajuda="Quem compra de você, com o contato e o histórico de pedidos. Com telefone, aparece o botão de WhatsApp." />
        <ImportBar count={cli.localCount} what="clientes" onImport={cli.importLocal} />
        <Clientes list={cli.items} pedidos={ped.items} fornecedores={sup.items} onAddFornecedor={sup.add} onAdd={cli.add} onUpdate={cli.update} onRemove={cli.remove} msg={cli.msg} />
      </main>
    )
  }
  if (route === 'financeiro') {
    return (
      <main className="wrap">
        <Nav route="financeiro" account={account} />
        <Cabecalho titulo="Financeiro" ajuda="O dinheiro real do mês: o que entrou dos pedidos, o que saiu (compras, contas e despesas) e quanto sobrou. Compras de filamento entram sozinhas; contas fixas aparecem todo mês para marcar como pagas." />
        <ImportBar count={lan.localCount + cfx.localCount} what="lançamentos e contas" onImport={async () => { await cfx.importLocal(); await lan.importLocal() }} />
        <Financeiro clientes={!plano || pode(plano, 'pedidos') ? cli.items : []} fornecedores={sup.items} onAddCliente={!plano || pode(plano, 'pedidos') ? cli.add : undefined} onAddFornecedor={sup.add}
          pedidos={ped.items} filamentos={fil.items} lancs={lan.items} contas={cfx.items}
          onAddLanc={lan.add} onUpdateLanc={(l) => lan.update({ id: l.id, ...normalizarLancamento(l) })} onRemoveLanc={lan.remove}
          onAddConta={cfx.add} onUpdateConta={(c) => cfx.update({ id: c.id, ...normalizarConta(c) })} onRemoveConta={cfx.remove}
          producoes={user && cloud ? cloud.producoes : null} insumos={stock.items} reserva={reserva} onReserva={setReserva} plano={planoContas} onPlano={setPlanoContas}
          compras={com.items} listas={{ marcas: brd.items.map((b) => b.name), cores: col.items.map((x) => x.name), fornecedores: sup.items.map((x) => x.name) }} onCompra={registrarCompra} onEditarCompra={editarCompra} onPreverEdicao={preverEdicao} onExcluirCompra={excluirCompra} onPagarParcela={pagarParcela}
          socios={soc.items} onAddSocio={soc.add} onUpdateSocio={(x) => soc.update({ id: x.id, ...normalizarSocio(x) })} onRemoveSocio={soc.remove}
          comprovantes={cmp.items} onAddComp={cmp.add} onUpdateComp={(x) => cmp.update(x)} onRemoveComp={cmp.remove}
          contasFin={cfn.items} onAddContaFin={cfn.add} onUpdateContaFin={(x) => cfn.update({ id: x.id, ...normalizarContaFin(x) })} onRemoveContaFin={cfn.remove}
          extrato={user && cloud ? cloud.extrato : null} msg={lan.msg || cfx.msg || soc.msg || com.msg || cfn.msg || fil.msg || stock.msg} />
      </main>
    )
  }
  if (route === 'pedidos') {
    return (
      <main className="wrap">
        <Nav route="pedidos" account={account} />
        <Cabecalho titulo="Pedidos" ajuda="Do orçamento à entrega: itens, prazo, quanto entra, quanto já foi pago e o lucro de cada pedido. Peças deixadas em loja ficam em Consignação." />
        <ImportBar count={ped.localCount} what="pedidos" onImport={ped.importLocal} />
        <Pedidos list={ped.items} clientes={cli.items} produtos={linhas} prontos={pro.items} canais={canais} imposto={imposto} contasFin={cfn.items} onAdd={ped.add} onUpdate={ped.update} onRemove={ped.remove}
          onAddCliente={cli.add} onProntos={pro.updateMany} msg={ped.msg || cli.msg || pro.msg} />
      </main>
    )
  }
  if (route === 'producao') {
    const ultimoProduto = atual.produtos[0]
    return (
      <main className="wrap">
        <Nav route="producao" account={account} />
        <Cabecalho titulo="Produção" ajuda="A fila de cada impressora: o que falta imprimir para os pedidos, o que vai em cada máquina e em que dia, e aviso quando duas impressoras precisam da mesma cor. Imprimi desconta os rolos." />
        <ImportBar count={fila.localCount} what="itens da fila" onImport={fila.importLocal} />
        <Personalizar pedidos={ped.items} onUpdate={ped.update} />
        <Fila list={fila.items} onAdd={fila.add} onUpdate={fila.update} onRemove={fila.remove} msg={fila.msg || fil.msg} printers={prn.items} rolos={fil.items} onRolos={fil.updateMany}
          pedidos={ped.items} produtos={atual.produtos} linhas={linhas} tarifa={ultimoProduto?.input.tariff ?? 1.03} />
      </main>
    )
  }
  if (route === 'achados') {
    return (
      <main className="wrap" data-tab="pagina">
        <Nav route="achados" account={account} />
        <Cabecalho titulo="Achados" ajuda="Links de anúncios que chamaram a atenção (Mercado Livre, Shopee...) e do STL do mesmo produto, para analisar depois se vale produzir." />
        <ImportBar count={ach.localCount} what="achados" onImport={ach.importLocal} />
        <Achados list={ach.items} onAdd={ach.add} onUpdate={ach.update} onRemove={ach.remove} msg={ach.msg} ler={cloud?.achados.ler ?? null}
          canais={canais} imposto={imposto} produtos={groupVersions(linhas).map((g) => g.latest)} oficina={oficinaBase(saved)} meta={metaCanaisPct()} />
      </main>
    )
  }
  if (route === 'personalizador') {
    return (
      <main className="wrap" data-tab="pagina">
        <Nav route="personalizador" account={account} />
        <Cabecalho titulo={NOME_PERSONALIZADOR} ajuda="Crie peças personalizadas sem saber modelar: escolha o modelo, escreva o nome, escolha a textura e baixe o arquivo pronto para o fatiador. Faz um nome ou uma lista inteira, separada por mesa de impressão." />
        <Personalizador email={semConta ? null : user} dono={donoAtual} onPreco={precoDoMolde} />
      </main>
    )
  }
  if (route === 'anuncios') {
    return (
      <main className="wrap" data-tab="pagina">
        <Nav route="anuncios" account={account} />
        <Cabecalho titulo="Anúncios" ajuda="Monte o anúncio e veja como ele fica no Mercado Livre e na Shopee: fotos, preço, título e descrição. São sugestões, não garantia de venda. Depois de publicar, guarde no histórico e avalie o que deu certo. O app também monta o pedido para a IA com o seu custo e as taxas do canal; você cola a resposta." />
        <ImportBar count={anu.localCount} what="anúncios" onImport={anu.importLocal} />
        <Anuncios produtos={groupVersions(linhas).map((g) => g.latest)} list={anu.items} canais={canais} imposto={imposto} plano={plano} meta={metaCanaisPct()} fotos={anu.online ? cloud!.fotosAnuncio : fotosLocais} onSalvar={anu.add} msg={anu.msg}
          historico={{ itens: pub.items, pedidos: !plano || pode(plano, 'pedidos') ? ped.items : null, msg: pub.msg, onAdd: pub.add, onUpdate: (p) => pub.update(p, { lancar: true }), onRemove: pub.remove }} />
      </main>
    )
  }
  if (route === 'canais') {
    return (
      <main className="wrap">
        <Nav route="canais" account={account} />
        <Cabecalho titulo="Canais de venda" ajuda="Onde você vende (venda direta, marketplaces e lojas), as taxas de cada um e o preço certo para cada canal." />
        <ImportBar count={can.localCount} what="canais" onImport={can.importLocal} />
        <Canais list={can.items} sugeridos={canais} produtos={linhas} imposto={imposto} onImposto={setImposto} onAdd={addCanalMantendo} onAddSugerido={can.add} onUpdate={can.update} onRemove={can.remove} msg={can.msg} pedidos={!plano || pode(plano, 'pedidos') ? ped.items : null} />
      </main>
    )
  }
  if (route === 'consignacao') {
    return (
      <main className="wrap">
        <Nav route="consignacao" account={account} />
        <Cabecalho titulo="Consignação" ajuda="Peças que você deixa em lojas: o que está em cada loja, quando é o acerto e quanto você recebe. As peças saem de Produtos prontos e voltam se não venderem." />
        <ImportBar count={con.localCount} what="remessas" onImport={con.importLocal} />
        <ConsignacaoTela list={con.items} lojas={canais.filter((c) => c.tipo === 'loja')} prontos={pro.items} pedidos={ped.items} imposto={imposto}
          onAdd={con.add} onUpdate={con.update} onRemove={con.remove} onProntos={pro.updateMany} onAddPronto={pro.add} onAddPedido={ped.add} onAddLoja={addCanalMantendo}
          msg={con.msg || pro.msg || ped.msg || can.msg} />
      </main>
    )
  }
  if (route === 'prontos') {
    return (
      <main className="wrap" data-tab="pagina">
        <Nav route="prontos" account={account} />
        <Cabecalho titulo="Produtos prontos" ajuda="Peças já impressas esperando venda. Separado do estoque de insumos, que é o que você compra para montar." />
        <ImportBar count={pro.localCount} what="produtos prontos" onImport={pro.importLocal} />
        <ProdutosProntos list={pro.items} produtos={linhas} onAdd={pro.add} onUpdate={pro.update} onRemove={pro.remove} msg={pro.msg} />
      </main>
    )
  }
  if (route === 'impressoras') {
    return (
      <main className="wrap" data-tab="pagina">
        <Nav route="impressoras" account={account} />
        <Cabecalho titulo="Impressoras" ajuda="Cadastre a sua impressora com o consumo, o preço e a vida útil. Na calculadora e no produto você escolhe e os campos já vêm preenchidos." />
        <ImportBar count={prn.localCount} what="impressoras" onImport={prn.importLocal} />
        <Impressoras list={prn.items} onAdd={prn.add} onUpdate={prn.update} onRemove={prn.remove} msg={prn.msg} />
      </main>
    )
  }
  if (route === 'produto') {
    return (
      <main className="wrap">
        <Nav route="produto" account={account} />
        <ImportBar count={prod.localCount} what="produtos" onImport={prod.importLocal} />
        <AvisoPartes mudancas={atual.mudancas} />
        <Produto canais={canais} imposto={imposto} meta={metaCanaisPct()} pedidos={!plano || pode(plano, 'pedidos') ? ped.items : null} filaments={rolos} printers={prn.items} supplies={stock.items} linhas={linhas} msg={avisoExcluir || prod.msg}
          semCusto={produtosSemCusto(ped.items, linhas.map((l) => l.name))} onUnica={calcularProduto} produtos={atual.produtos}
          semGcode={!!plano && !pode(plano, 'gcode')}
          onSave={(name, input, kind) => salvando(`Salvando ${kind === 'parte' ? 'parte' : 'produto'}`, async (passo) => {
            passo('Conferindo o plano')
            // Grátis: 1 produto com várias partes (produto de uma parte só, vindo da Calculadora, não conta).
            const comPartes = prod.items.filter((x) => produtoParaCalc(x.input) === null).map((x) => x.name)
            if (plano && produtoParaCalc(input) === null && !cabeProduto(plano, comPartes, name, 'produtosComPartes')) throw new Error(`Plano Grátis: 1 produto com várias partes. Para montar mais, assine o Comunidade.`)
            const primeiro = linhas.length === 0; await prod.add({ name, input, kind }); if (primeiro && !user) dispatchEvent(new Event(REABRIR))
          })} onAbrir={abrirLinha} onApagar={apagarLinhas} aberto={aberto} onAberto={() => setAberto(null)}
          onAddFilament={fil.add} onAddPrinter={prn.add} onAddSupply={!plano || pode(plano, 'estoque') ? stock.add : undefined} savedParts={partes} />
      </main>
    )
  }
  // Alertas do dia: os mesmos no Painel e no Início (um lugar só).
  const alertasDoDia = () => [
          !plano || pode(plano, 'financeiro') ? alertaAPagar({ socios: soc.items, lancs: lan.items, contas: cfx.items, hoje: hojeISO(),
            cartoes: Object.fromEntries(cfn.items.filter((x) => x.tipo === 'cartao' && !x.dono).map((x) => [x.id, nomeContaFin(x)])) }) : null,
          !plano || pode(plano, 'pedidos') ? alertaEntregas(ped.items, hojeISO()) : null,
          alertaCompra({ rolos: fil.items, insumos: !plano || pode(plano, 'estoque') ? stock.items : [], podeComprar: !plano || pode(plano, 'financeiro'),
            fila: !plano || pode(plano, 'pedidos') ? fila.items : [], faltas: !plano || pode(plano, 'pedidos') ? faltaImprimir(ped.items, fila.items, atual.produtos, linhas) : [] }),
  ]
  if (route === 'inicio' && !semConta) {
    const al = alertasDoDia()
    return (
      <main className="wrap">
        <Nav route="inicio" account={account} />
        <Inicio nome={perfil?.nome ?? ''} hoje={hojeISO()}
          sobrouMes={!plano || pode(plano, 'financeiro') ? resultadoMes({ pedidos: ped.items, filamentos: fil.items, lancs: lan.items, contas: cfx.items, mes: mesDeData(hojeISO()), hoje: hojeISO() }).sobrou : null} pedidos={!plano || pode(plano, 'pedidos') ? ped.items : null} fila={!plano || pode(plano, 'pedidos') ? fila.items : null}
          alertas={al.some(Boolean) ? <AlertasPainel alertas={al} /> : null} />
      </main>
    )
  }
  if (route === 'painel') {
    return (
      <main className="wrap">
        <Nav route="painel" account={account} />
        <Cabecalho titulo="Painel" abrirAba={(t) => { if (t === 'geral' || t === 'producao' || t === 'resumo' || t === 'margens' || t === 'analises') setAbaPainel(t) }}
          sub={new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }).replace(/^./, (c) => c.toUpperCase())}
          ajuda={user ? `Números do mês, margem dos produtos e rolos em uso. Seus cálculos ficam na nuvem, na conta ${user}; os salvos antes de entrar continuam só neste navegador.`
            : 'Números do mês, margem dos produtos e rolos em uso. Seus cálculos ficam salvos neste navegador.'}
          acoes={<>
            {(!plano || pode(plano, 'painel')) && <button type="button" onClick={() => setAbaPainel('producao')}>Registrar produção</button>}
            {(!plano || pode(plano, 'pedidos')) && <a className="btnlink primary" href="#/pedidos" onClick={() => { try { sessionStorage.setItem('makercusto:novo-pedido', '1') } catch { /* sem armazenamento */ } }}>Novo pedido</a>}
          </>} />
        <AlertasPainel alertas={alertasDoDia()} />
        <AvisoPartes mudancas={atual.mudancas} />
        <ImportBar count={localCalcs} what="cálculos" onImport={importCalcs} />
        <Aviso erro={cloudMsg} />
        <Dashboard fila={!plano || pode(plano, 'pedidos') ? fila.items : []} jobs={linhas} onOpen={abrirLinha} onDelete={apagarLinhas} aviso={avisoExcluir} aba={abaPainel} onAba={setAbaPainel} rolos={fil.items} onProduzir={fil.updateMany} historico={user && cloud ? cloud.producoes : null} soResumo={!!plano && !pode(plano, 'painel')} pedidos={!plano || pode(plano, 'pedidos') ? ped.items : null}
          estoques={{ insumos: stock.items, onInsumos: stock.updateMany, prontos: pro.items, onProntos: pro.updateMany, onAddPronto: pro.add }} />
      </main>
    )
  }
  if (route === 'qa') {
    return (
      <main className="wrap">
        <Nav route="qa" account={account} />
        <Cabecalho titulo="Área administrativa" ajuda="Só para o administrador: o resumo de uso para decidir melhorias, os usuários, os pedidos de ajuda, as configurações do sistema, as tarefas e o teste guiado." />
        {souDono ? <AreaAdmin api={user && cloud ? cloud.admin : null} qa={user && cloud ? cloud.qa : null} /> : <Aviso info="Esta área é só da conta do administrador." />}
      </main>
    )
  }
  if (route === 'ajuda') {
    return (
      <main className="wrap">
        <Nav route="ajuda" account={account} />
        <Cabecalho titulo="Ajuda" ajuda="Perguntas e respostas sobre o app. Busque pela dúvida ou abra o assunto." />
        <Ajuda />
      </main>
    )
  }
  if (route === 'dicas') {
    return (
      <main className="wrap">
        <Nav route="dicas" account={account} />
        <Cabecalho titulo="Dicas" ajuda="Configurações e truques testados, em formato de checklist. Marque cada ajuste enquanto configura o fatiador." />
        <Dicas dono={donoAtual} />
      </main>
    )
  }
  return <Home account={account} />
}

type Account = { user: string | null; perfil?: Perfil | null; signIn: () => void; signOut: () => void } | null
// Plano da conta para o cabeçalho (aviso do teste). O App atualiza a cada renderização, antes de desenhar o Nav.
let assinaturaAtual: Assinatura | null = null
let donoAtual = false
let labAtual = false
let carregandoAtual = false
let fundadorAtual = false

/** Ferramentas do topo: calculadora rápida, tema claro/escuro e a bolinha do perfil. */
function Ferramentas({ account, abrirCalc, abrirNotas }: { account?: Account; abrirCalc: () => void; abrirNotas: () => void }) {
  return (
    <span className="ferr">
      {/* 13/12: Instalar app fica primeiro (some depois de instalado), antes das ferramentas fixas. */}
      <BotaoInstalar />
      <OlhoVisitas />
      <BotaoAtualizar />
      <BotaoIcone icone={ICONES.calculadora} label="Calculadora rápida" onClick={abrirCalc} />
      <BotaoIcone icone={ICONES.notas} label="Notas rápidas" onClick={abrirNotas} />
      {labAtual && <span className="solab"><BotaoIcone icone={ICONES.laboratorio} label="Abrir o Laboratório" onClick={() => { location.hash = '#/laboratorio' }} /></span>}
      <TemaSeletor />
      {account && (account.user
        ? <a className="perfilbtn" href="#/perfil" aria-label={`Meu perfil: ${account.perfil?.nome || account.user}`} title="Meu perfil">
            {account.perfil?.foto
              ? <img className="avatar" src={account.perfil.foto} alt="" referrerPolicy="no-referrer" />
              : <span className="avatar" aria-hidden="true">{(account.perfil?.nome || account.user).slice(0, 1).toUpperCase()}</span>}
          </a>
        : <BotaoIcone icone={ICONES.usuario} label="Entrar com Google" onClick={account.signIn} />)}
    </span>
  )
}

function Nav({ route, account }: { route: string; account?: Account }) {
  const assinatura = assinaturaAtual
  const ref = useRef<HTMLElement>(null)
  const palco = usePalco()
  // O cabeçalho é fixo: guarda a altura para o card de resultado ficar logo abaixo dele.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    // No computador o menu é lateral: nada fixo em cima, então o resultado gruda no topo.
    const set = () => document.documentElement.style.setProperty('--navh', `${!el.classList.contains('pnav') && matchMedia('(min-width: 900px)').matches ? 0 : el.offsetHeight}px`)
    set()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(set)
    ro.observe(el)
    return () => ro.disconnect()
  }, [palco])
  // Calculadora rápida: guarda o último campo de texto em foco, para "Usar no campo".
  const [calc, setCalc] = useState(false)
  const [campoCalc, setCampoCalc] = useState<HTMLInputElement | null>(null)
  const ultimoCampo = useRef<HTMLInputElement | null>(null)
  useEffect(() => {
    const foco = (e: FocusEvent) => {
      const t = e.target
      if (t instanceof HTMLInputElement && !t.closest('.calcrapida') && !t.readOnly && ['text', 'search', ''].includes(t.type)) ultimoCampo.current = t
    }
    document.addEventListener('focusin', foco)
    return () => document.removeEventListener('focusin', foco)
  }, [])
  // Notas rápidas (11/12): uma janela por vez, para não ficar uma por cima da outra.
  const [notas, setNotas] = useState(false)
  const abrirCalc = () => { setCampoCalc(ultimoCampo.current?.isConnected ? ultimoCampo.current : null); setNotas(false); setCalc((v) => !v) }
  const abrirNotas = () => { setCalc(false); setNotas((v) => !v) }
  const cur = (r: string) => (route === r ? 'page' : undefined)
  const extraMais = <>{labAtual && <a href="#/laboratorio">Laboratório</a>}{donoAtual && <a href="#/qa" aria-current={cur('qa')}>Área administrativa</a>}<BotaoLayout /></>
  const ferramentas = <Ferramentas account={account} abrirCalc={abrirCalc} abrirNotas={abrirNotas} />
  return (
    <>
    {palco ? (
      <nav className="pnav" ref={ref} aria-label="Menu principal">
        <MenuPalco route={route} ferramentas={<div className="pferr-folha">{ferramentas}</div>}
          extra={<>{extraMais}{account?.user && <button type="button" className="linkish" onClick={account.signOut}>Sair da conta</button>}<VersaoApp email={account?.user} /></>} />
        <div className="pferr">{ferramentas}</div>
      </nav>
    ) : <>
    <nav className="nav" ref={ref} aria-label="Menu principal">
      <a className="brand" href="#/" aria-label="MakerCusto, início"><span className="brandcompleto"><Logo largura={150} /></span><span className="brandicone"><IconeMarca tamanho={48} /></span></a>
      {/* Menu novo (10/12/2026): itens em src/Menu.tsx. Lateral no computador; barra de baixo com Lançar e Mais no celular. */}
      <div className="navlinks">
        <MenuPrincipal route={route} extraMais={extraMais}
          rodapeFolha={<VersaoApp email={account?.user} className="somobilev" />} />
      </div>
      {/* Celular: as ferramentas ficam na barra de cima. Computador: elas vão para o cabeçalho do topo e aqui fica só o Sair. */}
      <span className="navtools">
        <span className="ferr-celular"><Ferramentas account={account} abrirCalc={abrirCalc} abrirNotas={abrirNotas} /></span>
        {account?.user && <button type="button" className="navitem sair" onClick={account.signOut}>{ICONES.sair}<span>Sair</span></button>}
        <VersaoApp email={account?.user} className="sodesktopv" />
      </span>
    </nav>
    <header className="topo" aria-label="Ferramentas">{ferramentas}</header>
    </>}
    {calc && <CalcRapida campo={campoCalc} onFechar={() => { setCalc(false); campoCalc?.focus() }} />}
    {notas && <NotasRapidas onFechar={() => setNotas(false)} api={account?.user && cloud && !emDemo() ? cloud.notas : null} />}
    <AvisoSistema />
    {account?.user && !emDemo() && <FaixaLancamento />}
    {emDemo() && <AvisoDemo />}
    {account && !account.user && !carregandoAtual && <AvisoConta onEntrar={account.signIn} />}
    {(!account || account.user) && <AvisoPlano assinatura={assinatura} />}
    </>
  )
}

function Home({ account }: { account?: Account }) {
  const [start, setStart] = useState(readStartPage)
  const pick = (v: 'calculadora' | 'inicio') => { setStart(v); writeStartPage(v) }
  return (
    <main className="wrap home">
      <Nav route="inicio" account={account} />
      <h1>MakerCusto</h1>
      <p className="lead">Descubra quanto custa cada peça impressa e qual preço cobrar.</p>
      <fieldset className="startpref"><legend>Ao entrar na conta, abrir</legend>
        <label><input type="radio" name="start" checked={start === 'calculadora'} onChange={() => pick('calculadora')} /> a calculadora</label>
        <label><input type="radio" name="start" checked={start === 'inicio'} onChange={() => pick('inicio')} /> esta tela, com atalhos</label>
      </fieldset>
      <div className="choices">
        <a className="choice main" href="#/calculadora">
          <strong>Calculadora</strong>
          <span>Custo por peça, preço sugerido e lucro.</span>
        </a>
        <a className="choice" href="#/produto">
          <strong>Produto com partes</strong>
          <span>Várias impressões, cores, purga e itens comprados.</span>
        </a>
        <a className="choice" href="#/impressoras">
          <strong>Impressoras</strong>
          <span>Catálogo com fonte e a sua impressora cadastrada.</span>
        </a>
        <a className="choice" href="#/filamentos">
          <strong>Filamentos</strong>
          <span>Cada rolo com o preço pago, marca e temperaturas.</span>
        </a>
        <a className="choice" href="#/marcas">
          <strong>Marcas e cores</strong>
          <span>Além das sugestões, com site e temperaturas.</span>
        </a>
        <a className="choice" href="#/fornecedores">
          <strong>Fornecedores</strong>
          <span>De onde vêm filamentos e insumos.</span>
        </a>
        <a className="choice" href="#/estoque">
          <strong>Estoque</strong>
          <span>Insumos para montar o produto, com aviso de estoque baixo.</span>
        </a>
        <a className="choice" href="#/painel">
          <strong>Painel</strong>
          <span>Seus cálculos salvos, margens e lucro por hora.</span>
        </a>
      </div>
    </main>
  )
}

// Valores de exemplo: troque pelos seus. Consumo, tarifa e vida útil são hipóteses.
const initial = {
  grams: '50', pricePerKg: '100', timeH: '3', timeM: '0', timeS: '0', watts: '150', tariff: '1,03',
  printerPrice: '3500', lifetimeHours: '3000', laborMinutes: '10', laborRate: '20',
  failurePct: '10', quantity: '1', marginPct: '50', soldPrice: '',
  bought: [] as ItemF[],
  // Avançado > Material (src/MaterialCalc.tsx): total com peça, purga e torre, ou por cor.
  matModo: 'total' as MatModo, matNome: '', modelG: '', flushedG: '', towerG: '', cores: [] as CorF[],
  ficha: null as FichaImpressao | null, // 13/12: como imprimir, do G-code importado
}
type Form = typeof initial
// Resetar cálculo (dono, 05/12): zera o que é do trabalho (peso, tempo, quantidade, mão de obra, preço cobrado, itens, cores)
// e mantém o que é da oficina (impressora, energia, preço do filamento, valor da hora, falhas e margem).
const resetado = (f: Form): Form => ({ ...f, grams: '', timeH: '', timeM: '', timeS: '', quantity: '1', laborMinutes: '', soldPrice: '', bought: [],
  matModo: 'total', matNome: '', modelG: '', flushedG: '', towerG: '', cores: [], ficha: null })
/** Gramas para o campo: uma casa até 10 g, inteiro acima. Nunca zero. */
export const pesoTexto = (g: number) => String(g < 10 ? Math.max(0.1, Math.round(g * 10) / 10) : Math.round(g)).replace('.', ',')
const RASCUNHO = 'makercusto:rascunho-calculadora'
function lerRascunho(): { form: Form; work: Work } | null {
  try {
    const r = JSON.parse(armazem.getItem(RASCUNHO) ?? 'null')
    if (!r || typeof r.form !== 'object') return null
    const form = { ...initial } as Form
    for (const k of Object.keys(initial) as (keyof Form)[]) {
      if (k === 'ficha') { if (r.form.ficha && typeof r.form.ficha === 'object' && r.form.ficha.dados) form.ficha = r.form.ficha; continue }
      if (k === 'bought' || k === 'cores') { if (Array.isArray(r.form[k])) (form as Record<string, unknown>)[k] = r.form[k] } else if (typeof r.form[k] === 'string') (form as Record<string, unknown>)[k] = r.form[k]
      if (form.matModo !== 'total' && form.matModo !== 'cor') form.matModo = 'total'
    }
    const work: Work = r.work && typeof r.work.name === 'string' && (r.work.kind === 'produto' || r.work.kind === 'parte') ? { name: r.work.name, kind: r.work.kind } : { name: '', kind: 'produto' }
    return { form, work }
  } catch { return null }
}
const gravarRascunho = (form: Form, work: Work) => { try { armazem.setItem(RASCUNHO, JSON.stringify({ form, work })) } catch { /* sem armazenamento */ } }
type Field = { key: Exclude<keyof Form, 'bought' | 'cores' | 'matModo' | 'ficha'> | 'hours'; label: string; unit: string; help: string }

const groups: { title: string; fields: Field[] }[] = [
  { title: 'Material', fields: [
    { key: 'grams', label: 'Peso total do lote', unit: 'g', help: AJUDA.grams },
    { key: 'pricePerKg', label: 'Preço do filamento', unit: 'R$/kg', help: AJUDA.pricePerKg } ] },
  { title: 'Impressão', fields: [
    { key: 'hours', label: 'Tempo de impressão do lote', unit: '', help: AJUDA.hours },
    { key: 'watts', label: 'Consumo médio', unit: 'W', help: AJUDA.watts },
    { key: 'tariff', label: 'Tarifa de energia', unit: 'R$/kWh', help: AJUDA.tariff } ] },
  { title: 'Impressora', fields: [
    { key: 'printerPrice', label: 'Preço da impressora', unit: 'R$', help: AJUDA.printerPrice },
    { key: 'lifetimeHours', label: 'Vida útil estimada', unit: 'h', help: AJUDA.lifetimeHours } ] },
  { title: 'Seu tempo e riscos', fields: [
    { key: 'laborMinutes', label: 'Trabalho manual no lote', unit: 'min', help: AJUDA.laborMinutes },
    { key: 'laborRate', label: 'Valor da sua hora', unit: 'R$/h', help: AJUDA.laborRate },
    { key: 'failurePct', label: 'Impressões que falham', unit: '%', help: AJUDA.failurePct } ] },
  { title: 'Venda', fields: [
    { key: 'quantity', label: 'Peças no lote', unit: 'un', help: AJUDA.quantity },
    { key: 'marginPct', label: 'Margem desejada', unit: '%', help: AJUDA.marginPct },
    { key: 'soldPrice', label: 'Preço que você cobra (opcional)', unit: 'R$/peça', help: AJUDA.soldPrice } ] },
]

function toInput(f: Form, mode: Mode = 'avancado'): CostInput {
  const sold = num(f.soldPrice)
  return {
    grams: num(f.grams), pricePerKg: num(f.pricePerKg), hours: fromHMS(f.timeH, f.timeM, f.timeS), watts: num(f.watts),
    tariff: num(f.tariff), printerPrice: num(f.printerPrice), lifetimeHours: num(f.lifetimeHours),
    laborMinutes: num(f.laborMinutes), laborRate: num(f.laborRate), failurePct: num(f.failurePct),
    quantity: num(f.quantity), marginPct: num(f.marginPct), soldPrice: f.soldPrice.trim() === '' ? undefined : sold,
    bought: itensParaInput(f.bought),
    ...(f.ficha ? { ficha: f.ficha } : {}),
    ...(mode === 'avancado' ? comLinhas(f) : {}),
  }
}
// Com o material detalhado (Avançado), peso e preço médio saem das cores.
const comLinhas = (f: Form): Partial<CostInput> => { const l = linhasDoForm(f); if (!l) return {}; const r = resumoLinhas(l); return { lines: l, grams: r.grams, pricePerKg: r.pricePerKg } }

/** Layout palco: campos que também se arrastam. O valor digitado pode passar da régua. */
const REGUAS: Partial<Record<Field['key'], { min: number; max: number; passo?: number }>> = {
  grams: { min: 1, max: 500 }, quantity: { min: 1, max: 50 }, marginPct: { min: 0, max: 90 }, laborMinutes: { min: 0, max: 120, passo: 5 }, failurePct: { min: 0, max: 50 },
}
const flat = groups.flatMap((g) => g.fields)
const byKey = (k: string) => flat.find((f) => f.key === k)!
const isEssential = (k: string) => (ESSENTIAL as readonly string[]).includes(k)

function Calculator({ form, setForm, onSave, work, setWork, mode, setMode, account, filaments, printers, user, onAddFilament, onAddPrinter, supplies, onAddSupply, savedParts, semConta, carregando, onEntrar, semGcode, trabalhos = [], onAbrir, travado = false, onEditar, canais = [], imposto, pesoDoMolde }: {
  canais?: Canal[]; imposto?: Imposto
  trabalhos?: Linha[]; onAbrir?: (l: Linha) => void; travado?: boolean; onEditar?: () => void; pesoDoMolde?: string
  semConta?: boolean; carregando?: boolean; onEntrar?: () => void; semGcode?: boolean
  supplies: Supply[]; onAddSupply?: (d: SupplyDraft) => Promise<void>; savedParts: Linha[]
  user: string | null; filaments: Filament[]; printers: UserPrinter[]; form: Form; setForm: (f: Form) => void; onSave: (name: string, i: CostInput, kind: Kind) => Promise<void>; work: Work; setWork: (w: Work) => void; mode: Mode; setMode: (m: Mode) => void; account: Account
  onAddFilament?: (d: FilamentDraft) => Promise<void>; onAddPrinter?: (d: UserPrinterDraft) => Promise<void>
}) {
  const input = inputForMode(toInput(form, mode), mode)
  const faltas = faltasCusto(input)
  const result = faltas.length ? null : calculateCost(input)
  useContarCalculo(semConta && result ? JSON.stringify(input) : null)
  const basic = mode === 'basico'
  const palco = usePalco()
  const salvos = groupVersions(trabalhos).map((g) => g.latest)
  const [fil, setFil] = useState('')
  const [prn, setPrn] = useState('')
  const [quick, setQuick] = useState<'fil' | 'prn' | null>(null)
  const pendingFil = useRef<string | null>(null)
  const pendingPrn = useRef<string | null>(null)
  const formRef = useRef(form)
  formRef.current = form
  const pickPrinter = (id: string, list = printers) => {
    setPrn(id)
    const p = list.find((x) => x.id === id)
    if (p) setForm({ ...formRef.current, watts: String(p.watts).replace('.', ','), printerPrice: String(p.priceCents / 100).replace('.', ','), lifetimeHours: String(p.lifetimeHours).replace('.', ',') })
  }
  const pickFilament = (id: string, list = filaments) => {
    setFil(id)
    const f = list.find((x) => x.id === id)
    if (f) setForm({ ...formRef.current, pricePerKg: String(pricePerKg(f)).replace('.', ',') })
  }
  // Depois do cadastro rápido, o item novo já fica escolhido.
  useEffect(() => {
    if (pendingFil.current) { const f = filaments.find((x) => x.name === pendingFil.current); if (f) { pendingFil.current = null; pickFilament(f.id, filaments) } }
    if (pendingPrn.current) { const p = printers.find((x) => x.name === pendingPrn.current); if (p) { pendingPrn.current = null; pickPrinter(p.id, printers) } }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filaments, printers])

  const field = (f: Field) => f.key === 'hours' ? (
    <fieldset key="hours" className="time">
      <legend className="lab">{f.label}<Info label={f.label} text={f.help} /></legend>
      <div className="hms">
        {([['timeH', 'h'], ['timeM', 'min'], ['timeS', 's']] as const).map(([k, l]) => (
          <span className={k === 'timeH' && faltaEm(faltas, 'hours') ? 'input missing' : 'input'} key={k}>
            <input id={k === 'timeH' ? idCampo('calc', 'hours') : undefined} inputMode="numeric" aria-label={`${f.label}, ${{ h: 'horas', min: 'minutos', s: 'segundos' }[l]}`} value={form[k]}
              onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
            <em>{l}</em>
          </span>
        ))}
      </div>
      {palco && <Deslizar rotulo={f.label} valor={fromHMS(form.timeH, form.timeM, form.timeS)} max={24} passo={0.25} disabled={travado} onChange={(v) => { const { h, m, s } = toHMS(v); setForm({ ...form, timeH: String(h), timeM: String(m), timeS: String(s) }) }} />}
    </fieldset>
  ) : (
    <Fragment key={f.key}>
    <Fld id={idCampo('calc', f.key)} missing={faltaEm(faltas, f.key)} label={f.label} info={f.help} unit={f.unit} value={form[f.key]}
      onChange={(v) => { if (f.key === 'pricePerKg') setFil(''); setForm({ ...form, [f.key as keyof Form]: v }) }} />
    {palco && REGUAS[f.key] && <Deslizar rotulo={f.label} valor={num(form[f.key])} {...REGUAS[f.key]!} disabled={travado} onChange={(v) => setForm({ ...form, [f.key as keyof Form]: String(v).replace('.', ',') })} />}
    </Fragment>
  )
  // Sem conta não há rolos nem impressoras cadastrados: os seletores somem e fica só o campo.
  const filSelect = semConta ? null : <EscolherFilamento value={fil} onChange={pickFilament} filaments={filaments} onNovo={onAddFilament ? () => setQuick('fil') : undefined} />
  const prnSelect = semConta ? null : <EscolherImpressora value={prn} onChange={pickPrinter} printers={printers} onNovo={onAddPrinter ? () => setQuick('prn') : undefined} />
  const adjust = groups
    .map((g) => ({ ...g, fields: g.fields.filter((f) => !isEssential(f.key) && f.key !== 'soldPrice') }))
    .filter((g) => g.fields.length)
  const g = (t: string) => groups.find((x) => x.title === t)!.fields

  return (
    <main className="wrap">
      <Nav route="calculadora" account={account} />
      {!user && !carregando && !palco && <LandingHero onEntrar={onEntrar} />}
      <header className="top" id="inicio-calc">
        {(() => { const t = <>Calculadora<Info label="Calculadora" text={`${basic ? 'O essencial para chegar a um preço.' : 'Todos os custos, o preço que você cobra e o lucro real.'} Os valores já preenchidos são exemplos: troque pelos seus. Sem o G-code, preencha à mão.`} /></>; return user ? <h1>{t}</h1> : <h2 className="h1">{t}</h2> })()}
        <BuscaCampo />
      </header>
      <Abas rotulo="Modo da calculadora" ativa={basic ? 'basico' : 'avancado'} onChange={(k) => setMode(k)}
        abas={[{ chave: 'basico', titulo: 'Básico' }, { chave: 'avancado', titulo: 'Avançado', selo: 'lucro real' }]} />
      <div className="layout compact calcpainel" role="tabpanel" id={`painel-${basic ? 'basico' : 'avancado'}`} aria-labelledby={`tab-${basic ? 'basico' : 'avancado'}`}>
        <div className="result" aria-live="polite">
          {result && palco ? <>
            <PalcoTopo rotulo={result.priceIsSuggested ? 'Preço sugerido por peça' : 'Você cobra por peça'} numero={money(result.price)} dados={[
              { rotulo: 'Custa', valor: money(result.unit) },
              { rotulo: result.profitPerUnit >= 0 ? 'Você ganha' : 'Você perde', valor: money(Math.abs(result.profitPerUnit)), sinal: result.profitPerUnit >= 0 ? 'bom' : 'ruim' },
              { rotulo: 'Margem', valor: pct(result.margin) }, { rotulo: 'Por hora de máquina', valor: money(result.profitPerHour) }]}
              acao={semConta || travado ? undefined : <SalvarTopo onSave={(n, k) => onSave(n, input, k)} work={work} setWork={setWork} />} />
            <PilhaPreco comp={result.parts} pecas={input.quantity} lucro={result.profitPerUnit} />
          </> : result ? <Hero r={result} margin={input.marginPct} horas={input.hours} quantidade={input.quantity} /> : (
            <div className="hero errors"><strong>Corrija para ver o resultado:</strong>
              <ListaFaltas faltas={faltas} prefixo="calc" titulo="" /></div>
          )}
          {result && imposto && <SobraCanais custo={result.unit} preco={result.price} canais={canais} imposto={imposto} meta={metaCanaisPct()} />}
          {result && <Details r={result} input={input} basic={basic} work={work} setWork={setWork} onSave={(n, k) => onSave(n, input, k)}
            salvar={semConta ? carregando ? <p className="note">Carregando sua conta...</p> : <ChamadaConta titulo="Quer guardar este cálculo?" texto="Entre com a sua conta Google (grátis) para salvar, montar produtos e acompanhar a produção." onEntrar={onEntrar} /> : undefined} />}
          {semConta && result && <ContadorCalculos />}
          {basic && <ChamadaAvancado onUsar={() => setMode('avancado')} />}
        </div>
        <form className="form" data-tab="calculadora" onSubmit={(e) => e.preventDefault()} noValidate>
          {semConta && carregando ? (
            <section className="card2 start"><h2>Comece aqui</h2><p className="note">Carregando sua conta...</p></section>
          ) : semConta ? (
            <section className="card2 start"><h2>Cálculo rápido</h2>
              <p className="note">Preencha os campos e veja o custo e o preço na hora. Nada fica salvo.</p>
              <p className="travado">Importar o G-code do fatiador, salvar os cálculos e usar seus rolos e impressoras cadastrados ficam na conta. <button type="button" className="linkish" onClick={onEntrar}>Entrar com Google</button></p>
            </section>
          ) : (
            <section className="card2 start"><h2>O que vai imprimir</h2>
              {travado && (
                <div className="consulta" role="status">
                  <p><strong>Só consulta:</strong> este é o cálculo salvo de {work.name || 'um produto'}. Para mudar algum número, toque em Editar cálculo.</p>
                  <button type="button" className="primary" onClick={() => { onEditar?.(); window.setTimeout(() => document.querySelector<HTMLElement>('.calc-travavel input:not([disabled])')?.focus(), 0) }}>{ICONES.editar}<span>Editar cálculo</span></button>
                </div>
              )}
              {/* Nome numa linha só (nomes longos, ex.: Caneca Flamengo - Dourada - Escudo); embaixo, tipo e G-code lado a lado. */}
              {/* Nome do trabalho busca nos salvos (dono, 05/12): escolher um abre o cálculo dele; nome novo vira produto ou parte ao salvar. */}
              <div className="field">
                <Label htmlFor="nome-trabalho" info={AJUDA.nomeTrabalho}>Nome do trabalho</Label>
                <Combo id="nome-trabalho" value={work.name} onChange={(v) => setWork({ ...work, name: v })} placeholder="Digite um nome novo ou busque um salvo" maxLength={60}
                  options={salvos.map((l) => l.name)} detalhe={(n) => { const l = salvos.find((x) => x.name === n); return l ? `${l.kind === 'parte' ? 'parte' : 'produto'} · ${money(l.unit)}` : '' }}
                  onPick={(n) => { const l = salvos.find((x) => x.name === n); if (l && onAbrir) onAbrir(l) }} />
              </div>
              {work.name.trim() && (() => {
                const igual = salvos.find((l) => foldText(l.name.trim()) === foldText(work.name.trim()))
                return <p className="note nome-dica">{igual ? <>Já existe em Produtos. Salvar cria uma nova versão de <strong>{igual.name}</strong>.</> : <>Nome novo: ao salvar, vira {work.kind === 'parte' ? 'uma parte' : 'um produto'} na tela <a href="#/produto">Produto</a>.</>}</p>
              })()}
              <fieldset className="startrow semborda" disabled={travado}>
                <KindPick value={work.kind} onChange={(k) => setWork({ ...work, kind: k })} />
                <BotaoConfirmar label="Resetar cálculo" classe="resetar" perigoso={false} titulo="Resetar o cálculo?"
                  texto="Nome, peso, tempo, quantidade, mão de obra, itens e preço cobrado ficam vazios. Impressora, energia, preço do filamento, valor da hora, falhas e margem continuam."
                  acao="Resetar" onConfirm={() => { onEditar?.(); setForm(resetado(form)); setFil(''); setWork({ name: '', kind: work.kind }); document.getElementById('nome-trabalho')?.focus() }} />
              {semGcode ? <p className="travado">Importar o G-code do fatiador faz parte do plano Comunidade. <a href="#/planos">Ver planos</a></p> : <ImportGcode uma label="Importar G-code" onResults={([r], extra) => {
                if (!r) { if (extra.projectName && !work.name.trim()) setWork({ ...work, name: extra.projectName }); return }
                const { h, m, s: sec } = toHMS(r.hours)
                // O G-code traz peça, purga e torre de cada cor: o Básico fica com o total; o Avançado, com o detalhe.
                const g = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',')
                const cores = r.tools.map((x) => ({ ...corVazia(form.pricePerKg), color: x.name, model: g(x.modelG), flushed: x.purgeG ? g(x.purgeG) : '', tower: x.towerG ? g(x.towerG) : '' }))
                const um = cores.length === 1 ? { matNome: cores[0].color, modelG: cores[0].model, flushedG: cores[0].flushed, towerG: cores[0].tower } : { matNome: '', modelG: '', flushedG: '', towerG: '' }
                setForm({ ...form, grams: g(r.totalG), timeH: String(h), timeM: String(m), timeS: String(sec), ...(r.pieces ? { quantity: String(r.pieces) } : {}), ficha: r.ficha ?? null,
                  ...(cores.length ? { matModo: cores.length > 1 ? 'cor' : 'total', cores, ...um } : {}) })
                setFil('')
                if (!work.name.trim()) setWork({ ...work, name: r.name })
              }} />}
              {form.ficha && <FichaImpressaoView ficha={form.ficha} />}
              </fieldset>
            </section>
          )}
          {/* Some sozinho quando o peso muda (digitado ou vindo do G-code). */}
          {pesoDoMolde && form.grams === pesoDoMolde && <p className="note" role="status"><strong>Peso estimado pelo {NOME_PERSONALIZADOR}</strong>, em PLA e sem a purga da troca de cor. Falta o tempo de impressão: ele aparece no fatiador, e o G-code traz os dois exatos.</p>}
          <div className="faltas-celular"><ListaFaltas faltas={faltas} prefixo="calc" titulo="Corrija para ver o resultado" /></div>
          <fieldset className="calc-travavel semborda" disabled={travado}>
          {basic ? (
            <>
              <section className="card2"><h2>Seu lote</h2>
                <div className="pair">{ESSENTIAL.slice(0, 2).map((k) => field(byKey(k)))}</div>
                {filSelect}
                {field(byKey('hours'))}
                <div className="pair">{ESSENTIAL.slice(3).map((k) => field(byKey(k)))}</div>
              </section>
              <SecaoItens idPrefixo="calc" itens={form.bought} onChange={(bought) => setForm({ ...form, bought })} supplies={supplies} onAddSupply={onAddSupply} savedParts={savedParts} />
              <details className="adj">
                <summary><span className="adjtit">Ajustes da oficina</span>
                  {/* O "i" não abre nem fecha a seção: só mostra a explicação. */}
                  <span onClick={(e) => e.preventDefault()}><Info label="Ajustes da oficina" text={AJUDA.ajustesOficina} /></span></summary>
                <div className="cards">{adjust.map((x) => x.title === 'Seu tempo e riscos'
                  ? <section className="card2 full" key={x.title}><h2>{x.title}</h2><div className="trio">{x.fields.map(field)}</div></section>
                  : <section className="card2" key={x.title}><h2>{x.title}</h2>{x.fields.map(field)}</section>)}</div>
              </details>
            </>
          ) : (
            <div className="cards">
              <section className="card2 full"><h2>Material</h2>
                <MaterialAvancado form={form} setForm={setForm} filaments={semConta ? null : filaments} falta={(k) => faltaEm(faltas, k)} id={(k) => idCampo('calc', k)} />
              </section>
              <section className="card2"><h2>Impressão</h2>
                {field(g('Impressão')[0])}
                <div className="pair">{g('Impressão').slice(1).map(field)}</div>
              </section>
              <section className="card2"><h2>Impressora</h2>
                {prnSelect}
                <div className="pair">{g('Impressora').map(field)}</div>
              </section>
              {/* Largura toda, os 3 numa linha: não deixa buraco ao lado de Impressão e Impressora. */}
              <section className="card2 full"><h2>Seu tempo e riscos</h2>
                <div className="trio">{g('Seu tempo e riscos').map(field)}</div>
              </section>
              <div className="full"><SecaoItens idPrefixo="calc" itens={form.bought} onChange={(bought) => setForm({ ...form, bought })} supplies={supplies} onAddSupply={onAddSupply} savedParts={savedParts} /></div>
              <section className="card2 full"><h2>Venda <span className="tag mais">Avançado</span></h2>
                <div className="trio">{g('Venda').map(field)}</div>
              </section>
            </div>
          )}
          </fieldset>
        </form>
      </div>
      {quick === 'fil' && onAddFilament && <QuickFilament onAdd={onAddFilament} onClose={() => setQuick(null)} onSaved={(n) => { pendingFil.current = n }} />}
      {quick === 'prn' && onAddPrinter && <QuickPrinter onAdd={onAddPrinter} onClose={() => setQuick(null)} onSaved={(n) => { pendingPrn.current = n }} defaults={{ watts: form.watts, price: form.printerPrice, life: form.lifetimeHours }} />}
      {!user && !palco && <LandingSections onEntrar={onEntrar} />}
    </main>
  )
}

// Resultado da calculadora (10/12/2026, quadro "navegação simplificada"): o preço em destaque e, embaixo, custo, lucro e lucro por hora.
function Hero({ r, margin, horas, quantidade }: { r: CostResult; margin: number; horas?: number; quantidade?: number }) {
  const h = horas === undefined ? '' : ` · ${horas >= 1 ? `${numero(horas, horas % 1 ? 1 : 0)} h` : `${Math.round(horas * 60)} min`} de impressão`
  const lote = quantidade && quantidade > 1 ? ` · lote de ${quantidade} peças` : ''
  return (
    <div className="hero herocalc">
      <div className="hc-preco">
        <small>{r.priceIsSuggested ? 'Preço sugerido por peça' : 'Você cobra por peça'}</small>
        <strong>{money(r.price)}</strong>
        <span>{r.priceIsSuggested ? `Com ${pct(margin / 100)} de margem${lote}` : `Margem real de ${pct(r.margin)}${lote}`}{h}</span>
      </div>
      <div className="hc-mini">
        <div><small>Custo por peça</small><strong>{money(r.unit)}</strong></div>
        <div className={r.profitPerUnit < 0 ? 'ruim' : undefined}><small>{r.profitPerUnit >= 0 ? 'Lucro por peça' : 'Prejuízo por peça'}</small><strong>{money(Math.abs(r.profitPerUnit))}</strong></div>
        <div><small>Por hora de máquina</small><strong>{money(r.profitPerHour)}</strong></div>
      </div>
    </div>
  )
}

function Details({ r, basic, onSave, work, setWork, salvar, input }: { r: CostResult; input?: CostInput; basic: boolean; work: Work; setWork: (w: Work) => void; onSave: (name: string, kind: Kind) => Promise<void>; salvar?: ReactNode }) {
  return (
    <div className="details">
      <h2>Para onde vai o custo do lote</h2>
      <Composition r={r} totalLabel="Total do lote" />
      {!basic && (
        <>
          {r.grams && r.grams.waste > 0 && <p className="note"><strong>{pct(r.wastePct ?? 0)} do filamento vira purga e torre</strong> ({String(Math.round(r.grams.waste * 10) / 10).replace('.', ',')} g de {String(Math.round((r.grams.model + r.grams.waste) * 10) / 10).replace('.', ',')} g no lote).</p>}
          <div className="price">
            {r.priceIsSuggested ? <p className="note">Informe o preço que você cobra para ver o lucro real.</p> : (
              <div><small>Com o preço que você cobra ({money(r.price)})</small>
                <strong className={r.profitPerUnit < 0 ? 'loss' : ''}>Lucro {money(r.profitPerUnit)} por peça</strong>
                <span>Margem {pct(r.margin)} · Markup {pct(r.markup)} · {money(r.profitPerHour)} por hora de máquina</span>
                {r.profitPerUnit < 0 && <span className="loss">Esse preço está abaixo do custo.</span>}
              </div>
            )}
          </div>
        </>
      )}
      <p className="note">Margem é lucro ÷ preço. Markup é lucro ÷ custo. Falhas entram como custo ÷ (1 − taxa): as peças boas pagam as que falharam.</p>
      {salvar ?? <SaveBox onSave={onSave} work={work} setWork={setWork} />}
      {input && <CompartilharCalculo nome={work.name} input={input} r={r} />}
    </div>
  )
}


// O que o modo Avançado traz a mais, para a pessoa ver por que vale usar (pedido do dono no QA, 30/11/2026).
function ChamadaAvancado({ onUsar }: { onUsar: () => void }) {
  return (
    <section className="card2 chamadaavancado">
      <p><strong>No Avançado:</strong> lucro real com o preço que você cobra e para onde vai cada real do custo.
        <Info label="Modo Avançado" text="Lucro real: digite o preço que você cobra e veja quanto sobra por peça. Para onde vai o custo: material, energia, desgaste da impressora, seu tempo e falhas, separados. Sua impressora e seus rolos cadastrados deixam energia, desgaste e preço do filamento certos." /></p>
      <button type="button" className="avancar" onClick={onUsar}>Usar o Avançado</button>
    </section>
  )
}

/** Salvar o cálculo: a mesma regra no botão do fim e no do topo (layout palco). */
function useSalvarCalculo({ onSave, work, setWork }: { onSave: (name: string, kind: Kind) => Promise<void>; work: Work; setWork: (w: Work) => void }) {
  const [msg, setMsg] = useState('')
  const irAoNome = () => { const el = document.getElementById('nome-trabalho') as HTMLInputElement | null; if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus() } }
  const save = async () => {
    if (!work.name.trim()) { setMsg('Dê um nome ao trabalho no topo, em "Nome do trabalho".'); irAoNome(); return }
    try { await onSave(work.name, work.kind); setMsg('Salvo.'); setWork({ name: '', kind: work.kind }) } catch (e) { setMsg((e as Error).message) }
  }
  return { msg, save, irAoNome }
}

function SalvarTopo(p: { onSave: (name: string, kind: Kind) => Promise<void>; work: Work; setWork: (w: Work) => void }) {
  const { msg, save } = useSalvarCalculo(p)
  return <><button type="button" className="primary" onClick={() => void save()}>{ICONES.check}<span>Salvar</span></button>{msg && <small role="status">{msg}</small>}</>
}

function SaveBox({ onSave, work, setWork }: { onSave: (name: string, kind: Kind) => Promise<void>; work: Work; setWork: (w: Work) => void }) {
  const { msg, save, irAoNome } = useSalvarCalculo({ onSave, work, setWork })
  // O nome e o tipo ficam só em "Comece aqui", no topo (decisão do dono, 04/12/2026): aqui só o resumo e o botão.
  const label = work.kind === 'parte' ? 'Salvar como parte' : 'Salvar como produto final'
  return (
    <div className="save">
      <p className="savenome">{work.name.trim() ? <><strong>{work.name.trim()}</strong> <button type="button" className="linkish" onClick={irAoNome}>mudar nome ou tipo</button></> : <button type="button" className="linkish" onClick={irAoNome}>Dar um nome ao trabalho</button>}</p>
      {work.kind === 'parte' && <p className="note">Esta parte é de um produto? O melhor caminho é cadastrar o produto em <a href="#/produto">Produto</a> e nomear as partes lá: cada uma fica marcada até ter custo.</p>}
      <button type="button" className="primary salvarfim" onClick={save}>{ICONES.check}<span>{label}</span></button>
      {msg && <p role="status">{msg} {msg === 'Salvo.' && <a href="#/painel">Ver no painel</a>}</p>}
    </div>
  )
}
