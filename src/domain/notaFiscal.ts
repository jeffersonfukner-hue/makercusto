// Leitura da nota fiscal (DANFE da NF-e em PDF, como a do Mercado Livre). Recebe as linhas de texto do PDF
// (células separadas por " | ") e devolve os dados da compra. Sem IA: regras sobre o desenho padrão do DANFE.
import { foldText, titleCase } from './texto'

export interface ItemNota { codigo: string; descricao: string; qtd: number; unitCents: number; totalCents: number }
export interface Nota {
  chave: string // 44 dígitos, única no Brasil: impede importar a mesma nota duas vezes
  numero: string; emitente: string; destinatario: string; data: string // AAAA-MM-DD (emissão)
  produtosCents: number; freteCents: number; descontoCents: number; totalCents: number
  transportadora: string; itens: ItemNota[]
  pedidoMl: boolean // número de pedido do Mercado Livre (2000 + 12 dígitos) aparece na nota
}

const centavos = (s: string) => { const m = /-?[\d.]+,\d{2}/.exec(s ?? ''); return m ? Math.round(Number(m[0].replace(/\./g, '').replace(',', '.')) * 100) : 0 }
const celulas = (l: string) => l.split('|').map((x) => x.trim()).filter(Boolean)
const dataISO = (s: string) => { const m = /(\d{2})\/(\d{2})\/(\d{4})/.exec(s); return m ? `${m[3]}-${m[2]}-${m[1]}` : '' }
/** A linha logo depois da que contém o rótulo (é ali que o DANFE escreve o valor). */
const depois = (ls: string[], rotulo: RegExp) => { const i = ls.findIndex((l) => rotulo.test(l)); return i >= 0 ? ls[i + 1] ?? '' : '' }
// O que não é descrição do produto no bloco do item (impostos, códigos, totais aproximados).
const RUIDO = /^(CFOP|IBS|CBS|NCM|xPed|aproximado|e municipais|ICMS|IPI|Total|Valor|PIS|COFINS|cClass|Pedido)/i

export function lerNota(linhas: string[]): Nota | null {
  const ls = linhas.map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean)
  const texto = ls.join('\n')
  const chave = (/(?:\d{4} ?){11}/.exec(texto.replace(/\|/g, ' '))?.[0] ?? '').replace(/\D/g, '')
  if (chave.length !== 44 || !/DANFE|NF-e/i.test(texto)) return null
  const emit = /RECEBEMOS DE (.+?) OS PRODUTOS/i.exec(texto)?.[1] ?? ''
  const dest = celulas(depois(ls, /NOME\/RAZ[ÃA]O SOCIAL.*DATA DA EMISS/i))
  const tot = celulas(depois(ls, /VALOR TOTAL DOS PRODUTOS/i))
  const itens: ItemNota[] = []
  for (let i = 0; i < ls.length; i++) {
    if (!/^C[ÓO]D:/i.test(ls[i])) continue
    const c = celulas(ls[i])
    const nums = c.filter((x) => /^-?[\d.]+,\d{2,4}$/.test(x)) // qtd, unitário, total (na ordem do DANFE)
    if (nums.length < 3) continue
    const desc: string[] = []
    for (let j = i + 1; j < ls.length && !/^C[ÓO]D:/i.test(ls[j]) && !/^DADOS ADICIONAIS|^C[ÁA]LCULO DO ISSQN|^RECEBEMOS DE|^DANFE$|^NF-e$|^DESCRI[ÇC][ÃA]O DO PRODUTO/i.test(ls[j]); j++) {
      const p = celulas(ls[j])[0] ?? ''
      if (!p || RUIDO.test(p) || /^\d[\d.,]*$/.test(p) || /UNID$|^PC$|^UN$/.test(p)) continue
      desc.push(p.replace(/\s*CFOP:\d+.*$/i, ''))
    }
    itens.push({ codigo: c[0].replace(/^C[ÓO]D:\s*/i, ''), descricao: desc.join(' ').trim(), qtd: Number(nums[0].replace(/\./g, '').replace(',', '.')), unitCents: centavos(nums[1]), totalCents: centavos(nums[2]) })
  }
  return {
    chave, numero: /N[ºo°]\s*\|?\s*([\d.]+)/.exec(texto)?.[1] ?? '',
    emitente: emit.replace(/^[\d.\-/]+\s+/, '').trim(), destinatario: dest[0] ?? '', data: dataISO(dest.find((x) => /\d{2}\/\d{2}\/\d{4}/.test(x)) ?? ''),
    produtosCents: centavos(tot[0]), freteCents: centavos(tot[1]), descontoCents: centavos(tot[3]), totalCents: centavos(depois(ls, /^VALOR TOTAL DA NOTA$/i)),
    transportadora: (celulas(depois(ls, /RAZ[ÃA]O SOCIAL.*FRETE POR CONTA/i))[0] ?? '').replace(/^\d - .*/, ''), itens,
    pedidoMl: /(xPed:|Pedido na Loja:)\s*2000\d{12}/i.test(texto),
  }
}

/** Marketplace pela transportadora/descrição (o Mercado Livre entrega pela EBAZAR). */
export function marketplaceDaNota(n: Nota, nomeArquivo = ''): string {
  const t = foldText(`${n.transportadora} ${n.emitente} ${nomeArquivo}`)
  if (n.pedidoMl || /ebazar|mercado ?livre|mercadolivre|mercado ?pago|mercadopago/.test(t)) return 'Mercado Livre'
  if (/shopee|shpx/.test(t)) return 'Shopee'
  if (/amazon/.test(t)) return 'Amazon'
  if (/aliexpress|alibaba/.test(t)) return 'AliExpress'
  if (/magalu|magazine luiza/.test(t)) return 'Magalu'
  return ''
}

export type TipoItemNota = 'filamento' | 'insumo' | 'outro'
export interface ItemSugerido { tipo: TipoItemNota; material: string; cor: string; marca: string; pesoG: number; nome: string; categoria: string; qtd: number; unitCents: number }

/** Procura o nome mais longo da lista que aparece como palavra no texto (ex.: "Cinza Escuro" antes de "Cinza"). */
export function acharNaLista(texto: string, lista: readonly string[]): string {
  const t = ` ${foldText(texto).replace(/[^a-z0-9+]+/g, ' ')} `
  return [...lista].sort((a, b) => b.length - a.length).find((x) => {
    const k = foldText(x).replace(/[^a-z0-9+]+/g, ' ').trim()
    return k && t.includes(` ${k} `)
  }) ?? ''
}

/** Transforma o item da nota em item de compra: filamento (material, cor, marca, peso), impressora/equipamento (outro) ou insumo. */
export function sugerirItem(i: ItemNota, listas: { cores: readonly string[]; materiais: readonly string[]; marcas: readonly string[] }): ItemSugerido {
  const texto = `${i.descricao} ${i.codigo.replace(/[-_]/g, ' ')}`
  const qtd = Math.max(1, Math.round(i.qtd))
  const unit = qtd === i.qtd ? i.unitCents : Math.round(i.totalCents / qtd)
  if (/filament/i.test(texto)) {
    // "Pla Plus" e "PLA+" são o mesmo material; o mais específico ganha.
    const mat = /pla\s*(\+|plus)/i.test(texto) ? 'PLA+' : acharNaLista(texto, listas.materiais.filter((m) => m !== 'Outro'))
    const kg = /(\d+(?:[.,]\d+)?)\s*kg/i.exec(texto)
    const g = /(\d{2,4})\s*g\b/i.exec(texto)
    return { tipo: 'filamento', material: mat || 'PLA', cor: acharNaLista(texto, listas.cores), marca: acharNaLista(texto, listas.marcas),
      pesoG: kg ? Math.round(Number(kg[1].replace(',', '.')) * 1000) : g ? Number(g[1]) : 1000, nome: '', categoria: '', qtd, unitCents: unit }
  }
  const nome = titleCase(i.descricao.replace(/\s+/g, ' ').trim()).slice(0, 60) || i.codigo
  if (/impressora|printer|\bmaquina\b|equipamento/i.test(foldText(texto))) return { tipo: 'outro', material: '', cor: '', marca: '', pesoG: 0, nome, categoria: 'Equipamentos', qtd: 1, unitCents: i.totalCents }
  return { tipo: 'insumo', material: '', cor: '', marca: '', pesoG: 0, nome, categoria: '', qtd, unitCents: unit }
}

/** NF-e em XML (o arquivo oficial, ainda mais exato que o PDF). Lê com DOMParser (navegador). */
export function lerNotaXml(xml: string, parse: (s: string) => Document = (s) => new DOMParser().parseFromString(s, 'application/xml')): Nota | null {
  const d = parse(xml)
  const um = (el: Element | Document | null, tag: string) => el?.getElementsByTagName(tag)[0]?.textContent?.trim() ?? ''
  const inf = d.getElementsByTagName('infNFe')[0]
  const chave = (inf?.getAttribute('Id') ?? '').replace(/\D/g, '')
  if (!inf || chave.length !== 44) return null
  const cents = (v: string) => Math.round(Number(v || 0) * 100)
  const emit = inf.getElementsByTagName('emit')[0] ?? null
  const dest = inf.getElementsByTagName('dest')[0] ?? null
  const tot = inf.getElementsByTagName('ICMSTot')[0] ?? null
  const transp = inf.getElementsByTagName('transporta')[0] ?? null
  const itens: ItemNota[] = [...inf.getElementsByTagName('det')].map((det) => {
    const p = det.getElementsByTagName('prod')[0] ?? null
    return { codigo: um(p, 'cProd'), descricao: um(p, 'xProd'), qtd: Number(um(p, 'qCom') || 1), unitCents: cents(um(p, 'vUnCom')), totalCents: cents(um(p, 'vProd')) }
  })
  return {
    chave, numero: um(inf, 'nNF'), emitente: um(emit, 'xNome'), destinatario: um(dest, 'xNome'), data: (um(inf, 'dhEmi') || um(inf, 'dEmi')).slice(0, 10),
    produtosCents: cents(um(tot, 'vProd')), freteCents: cents(um(tot, 'vFrete')), descontoCents: cents(um(tot, 'vDesc')), totalCents: cents(um(tot, 'vNF')),
    transportadora: um(transp, 'xNome'), itens, pedidoMl: /2000\d{12}/.test(um(inf, 'xPed') + um(inf, 'infCpl')),
  }
}
