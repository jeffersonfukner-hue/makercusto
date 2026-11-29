import type { CostInput } from './domain/cost'
import { addSaved, fromCloudRows, type Kind, type SavedCalc } from './domain/saved'
import { normalizeFilament, parseFilaments, validateFilament, type Filament, type FilamentDraft } from './domain/filament'
import { normalizeBrand, parseBrands, parseColors, validateBrand, validateColor, type Brand, type BrandDraft, type Color, type ColorDraft } from './domain/marca'
import { titleCase } from './domain/texto'
import { validatePrinter, type UserPrinter, type UserPrinterDraft } from './domain/printers'
import { validateSupplier, type Supplier, type SupplierDraft } from './domain/supplier'
import { normalizeSupply, validateSupply, type Supply, type SupplyDraft } from './domain/supply'
import { validarResposta, type RespostaQA } from './domain/qa'
import { MAX_REGISTROS, parseRegistros, type Registro } from './domain/consumo'
import { SEM_TABELA } from './useRegistros'
import { addSavedProduct, productsFromRows, type ProductInput, type SavedProduct } from './domain/product'

// Só o que usamos do cliente do Supabase, para poder testar sem rede.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Db = { from: (table: string) => any }

const limitMsg = (what: string, max: number, e: { message?: string }, fallback: string) =>
  /limite/i.test(e.message ?? '') ? `Limite de ${max} ${what} na nuvem. Exclua algum.` : fallback

export function createCloud(db: Db) {
  return {
    filaments: {
      async list(): Promise<Filament[]> {
        const cols = 'id, nome, fornecedor, marca, material, cor, preco_centavos, peso_g, comprado_em, temp_bico, temp_mesa'
        let { data, error } = await db.from('filamentos').select(`${cols}, status, consumido_g`).order('comprado_em', { ascending: false })
        // Banco ainda sem as colunas status e consumido_g (migrações 20261128140000 e 20261129140000): lista sem elas.
        if (error && /status|consumido/i.test(error.message ?? '')) ({ data, error } = await db.from('filamentos').select(cols).order('comprado_em', { ascending: false }))
        if (error) throw new Error('Não foi possível carregar os filamentos da nuvem.')
        const rows = (data ?? []).map((r: any) => ({ id: r.id, name: r.nome, supplier: r.fornecedor, brand: r.marca ?? '', material: r.material, color: r.cor,
          priceCents: r.preco_centavos, weightG: r.peso_g, boughtAt: r.comprado_em,
          ...(r.temp_bico != null ? { nozzleC: r.temp_bico } : {}), ...(r.temp_mesa != null ? { bedC: r.temp_mesa } : {}), ...(r.status && r.status !== 'novo' ? { status: r.status } : {}), ...(r.consumido_g > 0 ? { usedG: r.consumido_g } : {}) }))
        return parseFilaments(JSON.stringify(rows))
      },
      async save(d: FilamentDraft): Promise<void> {
        const e = validateFilament(d)
        if (e.length) throw new Error(e[0])
        const n = normalizeFilament(d)
        const { error } = await db.from('filamentos').insert({ nome: n.name, fornecedor: n.supplier, marca: n.brand, material: n.material,
          cor: n.color, preco_centavos: n.priceCents, peso_g: n.weightG, comprado_em: n.boughtAt,
          temp_bico: n.nozzleC ?? null, temp_mesa: n.bedC ?? null })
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
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('produtos').delete().eq('id', id)
        if (error) throw new Error('Não foi possível excluir o produto na nuvem.')
      },
    },
    suppliers: {
      async list(): Promise<Supplier[]> {
        const { data, error } = await db.from('fornecedores').select('id, nome, contato, site, obs').order('nome', { ascending: true })
        if (error) throw new Error('Não foi possível carregar os fornecedores da nuvem.')
        return (data ?? []).map((r: any) => ({ id: r.id, name: r.nome, contact: r.contato, site: r.site, notes: r.obs }))
          .filter((x: Supplier) => validateSupplier(x).length === 0)
      },
      async save(d: SupplierDraft): Promise<void> {
        const e = validateSupplier(d)
        if (e.length) throw new Error(e[0])
        const { error } = await db.from('fornecedores').insert({ nome: titleCase(d.name), contato: d.contact.trim(), site: d.site.trim(), obs: d.notes.trim() })
        if (error) throw new Error(limitMsg('fornecedores', 50, error, 'Não foi possível salvar o fornecedor na nuvem.'))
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
    // Preferências da conta (hoje só o tema). Melhor esforço: sem a tabela, o tema fica só no aparelho.
    preferences: {
      async getTheme(): Promise<string | null> {
        const { data, error } = await db.from('preferencias').select('tema').maybeSingle()
        if (error) return null
        return (data?.tema as string | undefined) ?? null
      },
      async setTheme(tema: string): Promise<void> {
        const { error } = await db.from('preferencias').upsert({ tema, atualizado_em: new Date().toISOString() })
        if (error) throw new Error('Não foi possível guardar o tema na conta.')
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
      async list(): Promise<Registro[]> {
        const { data, error } = await db.from('producoes').select('id, quando, nome, qtd, descontos').order('quando', { ascending: false }).limit(MAX_REGISTROS)
        if (error && (error.code === '42P01' || error.code === 'PGRST205' || /does not exist|could not find the table/i.test(error.message ?? ''))) throw new Error(SEM_TABELA)
        if (error) throw new Error('Não foi possível carregar o histórico de produções da nuvem.')
        return parseRegistros(JSON.stringify(data ?? []))
      },
      async add(r: Omit<Registro, 'id'>): Promise<Registro> {
        const { data, error } = await db.from('producoes').insert({ quando: r.quando, nome: r.nome.slice(0, 120), qtd: r.qtd, descontos: r.descontos }).select('id').single()
        if (error) throw new Error(limitMsg('produções registradas', 500, error, 'Não foi possível guardar a produção na nuvem.'))
        return { ...r, id: data.id }
      },
      async remove(id: string): Promise<void> {
        const { error } = await db.from('producoes').delete().eq('id', id)
        if (error) throw new Error('Não foi possível apagar o registro na nuvem.')
      },
    },
    waitlist: {
      // Repetido conta como sucesso: a pessoa já está na lista e não precisa saber mais que isso.
      async join(email: string): Promise<void> {
        const e = email.trim().toLowerCase()
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) || e.length > 120) throw new Error('Digite um e-mail válido.')
        const { error } = await db.from('lista_espera').insert({ email: e })
        if (error && error.code !== '23505') throw new Error('Não foi possível entrar na lista agora. Tente de novo em instantes.')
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
