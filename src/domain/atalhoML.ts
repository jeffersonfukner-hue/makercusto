// Atalho do navegador para os Achados (11/12/2026). A API do Mercado Livre não entrega anúncio de outro vendedor,
// então quem lê é o navegador do dono, na página que ele já está vendo: um favorito com código (bookmarklet)
// pega nome, preço, foto e vendidos e abre o app em #/achados?novo=... Nada passa por servidor nosso.
// 11/12: abre sempre na aba de nome "makercusto-achados": o próximo clique reaproveita a mesma aba em vez de criar outra.
import { MAX_LINK, type AnuncioLido } from './achados'

/** Código que roda na página do anúncio. "__APP__" vira o endereço do app de onde o atalho foi instalado. */
const CODIGO = `(function(){var A='__APP__';function q(s){var e=document.querySelector(s);return e?(e.getAttribute('content')||e.textContent||'').trim():''}
var t=q('h1.ui-pdp-title')||q('meta[property="og:title"]')||document.title;var p='';
var m=document.querySelector('meta[itemprop="price"]');if(m)p=m.getAttribute('content')||'';
if(!p){document.querySelectorAll('script[type="application/ld+json"]').forEach(function(s){if(p)return;try{[].concat(JSON.parse(s.textContent)).forEach(function(x){var o=[].concat((x&&x.offers)||[])[0];if(!p&&o&&o.price)p=String(o.price)})}catch(e){}})}
if(!p){var f=document.querySelector('.ui-pdp-price__second-line .andes-money-amount__fraction');if(f){var c=document.querySelector('.ui-pdp-price__second-line .andes-money-amount__cents');p=f.textContent.replace(/\\./g,'')+(c?'.'+c.textContent.trim():'')}}
var v=(document.body.innerText.match(/\\+\\s?(\\d[\\d.]*)\\s*(mil\\s*)?vendidos/i)||[]);
var d={l:location.origin+location.pathname,t:t.slice(0,120),p:p,f:q('meta[property="og:image"]'),v:v[1]?'+'+v[1]+(v[2]?' mil':''):''};
var w=window.open(A+'/#/achados?novo='+encodeURIComponent(JSON.stringify(d)),'makercusto-achados');if(w)w.focus()})()`

/** Endereço do favorito (javascript:...) para o app instalado neste endereço. */
export function codigoAtalho(app: string): string {
  return 'javascript:' + encodeURIComponent(CODIGO.replace('__APP__', app.replace(/\/+$/, '').replace(/'/g, '')).replace(/\n/g, ''))
}

/** Preço como a página entrega ("89.9", "1234.50" ou "89,90") no formato dos Achados ("89,90"). */
export function precoDoAtalho(p: unknown): string {
  const t = String(p ?? '').trim()
  if (/^\d+(\.\d{1,2})?$/.test(t)) return Number(t).toFixed(2).replace('.', ',')
  if (/^\d{1,3}(\.\d{3})*,\d{2}$|^\d+,\d{2}$/.test(t)) return t
  return ''
}

/** Lê o que o atalho mandou no endereço (#/achados?novo=...). Só aceita o esperado; o resto vira vazio. */
export function lerAtalho(hash: string): (AnuncioLido & { link: string }) | null {
  const i = hash.indexOf('?')
  if (i < 0) return null
  const bruto = new URLSearchParams(hash.slice(i + 1)).get('novo')
  if (!bruto) return null
  let d: any
  try { d = JSON.parse(bruto) } catch { return null }
  if (!d || typeof d !== 'object') return null
  const s = (x: unknown, max: number) => (typeof x === 'string' ? x.trim().slice(0, max) : '')
  const link = s(d.l, MAX_LINK)
  if (!/^https:\/\//i.test(link)) return null
  const foto = s(d.f, MAX_LINK)
  return { link, titulo: s(d.t, 120), preco: precoDoAtalho(d.p), vendidos: s(d.v, 20), foto: /^https:\/\//i.test(foto) ? foto : '' }
}
