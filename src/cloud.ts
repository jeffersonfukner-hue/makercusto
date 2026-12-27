import type { CostInput } from './domain/cost'
import { addSaved, fromCloudRows, type Kind, type SavedCalc } from './domain/saved'
import { parsePlano, type PlanoContas } from './domain/dre'
import { normalizeFilament, parseFilaments, validateFilament, type Filament, type FilamentDraft } from './domain/filament'
import { normalizeBrand, parseBrands, parseColors, parseMaterials, validateBrand, validateColor, validateMaterial, type Brand, type BrandDraft, type Color, type ColorDraft, type Material, type MaterialDraft } from './domain/marca'
import { titleCase } from './domain/texto'
import { validatePrinter, type UserPrinter, type UserPrinterDraft } from './domain/printers'
import { lerSupplier, normalizarSupplier, ordenarSuppliers, validateSupplier, type Supplier, type SupplierDraft } from './domain/supplier'
import { normalizeSupply, validateSupply, type Supply, type SupplyDraft } from './domain/supply'
import { validarResposta, type RespostaQA } from './domain/qa'
import { registrar } from './registro'
import type { Acessos } from './domain/contadores'
import type { LinhaEspera, OrigemEspera, ResumoAdmin, StatusTicket, Ticket, UsuarioAdmin } from './domain/admin'
import type { Importacao, LinhaExtrato, MovimentoSistema, Ref, Vinculo } from './domain/conciliacao/analise'
import { normalizarContaFin, parseContasFin, validarContaFin, type ContaFin, type ContaFinDraft } from './domain/contasFin'
import { parseComprovantes, validarComprovante, type Comprovante, type ComprovanteDraft } from './domain/comprovante'
import { normalizarCompra, parseCompras, validarCompra, type Compra, type CompraDraft } from './domain/compras'
import { normalizarSocio, parseSocios, validarSocio, type Socio, type SocioDraft } from './domain/socios'
import { normalizarFila, parseFila, validarFila, type ItemFila, type ItemFilaDraft } from './domain/fila'
import { normalizarConta, normalizarLancamento, parseContas, parseLancamentos, validarConta, validarLancamento, type ContaFixa, type ContaFixaDraft, type Lancamento, type LancamentoDraft } from './domain/financeiro'
import { lerCliente, normalizarCliente, ordenarClientes, validarCliente, type Cliente, type ClienteDraft } from './domain/clientes'
import { normalizarPedido, ordenarPedidos, parsePedidos, validarPedido, type Pedido, type PedidoDraft } from './domain/pedidos'
import { normalizarCanal, parseCanais, parseImposto, validarCanal, type Canal, type CanalDraft, type Imposto } from './domain/canais'
import type { ContadorFundadores, VagaFundador } from './domain/fundadores'
import { SEM_ASSINATURA, type Assinatura, type Forma, type Plano, type RecursoDiario, type Situacao } from './domain/planos'
import { normalizarConsig, parseConsig, validarConsig, type Consignacao, type ConsignacaoDraft } from './domain/consignacao'
import { normalizarPronto, ordenarProntos, validarPronto, type Pronto, type ProntoDraft } from './domain/prontos'
import { MAX_REGISTROS, parseRegistros, type Registro } from './domain/consumo'
import { SEM_TABELA } from './useRegistros'
import { parseAnuncios, type Anuncio, type AnuncioDraft } from './domain/anuncios'
import type { FotosApi } from './fotosAnuncio'
import { parsePublicados, validarPublicado, type Publicado, type PublicadoDraft } from './domain/historicoAnuncios'
import type { Nota } from './domain/notas'
import { normalizarAchado, parseAchados, validarAchado, type Achado, type AchadoDraft, type AnuncioLido } from './domain/achados'
import { addSavedProduct, productsFromRows, type ProductInput, type SavedProduct } from './domain/product'
import { limparNomePerfil, validarPerfil, type PerfilPersonalizador } from './domain/perfisPersonalizador'

// Só o que usamos do cliente do Supabase, para poder testar sem rede.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Db = { from: (table: string) => any; rpc?: (fn: string, args?: object) => any; functions?: { invoke: (fn: string, opts: { body: object }) => Promise<{ data: any; error: unknown }> }; storage?: { from: (bucket: string) => any } }

// Limite do plano vem com a mensagem pronta do banco ("Plano Grátis: limite de 10 produtos..."); limite de segurança, com a genérica.
const limitMsg = (what: string, max: number, e: { message?: string }, fallback: string) =>
  /^Plano /.test(e.message ?? '') ? e.message! : /limite/i.test(e.message ?? '') ? `Limite de ${max} ${what} na nuvem. Exclua algum.` : fallback

const erroModelos = (e: { code?: string; message?: string }) => Object.assign(new Error('Não foi possível falar com a conta.'), { semTabela: e.code === '42P01' || e.code === 'PGRST205' })
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
// Cliente com id do aparelho (não é da nuvem) vai sem vínculo; o nome fica no pedido.
const pedidoParaLinha = (p: PedidoDraft) => ({
  numero: p.numero, cliente_id: UUID.test(p.clienteId) ? p.clienteId : null, cliente_nome: p.clienteNome, data: p.data, entrega: p.entrega || null,
  status: p.status, itens: p.itens, desconto_centavos: p.descontoCents, frete_centavos: p.freteCents, frete_gratis: p.freteGratis, moeda: p.moeda, valor_moeda_centavos: p.valorMoedaCents, cotacao: p.cotacao, valor_final_centavos: p.valorFinalCents, conta_fin_id: p.contaFinId, recebido_centavos: p.recebidoCents, obs: p.obs, baixas: p.baixas,
  canal_id: p.canalId, canal_nome: p.canalNome, origem: p.origem, taxa_centavos: p.taxaCents, imposto_centavos: p.impostoCents,
})

const publicadoParaLinha = (d: PublicadoDraft) => ({ produto: d.produto.trim(), canal: d.canal, publicado_em: d.publicadoEm, titulo: d.titulo.trim(), descricao: d.descricao, preco_centavos: d.precoCents, sobra_centavos: d.sobraCents,
  capa: d.capa.startsWith('data:') ? '' : d.capa, link: d.link.trim(), avaliacao: d.avaliacao, vendas_informadas: d.vendasInformadas, nota: d.nota.trim() })

const canalParaLinha = (c: CanalDraft) => ({ nome: c.nome, tipo: c.tipo, conferido_em: c.conferidoEm, obs: c.obs, dados: c.dados ?? null,
  regra: { faixas: c.faixas, programaPct: c.programaPct, programaTetoCents: c.programaTetoCents, pagamentoPct: c.pagamentoPct } })

const consigParaLinha = (c: ConsignacaoDraft) => ({ numero: c.numero, canal_id: c.canalId, canal_nome: c.canalNome, data: c.data, acerto_em: c.acertoEm,
  status: c.status, itens: c.itens, acertos: c.acertos, obs: c.obs })

// Cliente para a tabela: o endereço vai inteiro na coluna endereco; a cidade também na coluna cidade (busca e dado antigo).
const clienteParaLinha = (c: ClienteDraft) => ({ nome: c.nome, telefone: c.telefone, email: c.email, documento: c.documento, obs: c.obs, endereco: c.endereco, cidade: c.endereco.cidade })
// Fornecedor: dados da empresa em JSON; o responsável também na coluna contato (dado antigo).
const fornecedorParaLinha = (d: SupplierDraft) => ({ nome: d.name, site: d.site, obs: d.notes, dados: d.dados, contato: d.dados.responsavel })

export const filamentoParaLinha = (d: FilamentDraft) => {
  const n = normalizeFilament(d)
  return { nome: n.name, fornecedor: n.supplier, marca: n.brand, material: n.material, cor: n.color, preco_centavos: n.priceCents, peso_g: n.weightG, comprado_em: n.boughtAt,
    temp_bico: n.nozzleC ?? null, temp_mesa: n.bedC ?? null, ...(n.compraId ? { compra_id: n.compraId } : {}) }
}
const comprovanteParaLinha = (c: ComprovanteDraft) => ({ valor_centavos: c.valorCents, data: c.data, hora: c.hora, tipo: c.tipo, destino: c.destino, origem: c.origem,
  instituicao_origem: c.instituicaoOrigem, doc_origem: c.docOrigem, id_transacao: c.idTransacao, conta_fin_id: c.contaFinId, lancamento_id: c.lancamentoId })
export const lancParaLinha = (l: LancamentoDraft) => ({ data: l.data, tipo: l.tipo, descricao: l.descricao, categoria: l.categoria, valor_centavos: l.valorCents, conta_id: l.contaId, referente: l.referente,
  socio_id: l.socioId, devolver: l.devolver, vence: l.vence, a_pagar: l.aPagar, compra_id: l.compraId, conta_fin_id: l.contaFinId, pago_com_id: l.pagoComId,
  forma: l.forma ?? '', contraparte: l.contraparte ?? '', documento: l.documento ?? '', cliente_id: l.clienteId || null, fornecedor_id: l.fornecedorId || null })
const contaFinParaLinha = (c: ContaFinDraft) => ({ tipo: c.tipo, nome: c.nome, banco: c.banco, dono: c.dono, bandeira: c.bandeira, final: c.final, fechamento: c.fechamento,
  vencimento: c.vencimento, saldo_inicial_centavos: c.saldoInicialCents, saldo_desde: c.saldoDesde || null, banco_codigo: c.bancoCodigo, agencia: c.agencia, numero: c.numero, ativa: c.ativa })
export const compraParaLinha = (c: CompraDraft) => ({ ref: c.ref, data: c.data, tipo_local: c.tipoLocal, local: c.local, link: c.link, conta_fin_id: c.contaFinId, chave_nf: c.chaveNf ?? '', loja: c.loja, forma: c.forma, parcelas: c.parcelas, primeiro_venc: c.primeiroVenc,
  socio_id: c.socioId, devolver: c.devolver, frete_centavos: c.freteCents, juros_centavos: c.jurosCents, itens: c.itens, obs: c.obs })
const filaParaLinha = (x: ItemFilaDraft) => ({ impressora_id: x.impressoraId, impressora: x.impressora, dia: x.dia, produto: x.produto, parte: x.parte, impressoes: x.impressoes,
  pecas_por_impressao: x.pecasPorImpressao, horas: x.horas, cores: x.cores, pedido: x.pedido, status: x.status, descontos: x.descontos })
const linhaParaFila = (r: any) => ({ id: r.id, impressoraId: r.impressora_id, impressora: r.impressora, dia: r.dia, produto: r.produto, parte: r.parte, impressoes: r.impressoes,
  pecasPorImpressao: r.pecas_por_impressao, horas: Number(r.horas), cores: r.cores ?? [], pedido: r.pedido, status: r.status, descontos: r.descontos ?? [] })
const socioParaLinha = (x: SocioDraft) => ({ nome: x.nome, participacao: x.participacao, ativo: x.ativo })
const contaParaLinha = (c: ContaFixaDraft) => ({ nome: c.nome, categoria: c.categoria, valor_centavos: c.valorCents, dia: c.dia, ativa: c.ativa, desde: c.desde, dia_util: c.diaUtil })

export function createCloud(db: Db) {
  return {
    filaments: {
      async list(): Promise<Filament[]> {
        const cols = 'id, nome, fornecedor, marca, material, cor, preco_centavos, peso_g, comprado_em, temp_bico, temp_mesa'
        let { data, error } = await db.from('filamentos').select(`${cols}, status, consumido_g, compra_id`).order('comprado_em', { ascending: false })
        // Banco ainda sem as colunas status e consumido_g (migrações 20261128140000 e 20261129140000): lista sem elas.
        if (error && /status|consumido|compra_id/i.test(error.message ?? '')) ({ data, error } = await db.from('filamentos').select(cols).order('comprado_em', { ascending: false }))
        if (error) throw new Error('Não foi possível carregar os filamentos da nuvem.')
        const rows = (data ?? []).map((r: any) => ({ id: r.id, name: r.nome, supplier: r.fornecedor, brand: r.marca ?? '', material: r.material, color: r.cor,
          priceCents: r.preco_centavos, weightG: r.peso_g, boughtAt: r.comprado_em,
          ...(r.temp_bico != null ? { nozzleC: r.temp_bico } : {}), ...(r.temp_mesa != null ? { bedC: r.temp_mesa } : {}), ...(r.status && r.status !== 'novo' ? { status: r.status } : {}), ...(r.consumido_g > 0 ? { usedG: r.consumido_g } : {}), ...(r.compra_id ? { compraId: r.compra_id } : {}) }))
        return parseFilaments(JSON.stringify(rows))
      },
      async save(d: FilamentDraft): Promise<void> {
        const e = validateFilament(d)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('filamentos').insert(filamentoParaLinha(d))
        if (error) throw new Error(limitMsg('filamentos', 100, error, 'Não foi possível salvar o filamento na nuvem.'))
      },
      // Depois de cadastrado, só o status e o consumo do rolo mudam.
      async update(id: string, f: Filament): Promise<void> {
        const { error } = await db.from('filamentos').update({ status: f.status ?? 'novo', consumido_g: Math.max(0, Math.round(f.usedG ?? 0)) }).eq('id', id)
        if (error) throw new Error('Não foi possível atualizar o rolo na nuvem. Se o erro continua, falta aplicar a migração do consumo.')
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('filamentos').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir o filamento na nuvem.')
      },
    },
    products: {
      async list(): Promise<SavedProduct[]> {
        const { data, error } = await db.from('produtos').select('id, nome, entrada, criado_em').order('criado_em', { ascending: false })
        if (error) throw new Error('Não foi possível carregar os produtos da nuvem.')
        return productsFromRows(data ?? [])
      },
      async save(d: { name: string; input: ProductInput; kind?: 'parte' | 'produto' }): Promise<void> {
        const [v] = addSavedProduct([], d.name, d.input, 'novo', new Date().toISOString(), d.kind)
        const { error } = await db.from('produtos').insert({ nome: v.name, entrada: { ...v.input, tipo: v.kind } })
        if (error) throw new Error(limitMsg('produtos', 50, error, 'Não foi possível salvar o produto na nuvem.'))
        registrar('produto_salvo')
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('produtos').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir o produto na nuvem.')
      },
    },
    suppliers: {
      async list(): Promise<Supplier[]> {
        const { data, error } = await db.from('fornecedores').select('id, nome, contato, site, obs, dados').order('nome', { ascending: true })
        if (error) throw new Error('Não foi possível carregar os fornecedores da nuvem.')
        return ordenarSuppliers((data ?? []).map((r: any) => lerSupplier({ id: r.id, name: r.nome, contact: r.contato, site: r.site, notes: r.obs, dados: r.dados }))
          .filter((x: Supplier | null): x is Supplier => !!x))
      },
      async save(d: SupplierDraft): Promise<void> {
        const e = validateSupplier(d)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('fornecedores').insert(fornecedorParaLinha(normalizarSupplier(d)))
        if (error) throw new Error(limitMsg('fornecedores', 50, error, 'Não foi possível salvar o fornecedor na nuvem.'))
      },
      async update(id: string, x: Supplier): Promise<void> {
        const e = validateSupplier(x)
        if (e.length) throw new Error(e[0])
        const { id: _id, ...resto } = x
        const { error } = await db.from('fornecedores').update(fornecedorParaLinha(normalizarSupplier(resto))).eq('id', id)
        if (error) throw new Error('Não foi possível atualizar o fornecedor na nuvem.')
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('fornecedores').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir o fornecedor na nuvem.')
      },
    },
    supplies: {
      async list(): Promise<Supply[]> {
        const { data, error } = await db.from('insumos').select('id, nome, categoria, fornecedor, qtd, minimo, custo_centavos').order('nome', { ascending: true })
        if (error) throw new Error('Não foi possível carregar o estoque da nuvem.')
        return (data ?? []).map((r: any) => ({ id: r.id, name: r.nome, category: r.categoria, supplier: r.fornecedor, qty: r.qtd, min: r.minimo, costCents: r.custo_centavos }))
          .filter((x: Supply) => validateSupply(x).length === 0)
      },
      async save(d: SupplyDraft): Promise<void> {
        const e = validateSupply(d)
        if (e.length) throw new Error(e[0])
        const n = normalizeSupply(d)
        const { error } = await db.from('insumos').insert({ nome: n.name, categoria: n.category, fornecedor: n.supplier, qtd: n.qty, minimo: n.min, custo_centavos: n.costCents })
        if (error) throw new Error(limitMsg('itens', 200, error, 'Não foi possível salvar o item na nuvem.'))
      },
      async update(id: string, s: Supply): Promise<void> {
        const e = validateSupply(s)
        if (e.length) throw new Error(e[0])
        const n = normalizeSupply(s)
        const { error } = await db.from('insumos').update({ nome: n.name, categoria: n.category, fornecedor: n.supplier, qtd: n.qty, minimo: n.min, custo_centavos: n.costCents }).eq('id', id)
        if (error) throw new Error('Não foi possível atualizar o item na nuvem.')
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('insumos').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir o item na nuvem.')
      },
    },
    anuncios: {
      async list(): Promise<Anuncio[]> {
        const { data, error } = await db.from('anuncios').select('id, produto, canal, dados, atualizado_em').order('atualizado_em', { ascending: false })
        if (error) throw new Error('Não foi possível carregar os anúncios da nuvem.')
        return parseAnuncios(JSON.stringify((data ?? []).map((r: any) => ({ id: r.id, produto: r.produto, canal: r.canal, dados: r.dados, atualizadoEm: r.atualizado_em }))))
      },
      /** Um registro por produto e canal: salvar de novo substitui (upsert). */
      async save(d: AnuncioDraft): Promise<void> {
        const { error } = await db.from('anuncios').upsert({ produto: d.produto.trim(), canal: d.canal, dados: d.dados, atualizado_em: new Date().toISOString() }, { onConflict: 'user_id,produto_chave,canal' })
        if (error) throw new Error(limitMsg('anúncios', 2000, error, 'Não foi possível salvar o anúncio na nuvem.'))
      },
      async update(_id: string, a: Anuncio): Promise<void> {
        const { error } = await db.from('anuncios').upsert({ produto: a.produto.trim(), canal: a.canal, dados: a.dados, atualizado_em: new Date().toISOString() }, { onConflict: 'user_id,produto_chave,canal' })
        if (error) throw new Error(limitMsg('anúncios', 2000, error, 'Não foi possível salvar o anúncio na nuvem.'))
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('anuncios').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir o anúncio na nuvem.')
      },
    },
    /** Histórico de anúncios (migração 20261227140000). */
    publicados: {
      async list(): Promise<Publicado[]> {
        const { data, error } = await db.from('anuncios_publicados').select('id, produto, canal, publicado_em, titulo, descricao, preco_centavos, sobra_centavos, capa, link, avaliacao, vendas_informadas, nota, criado_em').order('publicado_em', { ascending: false })
        if (error) throw new Error('Não foi possível carregar o histórico de anúncios da nuvem.')
        return parsePublicados(JSON.stringify((data ?? []).map((r: any) => ({ id: r.id, produto: r.produto, canal: r.canal, publicadoEm: r.publicado_em, titulo: r.titulo, descricao: r.descricao, precoCents: r.preco_centavos, sobraCents: r.sobra_centavos, capa: r.capa, link: r.link, avaliacao: r.avaliacao, vendasInformadas: r.vendas_informadas, nota: r.nota, criadoEm: r.criado_em }))))
      },
      async save(d: PublicadoDraft): Promise<void> {
        const e = validarPublicado(d)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('anuncios_publicados').insert(publicadoParaLinha(d))
        if (error) throw new Error(limitMsg('anúncios no histórico', 1000, error, 'Não foi possível guardar o anúncio no histórico.'))
      },
      async update(id: string, p: Publicado): Promise<void> {
        const e = validarPublicado(p)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('anuncios_publicados').update(publicadoParaLinha(p)).eq('id', id)
        if (error) throw new Error('Não foi possível salvar o resultado na nuvem.')
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('anuncios_publicados').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir do histórico na nuvem.')
      },
    },
    /** Fotos dos anúncios: pasta privada no Storage, uma por oficina (migração 20261227120000). */
    fotosAnuncio: {
      async enviar(foto: Blob): Promise<string> {
        const dono = await db.rpc?.('dono_efetivo')
        if (!dono?.data || dono.error || !db.storage) throw new Error('Não foi possível enviar a foto. Confira a internet e tente de novo.')
        const id = `${dono.data}/${crypto.randomUUID()}.jpg`
        const { error } = await db.storage.from('anuncios').upload(id, foto, { contentType: 'image/jpeg', cacheControl: '31536000' })
        if (error) throw new Error(/row-level security/i.test(error.message ?? '') ? 'Limite de 200 fotos na conta. Exclua alguma foto de outro anúncio.' : 'Não foi possível enviar a foto. Confira a internet e tente de novo.')
        return id
      },
      async baixar(id: string): Promise<Blob> {
        const r = await db.storage?.from('anuncios').download(id)
        if (!r?.data || r.error) throw new Error('Não foi possível carregar a foto.')
        return r.data
      },
      async remover(id: string): Promise<void> {
        const r = await db.storage?.from('anuncios').remove([id])
        if (!r || r.error) throw new Error('Não foi possível excluir a foto na nuvem.')
      },
    } satisfies FotosApi,
    achados: {
      async list(): Promise<Achado[]> {
        const { data, error } = await db.from('achados').select('id, nome, link_anuncio, link_stl, obs, situacao, criado_em, preco_centavos, vendidos, foto, gramas, horas, produto_id').order('criado_em', { ascending: false })
        if (error) throw new Error('Não foi possível carregar os achados da nuvem.')
        return parseAchados(JSON.stringify((data ?? []).map((r: any) => ({ id: r.id, nome: r.nome, linkAnuncio: r.link_anuncio, linkStl: r.link_stl, obs: r.obs, situacao: r.situacao, criadoEm: r.criado_em, precoCentavos: r.preco_centavos, vendidos: r.vendidos, foto: r.foto, gramas: r.gramas === null ? null : Number(r.gramas), horas: r.horas === null ? null : Number(r.horas), produtoId: r.produto_id }))))
      },
      async save(d: AchadoDraft): Promise<void> {
        const e = validarAchado(d)
        if (e.length) throw new Error(e[0])
        const n = normalizarAchado(d)
        const { error } = await db.from('achados').insert({ nome: n.nome, link_anuncio: n.linkAnuncio, link_stl: n.linkStl, obs: n.obs, situacao: n.situacao, preco_centavos: n.precoCentavos, vendidos: n.vendidos, foto: n.foto, gramas: n.gramas, horas: n.horas, produto_id: n.produtoId })
        if (error) throw new Error(limitMsg('achados', 500, error, 'Não foi possível salvar o achado na nuvem.'))
      },
      async update(id: string, a: Achado): Promise<void> {
        const { id: _id, criadoEm: _c, ...d } = a
        const e = validarAchado(d)
        if (e.length) throw new Error(e[0])
        const n = normalizarAchado(d)
        const { error } = await db.from('achados').update({ nome: n.nome, link_anuncio: n.linkAnuncio, link_stl: n.linkStl, obs: n.obs, situacao: n.situacao, preco_centavos: n.precoCentavos, vendidos: n.vendidos, foto: n.foto, gramas: n.gramas, horas: n.horas, produto_id: n.produtoId }).eq('id', id)
        if (error) throw new Error('Não foi possível atualizar o achado na nuvem.')
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('achados').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir o achado na nuvem.')
      },
      /** Lê título, preço, vendidos e foto do anúncio (função ler-anuncio, sem IA). */
      async ler(url: string): Promise<AnuncioLido> {
        if (!db.functions) throw new Error('Leitura de anúncio indisponível.')
        const { data, error } = await db.functions.invoke('ler-anuncio', { body: { url } })
        if (data?.erro === 'bloqueado') throw new Error('O Mercado Livre não deixa o app ler a página do anúncio. Preencha o preço à mão, ou peça ao administrador para conectar o Mercado Livre (Área do dono > Configurações).')
        if (data?.erro === 'sem-codigo') throw new Error('Este link não mostra o código do anúncio. Abra o anúncio e copie o link do produto (o que tem MLB no endereço).')
        if (data?.erro === 'api') throw new Error('O Mercado Livre não devolveu este anúncio. Confira o link ou preencha à mão.')
        if (error || !data?.titulo) throw new Error('Não deu para ler este anúncio. Preencha o nome e o preço à mão.')
        return { titulo: String(data.titulo), preco: String(data.preco ?? ''), vendidos: String(data.vendidos ?? ''), foto: String(data.foto ?? ''), ...(data.via === 'link' ? { parcial: true } : {}) }
      },
    },
    brands: {
      async list(): Promise<Brand[]> {
        const { data, error } = await db.from('marcas').select('id, nome, site, temp_bico, temp_mesa').order('nome', { ascending: true })
        if (error) throw new Error('Não foi possível carregar as marcas da nuvem.')
        return parseBrands(JSON.stringify((data ?? []).map((r: any) => ({ id: r.id, name: r.nome, site: r.site,
          ...(r.temp_bico != null ? { nozzleC: r.temp_bico } : {}), ...(r.temp_mesa != null ? { bedC: r.temp_mesa } : {}) }))))
      },
      async save(d: BrandDraft): Promise<void> {
        const e = validateBrand(d)
        if (e.length) throw new Error(e[0])
        const n = normalizeBrand(d)
        const { error } = await db.from('marcas').insert({ nome: n.name, site: n.site, temp_bico: d.nozzleC ?? null, temp_mesa: d.bedC ?? null })
        if (error?.code === '23505') throw new Error('Você já cadastrou essa marca.')
        if (error) throw new Error(limitMsg('marcas', 100, error, 'Não foi possível salvar a marca na nuvem.'))
      },
      async update(id: string, b: Brand): Promise<void> {
        const { id: _id, ...d } = b
        const e = validateBrand(d)
        if (e.length) throw new Error(e[0])
        const n = normalizeBrand(d)
        const { error } = await db.from('marcas').update({ nome: n.name, site: n.site, temp_bico: d.nozzleC ?? null, temp_mesa: d.bedC ?? null }).eq('id', id)
        if (error?.code === '23505') throw new Error('Você já cadastrou essa marca.')
        if (error) throw new Error('Não foi possível atualizar a marca na nuvem.')
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('marcas').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir a marca na nuvem.')
      },
    },
    colors: {
      async list(): Promise<Color[]> {
        const { data, error } = await db.from('cores').select('id, nome').order('nome', { ascending: true })
        if (error) throw new Error('Não foi possível carregar as cores da nuvem.')
        return parseColors(JSON.stringify((data ?? []).map((r: any) => ({ id: r.id, name: r.nome }))))
      },
      async save(d: ColorDraft): Promise<void> {
        const e = validateColor(d)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('cores').insert({ nome: titleCase(d.name) })
        if (error?.code === '23505') throw new Error('Você já cadastrou essa cor.')
        if (error) throw new Error(limitMsg('cores', 100, error, 'Não foi possível salvar a cor na nuvem.'))
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('cores').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir a cor na nuvem.')
      },
    },
    comprovantes: {
      async list(): Promise<Comprovante[]> {
        const { data, error } = await db.from('comprovantes').select('id, valor_centavos, data, hora, tipo, destino, origem, instituicao_origem, doc_origem, id_transacao, conta_fin_id, lancamento_id').order('data', { ascending: false })
        if (error) throw new Error('Não foi possível carregar os comprovantes da nuvem.')
        return parseComprovantes(JSON.stringify((data ?? []).map((r: any) => ({ id: r.id, valorCents: Number(r.valor_centavos), data: r.data, hora: r.hora, tipo: r.tipo, destino: r.destino, origem: r.origem,
          instituicaoOrigem: r.instituicao_origem, docOrigem: r.doc_origem, idTransacao: r.id_transacao, contaFinId: r.conta_fin_id, lancamentoId: r.lancamento_id }))))
      },
      async save(d: ComprovanteDraft): Promise<void> {
        const e = validarComprovante(d); if (e.length) throw new Error(e[0])
        const { error } = await db.from('comprovantes').insert(comprovanteParaLinha(d))
        if (error?.code === '23505') throw new Error('Esse comprovante já foi importado.')
        if (error) throw new Error(limitMsg('comprovantes', 2000, error, 'Não foi possível salvar o comprovante na nuvem.'))
      },
      async update(id: string, c: Comprovante): Promise<void> {
        const { error } = await db.from('comprovantes').update(comprovanteParaLinha(c)).eq('id', id)
        if (error) throw new Error('Não foi possível atualizar o comprovante na nuvem.')
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('comprovantes').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir o comprovante na nuvem.')
      },
    },
    materiais: {
      async list(): Promise<Material[]> {
        const { data, error } = await db.from('materiais').select('id, nome').order('nome', { ascending: true })
        if (error) throw new Error('Não foi possível carregar os tipos de filamento da nuvem.')
        return parseMaterials(JSON.stringify((data ?? []).map((r: any) => ({ id: r.id, name: r.nome }))))
      },
      async save(d: MaterialDraft): Promise<void> {
        const e = validateMaterial(d)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('materiais').insert({ nome: d.name.trim() })
        if (error?.code === '23505') throw new Error('Você já cadastrou esse tipo.')
        if (error) throw new Error(limitMsg('tipos de filamento', 50, error, 'Não foi possível salvar o tipo na nuvem.'))
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('materiais').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir o tipo na nuvem.')
      },
    },
    // Notas rápidas (11/12/2026): até 20 por pessoa (auth.uid(), não a oficina: o sócio não vê).
    notas: {
      async listar(): Promise<Nota[]> {
        const { data, error } = await db.from('notas').select('id, texto, criada_em, atualizado_em').order('atualizado_em', { ascending: false }).limit(20)
        if (error) throw new Error('Não foi possível ler as notas da conta.')
        return (data ?? []).map((r: any) => ({ id: String(r.id), texto: String(r.texto ?? ''), criadaEm: String(r.criada_em), em: String(r.atualizado_em) }))
      },
      async salvar(n: Nota): Promise<void> {
        const { error } = await db.from('notas').upsert({ id: n.id, texto: n.texto, criada_em: n.criadaEm || n.em, atualizado_em: n.em })
        if (error) throw new Error('Não foi possível guardar a nota na conta.')
      },
      async apagar(id: string): Promise<void> {
        const { error } = await db.from('notas').delete().eq('id', id)
        if (error) throw new Error('Não foi possível apagar a nota da conta.')
      },
    },
    // Preferências da conta (hoje só o tema). Melhor esforço: sem a tabela, o tema fica só no aparelho.
    preferences: {
      async getTheme(): Promise<string | null> {
        const { data, error } = await db.from('preferencias').select('tema').maybeSingle()
        if (error) return null
        return (data?.tema as string | undefined) ?? null
      },
      async getImposto(): Promise<Imposto | null> {
        const { data, error } = await db.from('preferencias').select('imposto').maybeSingle()
        if (error || !data?.imposto) return null
        return parseImposto(JSON.stringify(data.imposto))
      },
      async getReserva(): Promise<number | null> {
        const { data, error } = await db.from('preferencias').select('reserva_pct').maybeSingle()
        if (error || !data) return null
        return typeof data.reserva_pct === 'number' ? data.reserva_pct : null
      },
      async getPlanoContas(): Promise<PlanoContas | null> {
        const { data, error } = await db.from('preferencias').select('plano_contas').maybeSingle()
        if (error || !data) return null
        return parsePlano(data.plano_contas)
      },
      async setPlanoContas(p: PlanoContas): Promise<void> {
        const { error } = await db.from('preferencias').upsert({ plano_contas: p, atualizado_em: new Date().toISOString() })
        if (error) throw new Error('Não foi possível guardar o plano de contas na conta.')
      },
      async setReserva(pct: number): Promise<void> {
        const { error } = await db.from('preferencias').upsert({ reserva_pct: pct, atualizado_em: new Date().toISOString() })
        if (error) throw new Error('Não foi possível salvar a reserva na nuvem.')
      },
      async setImposto(i: Imposto): Promise<void> {
        const { error } = await db.from('preferencias').upsert({ imposto: i, atualizado_em: new Date().toISOString() })
        if (error) throw new Error('Não foi possível guardar o imposto na conta.')
      },
      async setTheme(tema: string): Promise<void> {
        const { error } = await db.from('preferencias').upsert({ tema, atualizado_em: new Date().toISOString() })
        if (error) throw new Error('Não foi possível guardar o tema na conta.')
      },
    },
    clientes: {
      async list(): Promise<Cliente[]> {
        const { data, error } = await db.from('clientes').select('id, nome, telefone, email, documento, cidade, endereco, obs')
        if (error) throw new Error('Não foi possível carregar os clientes da nuvem.')
        return ordenarClientes((data ?? []).map(lerCliente).filter((c: Cliente | null): c is Cliente => !!c))
      },
      async save(d: ClienteDraft): Promise<void> {
        const e = validarCliente(d)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('clientes').insert(clienteParaLinha(normalizarCliente(d)))
        if (error) throw new Error(limitMsg('clientes', 500, error, 'Não foi possível salvar o cliente na nuvem.'))
      },
      async update(id: string, c: Cliente): Promise<void> {
        const e = validarCliente(c)
        if (e.length) throw new Error(e[0])
        const { id: _id, ...resto } = c
        const { error } = await db.from('clientes').update(clienteParaLinha(normalizarCliente(resto))).eq('id', id)
        if (error) throw new Error('Não foi possível atualizar o cliente na nuvem.')
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('clientes').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir o cliente na nuvem.')
      },
    },
    // Pedidos: itens e baixas em JSON (lista). Cliente apagado deixa o nome no pedido.
    pedidos: {
      async list(): Promise<Pedido[]> {
        const { data, error } = await db.from('pedidos').select('*')
        if (error) throw new Error('Não foi possível carregar os pedidos da nuvem.')
        return ordenarPedidos(parsePedidos(JSON.stringify((data ?? []).map((r: any) => ({ id: r.id, numero: r.numero, clienteId: r.cliente_id ?? '', clienteNome: r.cliente_nome,
          data: r.data, entrega: r.entrega ?? '', status: r.status, itens: r.itens, descontoCents: r.desconto_centavos, freteCents: r.frete_centavos, freteGratis: r.frete_gratis ?? false, moeda: r.moeda ?? '', valorMoedaCents: r.valor_moeda_centavos ?? 0, cotacao: Number(r.cotacao ?? 0), valorFinalCents: r.valor_final_centavos ?? 0, contaFinId: r.conta_fin_id ?? '',
          recebidoCents: r.recebido_centavos, obs: r.obs, baixas: r.baixas ?? [],
          canalId: r.canal_id ?? '', canalNome: r.canal_nome ?? '', origem: r.origem ?? '', taxaCents: r.taxa_centavos ?? 0, impostoCents: r.imposto_centavos ?? 0 })))))
      },
      async save(d: PedidoDraft): Promise<void> {
        const e = validarPedido(d)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('pedidos').insert(pedidoParaLinha(normalizarPedido(d)))
        if (error?.code === '23505') throw new Error('Já existe um pedido com esse número. Recarregue a página e salve de novo.')
        if (error) throw new Error(limitMsg('pedidos', 2000, error, 'Não foi possível salvar o pedido na nuvem.'))
        registrar('pedido_criado')
      },
      async update(id: string, p: Pedido): Promise<void> {
        const e = validarPedido(p)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('pedidos').update({ ...pedidoParaLinha(normalizarPedido(p)), atualizado_em: new Date().toISOString() }).eq('id', id)
        if (error) throw new Error('Não foi possível atualizar o pedido na nuvem.')
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('pedidos').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir o pedido na nuvem.')
      },
    },
    // Canais de venda: a regra de taxa (faixas, programa de frete, pagamento) vai em JSON.
    canais: {
      async list(): Promise<Canal[]> {
        const { data, error } = await db.from('canais').select('id, nome, tipo, regra, conferido_em, obs, dados')
        if (error) throw new Error('Não foi possível carregar os canais de venda da nuvem.')
        return parseCanais(JSON.stringify((data ?? []).map((r: any) => ({ id: r.id, nome: r.nome, tipo: r.tipo, conferidoEm: r.conferido_em, obs: r.obs, ...(r.regra ?? {}), ...(r.dados ? { dados: r.dados } : {}) }))))
      },
      async save(d: CanalDraft): Promise<void> {
        const e = validarCanal(d)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('canais').insert(canalParaLinha(normalizarCanal(d)))
        if (error) throw new Error(limitMsg('canais', 30, error, 'Não foi possível salvar o canal na nuvem.'))
      },
      async update(id: string, c: Canal): Promise<void> {
        const e = validarCanal(c)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('canais').update(canalParaLinha(normalizarCanal(c))).eq('id', id)
        if (error) throw new Error('Não foi possível atualizar o canal na nuvem.')
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('canais').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir o canal na nuvem.')
      },
    },
    // Consignação: itens e acertos em JSON. A loja é um canal do tipo "loja" (o nome fica gravado).
    // Controle financeiro: despesas e retiradas lançadas, e contas fixas do mês.
    lancamentos: {
      async list(): Promise<Lancamento[]> {
        const { data, error } = await db.from('lancamentos').select('id, data, tipo, descricao, categoria, valor_centavos, conta_id, referente, socio_id, devolver, vence, a_pagar, compra_id, conta_fin_id, pago_com_id, forma, contraparte, documento, cliente_id, fornecedor_id')
        if (error) throw new Error('Não foi possível carregar os lançamentos da nuvem.')
        return parseLancamentos(JSON.stringify((data ?? []).map((r: any) => ({ id: r.id, data: r.data, tipo: r.tipo, descricao: r.descricao, categoria: r.categoria,
          valorCents: r.valor_centavos, contaId: r.conta_id, referente: r.referente, socioId: r.socio_id, devolver: r.devolver, vence: r.vence, aPagar: r.a_pagar, compraId: r.compra_id, contaFinId: r.conta_fin_id ?? '', pagoComId: r.pago_com_id ?? '',
          forma: r.forma ?? '', contraparte: r.contraparte ?? '', documento: r.documento ?? '', clienteId: r.cliente_id ?? '', fornecedorId: r.fornecedor_id ?? '' }))))
      },
      async save(d: LancamentoDraft): Promise<void> {
        const e = validarLancamento(d)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('lancamentos').insert(lancParaLinha(normalizarLancamento(d)))
        if (error) throw new Error(limitMsg('lançamentos', 5000, error, 'Não foi possível salvar o lançamento na nuvem.'))
        registrar('movimento_lancado')
      },
      async update(id: string, l: Lancamento): Promise<void> {
        const e = validarLancamento(l)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('lancamentos').update(lancParaLinha(normalizarLancamento(l))).eq('id', id)
        if (error) throw new Error('Não foi possível atualizar o lançamento na nuvem.')
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('lancamentos').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir o lançamento na nuvem.')
      },
    },
    contasFin: {
      async list(): Promise<ContaFin[]> {
        const { data, error } = await db.from('contas_fin').select('id, tipo, nome, banco, dono, bandeira, final, fechamento, vencimento, saldo_inicial_centavos, saldo_desde, banco_codigo, agencia, numero, ativa')
        if (error) throw new Error('Não foi possível carregar as contas e cartões da nuvem.')
        return parseContasFin(JSON.stringify((data ?? []).map((r: any) => ({ id: r.id, tipo: r.tipo, nome: r.nome, banco: r.banco, dono: r.dono, bandeira: r.bandeira, final: r.final,
          fechamento: r.fechamento, vencimento: r.vencimento, saldoInicialCents: r.saldo_inicial_centavos, saldoDesde: r.saldo_desde ?? '', bancoCodigo: r.banco_codigo ?? '', agencia: r.agencia ?? '', numero: r.numero ?? '', ativa: r.ativa }))))
      },
      async save(d: ContaFinDraft): Promise<void> {
        const e = validarContaFin(d)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('contas_fin').insert(contaFinParaLinha(normalizarContaFin(d)))
        if (error) throw new Error(limitMsg('contas e cartões', 30, error, 'Não foi possível salvar na nuvem.'))
      },
      async update(id: string, x: ContaFin): Promise<void> {
        const e = validarContaFin(x)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('contas_fin').update(contaFinParaLinha(normalizarContaFin(x))).eq('id', id)
        if (error) throw new Error('Não foi possível atualizar na nuvem.')
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('contas_fin').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir na nuvem.')
      },
    },
    // Conferência de extrato (Pro, só na nuvem). Regras em docs/CONCILIACAO.md; o banco trava vínculo e justificativa.
    extrato: {
      async importacoes(contaId: string): Promise<Importacao[]> {
        const { data, error } = await db.from('extrato_importacoes').select('id, conta_fin_id, arquivo, inicio, fim, saldo_centavos, saldo_em, linhas_total, linhas_novas, criado_em')
          .eq('conta_fin_id', contaId).order('criado_em', { ascending: false }).limit(200)
        if (error) throw new Error('Não foi possível carregar as importações de extrato.')
        return (data ?? []).map((r: any) => ({ id: r.id, contaId: r.conta_fin_id, arquivo: r.arquivo, inicio: r.inicio ?? '', fim: r.fim ?? '', saldoCents: r.saldo_centavos == null ? null : Number(r.saldo_centavos),
          saldoEm: r.saldo_em ?? '', total: r.linhas_total, novas: r.linhas_novas, criadoEm: r.criado_em }))
      },
      async linhas(contaId: string): Promise<LinhaExtrato[]> {
        const { data, error } = await db.from('extrato_linhas').select('id, importacao_id, conta_fin_id, data, valor_centavos, descricao, status, vinculo_tipo, vinculo_confianca, sugestoes, nota, alertas, alerta_status, alerta_nota')
          .eq('conta_fin_id', contaId).order('data', { ascending: false }).limit(5000)
        if (error) throw new Error('Não foi possível carregar o extrato.')
        return (data ?? []).map((r: any) => ({ id: r.id, importacaoId: r.importacao_id, contaId: r.conta_fin_id, data: r.data, valorCents: Number(r.valor_centavos), descricao: r.descricao,
          status: r.status, vinculoTipo: r.vinculo_tipo, confianca: r.vinculo_confianca, sugestoes: Array.isArray(r.sugestoes) ? r.sugestoes : [], nota: r.nota ?? '',
          alertas: r.alertas ?? [], alertaStatus: r.alerta_status, alertaNota: r.alerta_nota ?? '' }))
      },
      async vinculos(linhaIds: string[]): Promise<Vinculo[]> {
        const out: Vinculo[] = []
        for (let i = 0; i < linhaIds.length; i += 200) {
          const { data, error } = await db.from('extrato_vinculos').select('linha_id, origem, origem_id').in('linha_id', linhaIds.slice(i, i + 200))
          if (error) throw new Error('Não foi possível carregar o que já foi conferido.')
          for (const r of data ?? []) out.push({ linhaId: r.linha_id, origem: r.origem, origemId: r.origem_id })
        }
        return out
      },
      async movimentos(contaId: string, de: string, ate: string): Promise<MovimentoSistema[]> {
        if (!db.rpc) return []
        const { data, error } = await db.rpc('movimentos_da_conta', { p_conta: contaId, p_de: de, p_ate: ate })
        if (error) throw new Error('Não foi possível ler os lançamentos da conta.')
        return (data ?? []).map((r: any) => ({ origem: r.origem, origemId: r.origem_id, grupo: r.grupo, rotulo: r.rotulo ?? '', data: r.data, valorCents: Number(r.valor_centavos) }))
      },
      /** Grava a importação e só as linhas novas (a mesma linha do banco nunca entra duas vezes). Devolve quantas eram novas. */
      async importar(x: { contaId: string; arquivo: string; inicio: string; fim: string; saldoCents: number | null; saldoEm: string
        linhas: { data: string; valorCents: number; descricao: string; fitid: string | null; tipoBanco: string | null; chave: string }[] }): Promise<{ id: string; novas: number }> {
        const existentes = new Set<string>()
        const chaves = x.linhas.map((l) => l.chave)
        for (let i = 0; i < chaves.length; i += 200) {
          const { data, error } = await db.from('extrato_linhas').select('chave').eq('conta_fin_id', x.contaId).in('chave', chaves.slice(i, i + 200))
          if (error) throw new Error('Não foi possível conferir o extrato já importado.')
          for (const r of data ?? []) existentes.add(r.chave)
        }
        const novas = x.linhas.filter((l) => !existentes.has(l.chave))
        const { data: imp, error } = await db.from('extrato_importacoes').insert({ conta_fin_id: x.contaId, arquivo: x.arquivo.slice(0, 200), formato: 'ofx', inicio: x.inicio || null, fim: x.fim || null,
          saldo_centavos: x.saldoCents, saldo_em: x.saldoEm || null, linhas_total: x.linhas.length, linhas_novas: novas.length }).select('id').single()
        if (error || !imp) throw new Error(limitMsg('importações', 2000, error ?? {}, 'Não foi possível gravar a importação.'))
        for (let i = 0; i < novas.length; i += 500) {
          const { error: e } = await db.from('extrato_linhas').upsert(novas.slice(i, i + 500).map((l) => ({ importacao_id: imp.id, conta_fin_id: x.contaId, data: l.data, valor_centavos: l.valorCents,
            descricao: l.descricao, fitid: l.fitid, tipo_banco: l.tipoBanco, chave: l.chave })), { onConflict: 'conta_fin_id,chave', ignoreDuplicates: true })
          if (e) throw new Error(limitMsg('linhas de extrato', 50000, e, 'Não foi possível gravar as linhas do extrato.'))
        }
        registrar('extrato_importado')
        return { id: imp.id, novas: novas.length }
      },
      async aplicarAnalise(payload: unknown[]): Promise<{ vinculadas: number; sugeridas: number; alertas: number }> {
        if (!db.rpc) return { vinculadas: 0, sugeridas: 0, alertas: 0 }
        const { data, error } = await db.rpc('aplicar_analise_extrato', { p_payload: payload })
        if (error) throw new Error('Não foi possível gravar a conferência automática.')
        return data ?? { vinculadas: 0, sugeridas: 0, alertas: 0 }
      },
      async vincular(linhaId: string, refs: Ref[]): Promise<void> {
        if (!db.rpc) return
        const { error } = await db.rpc('vincular_linha_extrato', { p_linha: linhaId, p_refs: refs, p_tipo: 'manual' })
        if (error) throw new Error(error.message || 'Não foi possível conferir a linha.')
      },
      async desvincular(linhaId: string): Promise<void> {
        if (!db.rpc) return
        const { error } = await db.rpc('desvincular_linha_extrato', { p_linha: linhaId })
        if (error) throw new Error(error.message || 'Não foi possível desfazer a conferência.')
      },
      async justificar(linhaId: string, nota: string | null): Promise<void> {
        const { error } = await db.from('extrato_linhas').update(nota ? { status: 'ignorada', nota: nota.trim().slice(0, 300) } : { status: 'pendente' }).eq('id', linhaId)
        if (error) throw new Error(error.message || 'Não foi possível gravar a justificativa.')
      },
      async alerta(linhaId: string, status: 'reconhecido' | 'contestado' | 'aberto', nota: string): Promise<void> {
        const { error } = await db.from('extrato_linhas').update({ alerta_status: status, alerta_nota: status === 'aberto' ? null : nota.trim().slice(0, 300) }).eq('id', linhaId)
        if (error) throw new Error(error.message || 'Não foi possível gravar a revisão do alerta.')
      },
      async excluirImportacao(id: string): Promise<void> {
        const { error } = await db.from('extrato_importacoes').delete().eq('id', id)
        if (error) throw new Error('Não foi possível desfazer a importação.')
      },
    },
    // Área administrativa (07/12/2026). Resumos e lista de usuários só respondem para o dono (o banco confere).
    admin: {
      /** Conexão com a API oficial do Mercado Livre (10/12/2026): só diz se está ligada e com qual conta; os tokens ficam no servidor. */
      async mlStatus(): Promise<{ conectado: boolean; conta: string; atualizadoEm: string | null }> {
        if (!db.rpc) throw new Error('Sem conexão com a nuvem.')
        const { data, error } = await db.rpc('ml_status', {})
        if (error) throw new Error('Não foi possível ver a conexão com o Mercado Livre.')
        return { conectado: !!data?.conectado, conta: String(data?.conta ?? ''), atualizadoEm: data?.atualizado_em ?? null }
      },
      async mlConectar(): Promise<string> {
        if (!db.functions) throw new Error('Sem conexão com a nuvem.')
        const { data, error } = await db.functions.invoke('ml-conectar', { body: { volta: location.origin } })
        if (data?.url) return String(data.url)
        let msg = data?.erro as string | undefined
        if (!msg && error) msg = await (error as any).context?.json?.().then((x: any) => x?.erro).catch(() => undefined)
        throw new Error(msg || 'Não deu para começar a conexão com o Mercado Livre.')
      },
      async config(): Promise<{ chave: string; valor: unknown }[]> {
        const { data, error } = await db.from('config_sistema').select('chave, valor')
        if (error) throw new Error('Não foi possível ler as configurações.')
        return data ?? []
      },
      async salvarConfig(chave: string, valor: unknown): Promise<void> {
        const { error } = await db.from('config_sistema').upsert({ chave, valor, atualizado_em: new Date().toISOString() }, { onConflict: 'chave' })
        if (error) throw new Error('Não foi possível salvar a configuração.')
      },
      async resumo(semanas = 8): Promise<ResumoAdmin> {
        if (!db.rpc) throw new Error('Sem conexão com a nuvem.')
        const { data, error } = await db.rpc('admin_resumo', { p_semanas: semanas })
        if (error) throw new Error('Não foi possível carregar o resumo.')
        return data as ResumoAdmin
      },
      async usuarios(): Promise<UsuarioAdmin[]> {
        if (!db.rpc) throw new Error('Sem conexão com a nuvem.')
        const { data, error } = await db.rpc('admin_usuarios', {})
        if (error) throw new Error('Não foi possível carregar os usuários.')
        return (data ?? []).map((r: any) => ({ userId: r.user_id, email: r.email ?? '', criadoEm: r.criado_em, ultimoUso: r.ultimo_uso, plano: r.plano, origem: r.origem, areas: r.areas ?? [], acoes30d: Number(r.acoes_30d ?? 0) }))
      },
      async acessos(): Promise<Acessos> {
        if (!db.rpc) throw new Error('Sem conexão com a nuvem.')
        const { data, error } = await db.rpc('admin_acessos', {})
        if (error) throw new Error('Não foi possível carregar os acessos.')
        return { areas: data?.areas ?? [], calculos: data?.calculos ?? { hoje: 0, d7: 0, d30: 0, total: 0 } } as Acessos
      },
      async areas(dias: number): Promise<{ tela: string; pessoas: number; ativos: number }[]> {
        if (!db.rpc) throw new Error('Sem conexão com a nuvem.')
        const { data, error } = await db.rpc('admin_areas', { p_dias: dias })
        if (error) throw new Error('Não foi possível carregar o uso por área.')
        return (data ?? []).map((r: any) => ({ tela: String(r.tela), pessoas: Number(r.pessoas), ativos: Number(r.ativos) }))
      },
      /** As duas listas de espera (página inicial e Fundadores), só para o dono. */
      async listaEspera(): Promise<LinhaEspera[]> {
        if (!db.rpc) throw new Error('Sem conexão com a nuvem.')
        const { data, error } = await db.rpc('admin_lista_espera', {})
        if (error) throw new Error('Não foi possível carregar a lista de espera.')
        return (data ?? []).map((r: any) => ({ origem: r.origem === 'fundador' ? 'fundador' : 'site', chave: String(r.chave), email: String(r.email ?? ''), criadoEm: String(r.criado_em), ordem: r.ordem == null ? null : Number(r.ordem) }))
      },
      async removerEspera(origem: OrigemEspera, chave: string): Promise<void> {
        if (!db.rpc) throw new Error('Sem conexão com a nuvem.')
        const { error } = await db.rpc('admin_remover_espera', { p_origem: origem, p_chave: chave })
        if (error) throw new Error('Não foi possível tirar da lista.')
      },
      async tickets(): Promise<Ticket[]> {
        const { data, error } = await db.from('tickets').select('id, user_id, email, texto, tela, versao, aparelho, status, nota, criado_em').order('criado_em', { ascending: false }).limit(500)
        if (error) throw new Error('Não foi possível carregar os pedidos de ajuda.')
        return (data ?? []).map((r: any) => ({ id: r.id, userId: r.user_id, email: r.email ?? '', texto: r.texto, tela: r.tela ?? '', versao: r.versao ?? '', aparelho: r.aparelho ?? '', status: r.status, nota: r.nota ?? '', criadoEm: r.criado_em }))
      },
      async ticket(id: string, x: { status?: StatusTicket; nota?: string }): Promise<void> {
        const { error } = await db.from('tickets').update({ ...x, atualizado_em: new Date().toISOString() }).eq('id', id)
        if (error) throw new Error('Não foi possível atualizar o pedido de ajuda.')
      },
      async pedirAjuda(t: { texto: string; tela: string; versao: string; aparelho: string; email: string | null }): Promise<void> {
        const { error } = await db.from('tickets').insert({ texto: t.texto.trim().slice(0, 2000), tela: t.tela.slice(0, 120), versao: t.versao.slice(0, 60), aparelho: t.aparelho.slice(0, 120), email: t.email?.slice(0, 200) ?? null })
        if (error) throw new Error(/Limite/.test(error.message ?? '') ? error.message : 'Não foi possível enviar. Tente pelo WhatsApp.')
        registrar('ajuda_pedida')
      },
      async evento(e: { evento: string; tela: string | null; versao: string }): Promise<void> {
        await db.from('eventos').insert(e)
      },
    },
    compras: {
      async list(): Promise<Compra[]> {
        const { data, error } = await db.from('compras').select('id, ref, data, tipo_local, local, loja, link, conta_fin_id, chave_nf, forma, parcelas, primeiro_venc, socio_id, devolver, frete_centavos, juros_centavos, itens, obs')
        if (error) throw new Error('Não foi possível carregar as compras da nuvem.')
        return parseCompras(JSON.stringify((data ?? []).map((r: any) => ({ id: r.id, ref: r.ref, data: r.data, tipoLocal: r.tipo_local, local: r.local, link: r.link ?? '', contaFinId: r.conta_fin_id ?? '', chaveNf: r.chave_nf ?? '', loja: r.loja, forma: r.forma, parcelas: r.parcelas,
          primeiroVenc: r.primeiro_venc, socioId: r.socio_id, devolver: r.devolver, freteCents: r.frete_centavos, jurosCents: r.juros_centavos ?? 0, itens: r.itens, obs: r.obs }))))
      },
      async save(d: CompraDraft): Promise<void> {
        const e = validarCompra(d)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('compras').insert(compraParaLinha(normalizarCompra(d)))
        if (error?.code === '23505' && d.chaveNf) throw new Error('Essa nota fiscal já foi lançada em outra compra.')
        if (error) throw new Error(limitMsg('compras', 2000, error, 'Não foi possível salvar a compra na nuvem.'))
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('compras').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir a compra na nuvem.')
      },
      async update(id: string, c: Compra): Promise<void> {
        const { id: _id, ...d } = c
        const e = validarCompra(d)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('compras').update(compraParaLinha(normalizarCompra(d))).eq('id', id)
        if (error?.code === '23505' && d.chaveNf) throw new Error('Essa nota fiscal já foi lançada em outra compra.')
        if (error) throw new Error('Não foi possível salvar as alterações da compra na nuvem.')
      },
    },
    fila: {
      async list(): Promise<ItemFila[]> {
        const { data, error } = await db.from('fila').select('id, impressora_id, impressora, dia, produto, parte, impressoes, pecas_por_impressao, horas, cores, pedido, status, descontos').order('dia')
        if (error) throw new Error('Não foi possível carregar a fila de produção da nuvem.')
        return parseFila(JSON.stringify((data ?? []).map(linhaParaFila)))
      },
      async save(d: ItemFilaDraft): Promise<void> {
        const e = validarFila(d)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('fila').insert(filaParaLinha(normalizarFila(d)))
        if (error) throw new Error(limitMsg('itens na fila', 500, error, 'Não foi possível pôr na fila na nuvem.'))
      },
      async update(id: string, x: ItemFila): Promise<void> {
        const e = validarFila(x)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('fila').update(filaParaLinha(normalizarFila(x))).eq('id', id)
        if (error) throw new Error('Não foi possível atualizar a fila na nuvem.')
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('fila').delete().eq('id', id)
        if (error) throw new Error('Não foi possível tirar da fila na nuvem.')
      },
    },
    socios: {
      async list(): Promise<Socio[]> {
        const { data, error } = await db.from('socios').select('id, nome, participacao, ativo')
        if (error) throw new Error('Não foi possível carregar os sócios da nuvem.')
        return parseSocios(JSON.stringify(data ?? []))
      },
      async save(d: SocioDraft): Promise<void> {
        const e = validarSocio(d)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('socios').insert(socioParaLinha(normalizarSocio(d)))
        if (error) throw new Error(limitMsg('sócios', 10, error, 'Não foi possível salvar o sócio na nuvem.'))
      },
      async update(id: string, x: Socio): Promise<void> {
        const e = validarSocio(x)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('socios').update(socioParaLinha(normalizarSocio(x))).eq('id', id)
        if (error) throw new Error('Não foi possível atualizar o sócio na nuvem.')
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('socios').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir o sócio na nuvem.')
      },
    },
    contasFixas: {
      async list(): Promise<ContaFixa[]> {
        const { data, error } = await db.from('contas_fixas').select('id, nome, categoria, valor_centavos, dia, ativa, desde, dia_util')
        if (error) throw new Error('Não foi possível carregar as contas fixas da nuvem.')
        return parseContas(JSON.stringify((data ?? []).map((r: any) => ({ id: r.id, nome: r.nome, categoria: r.categoria, valorCents: r.valor_centavos, dia: r.dia, ativa: r.ativa, desde: r.desde, diaUtil: r.dia_util }))))
      },
      async save(d: ContaFixaDraft): Promise<void> {
        const e = validarConta(d)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('contas_fixas').insert(contaParaLinha(normalizarConta(d)))
        if (error) throw new Error(limitMsg('contas fixas', 50, error, 'Não foi possível salvar a conta na nuvem.'))
      },
      async update(id: string, c: ContaFixa): Promise<void> {
        const e = validarConta(c)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('contas_fixas').update(contaParaLinha(normalizarConta(c))).eq('id', id)
        if (error) throw new Error('Não foi possível atualizar a conta na nuvem.')
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('contas_fixas').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir a conta na nuvem.')
      },
    },
    consignacoes: {
      async list(): Promise<Consignacao[]> {
        const { data, error } = await db.from('consignacoes').select('id, numero, canal_id, canal_nome, data, acerto_em, status, itens, acertos, obs')
        if (error) throw new Error('Não foi possível carregar as consignações da nuvem.')
        return parseConsig(JSON.stringify((data ?? []).map((r: any) => ({ id: r.id, numero: r.numero, canalId: r.canal_id, canalNome: r.canal_nome, data: r.data,
          acertoEm: r.acerto_em, status: r.status, itens: r.itens, acertos: r.acertos ?? [], obs: r.obs }))))
      },
      async save(d: ConsignacaoDraft): Promise<void> {
        const e = validarConsig(d)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('consignacoes').insert(consigParaLinha(normalizarConsig(d)))
        if (error?.code === '23505') throw new Error('Já existe uma remessa com esse número. Recarregue a página e salve de novo.')
        if (error) throw new Error(limitMsg('remessas', 500, error, 'Não foi possível salvar a remessa na nuvem.'))
      },
      async update(id: string, c: Consignacao): Promise<void> {
        const e = validarConsig(c)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('consignacoes').update({ ...consigParaLinha(normalizarConsig(c)), atualizado_em: new Date().toISOString() }).eq('id', id)
        if (error) throw new Error('Não foi possível atualizar a remessa na nuvem.')
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('consignacoes').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir a remessa na nuvem.')
      },
    },
    prontos: {
      async list(): Promise<Pronto[]> {
        const { data, error } = await db.from('produtos_prontos').select('id, nome, qtd, minimo, custo_centavos, preco_centavos')
        if (error) throw new Error('Não foi possível carregar os produtos prontos da nuvem.')
        return ordenarProntos((data ?? []).map((r: any) => ({ id: r.id, nome: r.nome, qtd: r.qtd, minimo: r.minimo, custoCents: r.custo_centavos, precoCents: r.preco_centavos }))
          .filter((p: Pronto) => validarPronto(p).length === 0))
      },
      async save(d: ProntoDraft): Promise<void> {
        const e = validarPronto(d)
        if (e.length) throw new Error(e[0])
        const n = normalizarPronto(d)
        const { error } = await db.from('produtos_prontos').insert({ nome: n.nome, qtd: n.qtd, minimo: n.minimo, custo_centavos: n.custoCents, preco_centavos: n.precoCents })
        if (error?.code === '23505') throw new Error('Esse produto já está no estoque. Use +1 ou +10 na lista.')
        if (error) throw new Error(limitMsg('produtos prontos', 300, error, 'Não foi possível salvar o produto pronto na nuvem.'))
      },
      async update(id: string, p: Pronto): Promise<void> {
        const e = validarPronto(p)
        if (e.length) throw new Error(e[0])
        const n = normalizarPronto(p)
        const { error } = await db.from('produtos_prontos').update({ nome: n.nome, qtd: n.qtd, minimo: n.minimo, custo_centavos: n.custoCents, preco_centavos: n.precoCents }).eq('id', id)
        if (error) throw new Error('Não foi possível atualizar o produto pronto na nuvem.')
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('produtos_prontos').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir o produto pronto na nuvem.')
      },
    },
    // Plano da conta: a função do banco cria a linha na primeira vez (7 dias de Comunidade) e devolve o plano em vigor.
    // Fundadores do Pro: vagas, lista de espera e selo (regra no banco).
    fundadores: {
      async minha(): Promise<VagaFundador | null> {
        if (!db.rpc) return null
        const { data, error } = await db.rpc('minha_vaga_fundador')
        if (error) throw new Error('Não foi possível ler as vagas de Fundador.')
        const r = Array.isArray(data) ? data[0] : data
        if (!r) return null
        return { vagas: r.vagas, ocupadas: r.ocupadas, fundador: !!r.fundador, naLista: !!r.na_lista, posicao: r.posicao, pode: !!r.pode, precoMensal: r.preco_mensal, precoAnual: r.preco_anual }
      },
      // Contador público (qualquer visitante). Sem a função no banco (migração ainda não aplicada), nulo: a tela esconde o contador.
      async contador(): Promise<ContadorFundadores | null> {
        if (!db.rpc) return null
        const { data, error } = await db.rpc('contador_fundadores')
        const r = Array.isArray(data) ? data[0] : data
        if (error || !r) return null
        return { vagas: Number(r.vagas), interessados: Number(r.interessados) }
      },
      async entrarNaLista(): Promise<void> {
        const { error } = await db.from('fundadores_espera').insert({})
        if (error && !/duplicate|23505/.test(`${error.code} ${error.message}`)) throw new Error('Não foi possível entrar na lista de espera.')
      },
      async sairDaLista(): Promise<void> {
        const { error } = await db.from('fundadores_espera').delete().not('user_id', 'is', null)
        if (error) throw new Error('Não foi possível sair da lista de espera.')
      },
    },
    // Equipe (fase 1): o dono convida pelo e-mail; quem entra com aquele Google vira membro e usa os dados do dono.
    equipe: {
      async list(): Promise<MembroEquipe[]> {
        const { data, error } = await db.from('oficina_membros').select('id, email, papel, membro_id, aceito_em, dono_id').order('criado_em')
        if (error) throw new Error('Não foi possível carregar a equipe.')
        return (data ?? []).map((r: any) => ({ id: r.id, email: r.email, papel: r.papel === 'usuario' ? 'usuario' : 'admin', aceitoEm: r.aceito_em ?? null, donoId: r.dono_id, membroId: r.membro_id ?? null }))
      },
      async convidar(email: string, papel: 'admin' | 'usuario'): Promise<void> {
        const e = email.trim().toLowerCase()
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) throw new Error('E-mail inválido.')
        const { error } = await db.from('oficina_membros').insert({ email: e, papel })
        if (error) throw new Error(/email_uq|duplicate/i.test(error.message) ? 'Esse e-mail já foi convidado.' : /row-level|policy/i.test(error.message) ? 'Não deu para convidar: quem é membro de outra oficina não convida, e o limite é de 5 pessoas.' : 'Não foi possível convidar.')
      },
      async remover(id: string): Promise<void> {
        const { error } = await db.from('oficina_membros').delete().eq('id', id)
        if (error) throw new Error('Não foi possível remover.')
      },
      async aceitar(): Promise<{ donoEmail: string; papel: string; aceitoEm: string } | null> {
        if (!db.rpc) return null
        const { data, error } = await db.rpc('aceitar_convite')
        if (error || !data) return null
        return { donoEmail: data.dono_email ?? '', papel: data.papel ?? 'admin', aceitoEm: data.aceito_em ?? '' }
      },
    },
    planos: {
      /** Conta do dono (acesso ao teste guiado). */
      async souDono(): Promise<boolean> {
        if (!db.rpc) return false
        const { data, error } = await db.rpc('sou_dono')
        return !error && data === true
      },
      /** Laboratório (src/lab): dono e quem ele liberou. */
      async acessoLab(): Promise<boolean> {
        if (!db.rpc) return false
        const { data, error } = await db.rpc('acesso_lab')
        return !error && data === true
      },
      async minha(): Promise<Assinatura> {
        if (!db.rpc) return { ...SEM_ASSINATURA, efetivo: 'pro' }
        const { data, error } = await db.rpc('minha_assinatura')
        if (error) throw new Error('Não foi possível ler o seu plano.')
        const r = Array.isArray(data) ? data[0] : data
        const ok = (x: unknown): x is Plano => x === 'gratis' || x === 'comunidade' || x === 'pro'
        const sit: Situacao = r?.situacao === 'atrasada' || r?.situacao === 'cancelada' ? r.situacao : 'ativa'
        const forma: Forma | null = ['cartao', 'pix_automatico', 'pix'].includes(r?.forma) ? r.forma : null
        return { plano: ok(r?.plano) ? r.plano : 'gratis', efetivo: ok(r?.efetivo) ? r.efetivo : 'gratis', testeAte: r?.teste_ate ?? null, validoAte: r?.valido_ate ?? null, situacao: sit, forma }
      },
    },
    // Limites por dia (13/12/2026): o banco conta e decide (usar_recurso); a tela só mostra.
    uso: {
      async usar(recurso: RecursoDiario, qtd = 1): Promise<{ permitido: boolean; usados: number; limite: number | null; plano: Plano }> {
        if (!db.rpc) return { permitido: true, usados: 0, limite: null, plano: 'pro' }
        const { data, error } = await db.rpc('usar_recurso', { p_recurso: recurso, p_qtd: qtd })
        if (error) throw new Error('Não foi possível conferir o limite de hoje.')
        const r = Array.isArray(data) ? data[0] : data
        const pl: Plano = r?.plano === 'gratis' || r?.plano === 'comunidade' ? r.plano : 'pro'
        return { permitido: r?.permitido !== false, usados: Number(r?.usados ?? 0), limite: r?.limite ?? null, plano: pl }
      },
    },
    // Perfis do Personalizador (14/12/2026): medidas salvas na conta da oficina. Salvar com o mesmo nome substitui.
    perfisPersonalizador: {
      async list(tipo: string): Promise<PerfilPersonalizador[]> {
        const { data, error } = await db.from('perfis_personalizador').select('id, tipo, nome, dados, criado_em').eq('tipo', tipo).order('criado_em', { ascending: false })
        if (error) throw new Error('Não foi possível carregar os perfis da nuvem.')
        return (data ?? []).map((r: any) => ({ id: r.id, tipo: r.tipo, nome: r.nome, dados: r.dados ?? {}, criadoEm: r.criado_em }))
      },
      async save(tipo: string, nome: string, dados: Record<string, unknown>): Promise<void> {
        const e = validarPerfil(tipo, nome, dados)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('perfis_personalizador').upsert({ tipo, nome: limparNomePerfil(nome), dados }, { onConflict: 'user_id,tipo,nome' })
        if (error) throw new Error(limitMsg('perfis', 100, error, 'Não foi possível salvar o perfil na nuvem.'))
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('perfis_personalizador').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir o perfil na nuvem.')
      },
    },
    // Meus modelos do MakerMolde (24/12/2026). A regra de quem vale (a mudança mais nova) fica em public/ferramentas/makermolde/modelos.js.
    // Enquanto a tabela não existir no banco, o erro leva semTabela e a lista segue só no aparelho.
    modelosMolde: {
      async indice(): Promise<{ id: string; mudou: number; excluido: boolean }[]> {
        const { data, error } = await db.from('modelos_makermolde').select('id, mudou, excluido')
        if (error) throw erroModelos(error)
        return data ?? []
      },
      async baixar(ids: string[]): Promise<Record<string, unknown>[]> {
        const { data, error } = await db.from('modelos_makermolde').select('id, modelo, nome, medida, mini, cfg, marca, em, mudou, tem_anexo, fora').in('id', ids)
        if (error) throw erroModelos(error)
        return data ?? []
      },
      async anexo(id: string): Promise<string | null> {
        const { data, error } = await db.from('modelos_makermolde').select('anexo').eq('id', id)
        if (error) throw erroModelos(error)
        return data?.[0]?.anexo ?? null
      },
      /** 'fora': a conta guardou sem a imagem ou a peça, por falta de espaço. 'recusado': o banco não aceita esse modelo; os outros seguem. */
      async enviar(linha: Record<string, unknown>): Promise<'ok' | 'fora' | 'cheio' | 'recusado'> {
        const { data, error } = await db.from('modelos_makermolde').upsert(linha, { onConflict: 'user_id,id' }).select('fora')
        if (error) { if (/Limite de/.test(error.message ?? '')) return 'cheio'; if (error.code === '23514') return 'recusado'; throw erroModelos(error) }
        return data?.[0]?.fora ? 'fora' : 'ok'
      },
    },
    // Teste guiado (QA): uma linha por item, gravada por upsert. Lida também pelo agente, para saber o que corrigir.
    qa: {
      async list(): Promise<RespostaQA[]> {
        const { data, error } = await db.from('qa_respostas').select('item_id, secao, pergunta, status, nota, atualizado_em')
        if (error) throw new Error('Não foi possível carregar as respostas do teste da nuvem.')
        return (data ?? []).map((r: any) => ({ id: r.item_id, secao: r.secao, pergunta: r.pergunta, status: r.status, nota: r.nota, atualizadoEm: r.atualizado_em }))
      },
      async save(r: RespostaQA): Promise<void> {
        const e = validarResposta(r)
        if (e.length) throw new Error(e[0])
        const q = r.status || r.nota.trim()
          ? db.from('qa_respostas').upsert({ item_id: r.id, secao: r.secao.slice(0, 200), pergunta: r.pergunta.slice(0, 500), status: r.status, nota: r.nota, atualizado_em: new Date().toISOString() })
          : db.from('qa_respostas').delete().eq('item_id', r.id)
        const { error } = await q
        if (error) throw new Error('Não foi possível salvar a resposta na nuvem.')
      },
    },
    // Histórico de produções registradas: o mesmo registro do aparelho, para desfazer de qualquer lugar.
    producoes: {
      /** Todas as produções do mês (AAAA-MM), para a conta do material gasto (a lista da tela mostra só as últimas). */
      async doMes(mes: string): Promise<Registro[]> {
        const [a, m] = mes.split('-').map(Number)
        const fim = `${m === 12 ? a + 1 : a}-${String(m === 12 ? 1 : m + 1).padStart(2, '0')}-01`
        const { data, error } = await db.from('producoes').select('id, quando, nome, qtd, descontos, extras').gte('quando', `${mes}-01`).lt('quando', fim).limit(500)
        if (error) throw new Error('Não foi possível carregar as produções do mês.')
        return parseRegistros(JSON.stringify((data ?? []).map((r: any) => ({ ...r, ...(r.extras ?? {}), extras: undefined }))), 500)
      },
      async list(): Promise<Registro[]> {
        let { data, error } = await db.from('producoes').select('id, quando, nome, qtd, descontos, extras').order('quando', { ascending: false }).limit(MAX_REGISTROS)
        if (error && /extras/i.test(error.message ?? '')) ({ data, error } = await db.from('producoes').select('id, quando, nome, qtd, descontos').order('quando', { ascending: false }).limit(MAX_REGISTROS))
        if (error && (error.code === '42P01' || error.code === 'PGRST205' || /does not exist|could not find the table/i.test(error.message ?? ''))) throw new Error(SEM_TABELA)
        if (error) throw new Error('Não foi possível carregar o histórico de produções da nuvem.')
        return parseRegistros(JSON.stringify((data ?? []).map((r: any) => ({ ...r, ...(r.extras ?? {}), extras: undefined }))))
      },
      async add(r: Omit<Registro, 'id'>): Promise<Registro> {
        const extras = { ...(r.insumos?.length ? { insumos: r.insumos } : {}), ...(r.pronto ? { pronto: r.pronto } : {}) }
        const { data, error } = await db.from('producoes').insert({ quando: r.quando, nome: r.nome.slice(0, 120), qtd: r.qtd, descontos: r.descontos, ...(Object.keys(extras).length ? { extras } : {}) }).select('id').single()
        if (error) throw new Error(limitMsg('produções registradas', 500, error, 'Não foi possível guardar a produção na nuvem.'))
        registrar('producao_registrada')
        return { ...r, id: data.id }
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('producoes').delete().eq('id', id)
        if (error) throw new Error('Não foi possível apagar o registro na nuvem.')
      },
    },
    // Dicas liberadas para o público. Ler é aberto (até sem conta); publicar e despublicar só o dono (regra no banco).
    // Contadores (11/12/2026): acessos e cálculos por dia, sem saber de quem. Público lê só os totais.
    contadores: {
      async visita(): Promise<void> { if (db.rpc) await db.rpc('registrar_visita', {}) },
      async calculo(): Promise<void> { if (db.rpc) await db.rpc('registrar_calculo', {}) },
      async publico(): Promise<{ visitas: number; calculos: number }> {
        if (!db.rpc) throw new Error('Sem conexão com a nuvem.')
        const { data, error } = await db.rpc('contador_publico', {})
        if (error) throw new Error('Não foi possível ler o contador.')
        return { visitas: Number(data?.visitas ?? 0), calculos: Number(data?.calculos ?? 0) }
      },
    },
    dicas: {
      async publicadas(): Promise<string[]> {
        const { data, error } = await db.from('dicas_publicadas').select('dica_id')
        if (error) throw new Error('Não foi possível carregar as dicas.')
        return (data ?? []).map((r: any) => String(r.dica_id))
      },
      /** Publicadas com a data, para "Últimas dicas" na página inicial. */
      async recentes(): Promise<{ id: string; em: string }[]> {
        const { data, error } = await db.from('dicas_publicadas').select('dica_id, publicada_em').order('publicada_em', { ascending: false })
        if (error) throw new Error('Não foi possível carregar as dicas.')
        return (data ?? []).map((r: any) => ({ id: String(r.dica_id), em: String(r.publicada_em) }))
      },
      async publicar(id: string, publicar: boolean): Promise<void> {
        const { error } = publicar
          ? await db.from('dicas_publicadas').insert({ dica_id: id })
          : await db.from('dicas_publicadas').delete().eq('dica_id', id)
        // Já publicada (chave repetida) conta como sucesso.
        if (error && !(publicar && error.code === '23505')) throw new Error(publicar ? 'Não foi possível publicar a dica.' : 'Não foi possível tirar a dica do ar.')
      },
    },
    waitlist: {
      // Devolve a posição na fila de interesse dos Fundadores (nulo: já estava, ou o banco ainda não tem a função).
      // Repetido conta como sucesso: a pessoa já está na lista e não precisa saber mais que isso.
      async join(email: string): Promise<number | null> {
        const e = email.trim().toLowerCase()
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) || e.length > 120) throw new Error('Digite um e-mail válido.')
        if (db.rpc) {
          const r = await db.rpc('entrar_interesse_fundador', { p_email: e })
          if (!r.error) return r.data == null ? null : Number(r.data)
          if (!/PGRST202|42883|function/i.test(`${r.error.code} ${r.error.message}`)) throw new Error('Não foi possível entrar na lista agora. Tente de novo em instantes.')
        }
        const { error } = await db.from('lista_espera').insert({ email: e })
        if (error && error.code !== '23505') throw new Error('Não foi possível entrar na lista agora. Tente de novo em instantes.')
        return null
      },
    },
    printers: {
      async list(): Promise<UserPrinter[]> {
        const { data, error } = await db.from('impressoras').select('id, nome, dados').order('criado_em', { ascending: true })
        if (error) throw new Error('Não foi possível carregar as impressoras da nuvem.')
        return (data ?? []).map((r: any) => ({ id: r.id, name: r.nome, watts: r.dados?.watts, priceCents: r.dados?.priceCents, lifetimeHours: r.dados?.lifetimeHours }))
          .filter((p: UserPrinter) => validatePrinter(p).length === 0)
      },
      async save(d: UserPrinterDraft): Promise<void> {
        const e = validatePrinter(d)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('impressoras').insert({ nome: titleCase(d.name).slice(0, 60), dados: { watts: d.watts, priceCents: d.priceCents, lifetimeHours: d.lifetimeHours } })
        if (error) throw new Error(limitMsg('impressoras', 20, error, 'Não foi possível salvar a impressora na nuvem.'))
      },
      async update(id: string, p: UserPrinter): Promise<void> {
        const e = validatePrinter(p)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('impressoras').update({ nome: titleCase(p.name).slice(0, 60), dados: { watts: p.watts, priceCents: p.priceCents, lifetimeHours: p.lifetimeHours } }).eq('id', id)
        if (error) throw new Error('Não foi possível atualizar a impressora na nuvem.')
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('impressoras').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir a impressora na nuvem.')
      },
    },
    async list(): Promise<SavedCalc[]> {
      const { data, error } = await db.from('calculos').select('id, nome, entrada, criado_em').order('criado_em', { ascending: false })
      if (error) throw new Error('Não foi possível carregar da nuvem.')
      return fromCloudRows(data ?? [])
    },
    async save(name: string, input: CostInput, kind: Kind = 'produto'): Promise<void> {
      const [v] = addSaved([], name, input, 'novo', new Date().toISOString(), kind) // valida nome e campos
      const { error } = await db.from('calculos').insert({ nome: v.name, entrada: { ...v.input, tipo: kind } })
      if (error) throw new Error(/limite/i.test(error.message ?? '') ? 'Limite de 50 cálculos na nuvem. Exclua algum.' : 'Não foi possível salvar na nuvem.')
    },
    async remove(id: string): Promise<void> {
      const { error } = await db.from('calculos').delete().eq('id', id)
      if (error) throw new Error('Não foi possível excluir na nuvem.')
    },
  }
}

export interface MembroEquipe { id: string; email: string; papel: 'admin' | 'usuario'; aceitoEm: string | null; donoId: string; membroId: string | null }
