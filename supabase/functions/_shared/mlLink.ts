// Leitura de links do Mercado Livre (11/12/2026), sem rede: códigos e nome a partir do endereço.

/** Códigos no link: catálogo (/p/MLB123), produto do vendedor (/up/MLBU123) e anúncio (wid=, item_id=, MLB-123, MLB123). */
export function codigos(href: string): { item: string; produto: string; up: string } {
  let t = href; try { t = decodeURIComponent(href) } catch { /* fica como veio */ }
  const produto = t.match(/\/p\/(MLB\d{6,})/i)?.[1]?.toUpperCase() ?? ''
  const up = t.match(/\b(MLBU\d{6,})/i)?.[1]?.toUpperCase() ?? ''
  const item = (t.match(/(?:item_id[=:]|wid[=:])(MLB\d{6,})/i)?.[1] ?? t.match(/\bMLB-?(\d{6,})(?!\d)/i)?.[0] ?? '').toUpperCase().replace('-', '')
  return { item: item && item !== produto ? item : '', produto, up }
}

/** Nome a partir do pedaço legível do endereço (ex.: /escultura-abraco-eterno/up/MLBU... → "Escultura abraco eterno"). */
export function tituloDoLink(href: string): string {
  let u: URL
  try { u = new URL(href) } catch { return '' }
  const partes = u.pathname.split('/').filter(Boolean)
  // anúncio clássico: /MLB-123456-nome-do-produto-_JM
  const classico = partes.find((p) => /^MLB-?\d+-/i.test(p))
  let slug = classico ? classico.replace(/^MLB-?\d+-/i, '').replace(/-_JM.*$/i, '') : ''
  if (!slug) {
    const i = partes.findIndex((p) => p === 'p' || p === 'up')
    slug = i > 0 ? partes[i - 1] : ''
  }
  slug = slug.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim()
  if (slug.length < 3 || /^MLB/i.test(slug)) return ''
  return (slug[0].toUpperCase() + slug.slice(1)).slice(0, 120)
}
