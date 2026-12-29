// Peça da pessoa (.stl ou .3mf): lê a malha, apoia na mesa e mede onde ela é redonda. Conta pura, sem tela. Nada sai do aparelho.
// Teste: src/makermolde.redonda.test.js
export const MAX_TRI = 700000;
export const VEZES = (a, b) => { const o = []; for (let l = 0; l < 4; l++) for (let c = 0; c < 3; c++) o.push(a[l * 3] * b[c] + a[l * 3 + 1] * b[3 + c] + a[l * 3 + 2] * b[6 + c] + (l === 3 ? b[9 + c] : 0)); return o; };
const ID = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];

export const atributo = (t, k) => { const m = new RegExp(`(?:^|[\\s:])${k}="([^"]*)"`).exec(t); return m && m[1]; };
export const transf = (t) => { const s = atributo(t, 'transform'), q = s ? s.trim().split(/\s+/).map(Number) : ID; return q.length === 12 && q.every(Number.isFinite) ? q : ID; };

function lerSTL(u8) {
  const d = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), n = u8.length > 84 ? d.getUint32(80, true) : 0;
  if (n && u8.length >= 84 + n * 50) {
    if (n > MAX_TRI) return { erro: grande(n) };
    const p = new Float32Array(n * 9); for (let i = 0, o = 96, k = 0; i < n; i++, o += 14) for (let j = 0; j < 9; j++, o += 4) p[k++] = d.getFloat32(o, true);
    return { pos: p };
  }
  const t = new TextDecoder().decode(u8), p = []; for (const m of t.matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g)) p.push(+m[1], +m[2], +m[3]);
  return p.length && p.length % 9 === 0 ? { pos: new Float32Array(p) } : { erro: 'Não consegui ler esse STL. Exporte de novo pelo fatiador.' };
}
const grande = (n) => `Essa peça tem ${Math.round(n / 1000)} mil triângulos e trava o celular. Simplifique no fatiador até ${MAX_TRI / 1000} mil e envie de novo.`;

function ler3MF(u8, unzipSync, texto) {
  const zip = unzipSync(u8, { filter: (f) => /\.model$/i.test(f.name) }), nomes = Object.keys(zip); if (!nomes.length) return { erro: 'Esse .3mf não tem peça dentro.' };
  const attr = atributo, arqs = {};
  const abre = (n) => { if (arqs[n]) return arqs[n]; const x = zip[n] && texto(zip[n]); if (!x) return null; const o = new Map();
    for (const b of x.split(/<object\b/).slice(1)) { const fim = b.indexOf('</object>'); o.set(attr(b.slice(0, b.indexOf('>')), 'id'), fim < 0 ? b : b.slice(0, fim)); } return arqs[n] = { x, o }; };
  const raiz = nomes.find((n) => /^\/?3D\/[^/]*\.model$/i.test(n)) || nomes[0], itens = [...(abre(raiz).x.split(/<build\b/)[1] || '').matchAll(/<item\b[^>]*>/g)].map((m) => m[0]);
  const mt = transf;
  const partes = []; let total = 0;
  const poe = (arq, id, T, nivel) => { const a = abre(arq), b = a && a.o.get(id); if (!b || nivel > 8) return; const malha = b.split(/<mesh\b/)[1];
    if (malha) { const v = [], t = [];
      for (const m of malha.matchAll(/<vertex\b[^>]*>/g)) { const x = +attr(m[0], 'x'), y = +attr(m[0], 'y'), z = +attr(m[0], 'z'); for (let k = 0; k < 3; k++) v.push(x * T[k] + y * T[3 + k] + z * T[6 + k] + T[9 + k]); }
      for (const m of malha.matchAll(/<triangle\b[^>]*>/g)) t.push(+attr(m[0], 'v1'), +attr(m[0], 'v2'), +attr(m[0], 'v3'));
      total += t.length / 3; if (t.length) partes.push({ v, t }); }
    else for (const m of b.matchAll(/<component\b[^>]*>/g)) { const p = attr(m[0], 'path'); poe(p ? p.replace(/^\//, '') : arq, attr(m[0], 'objectid'), VEZES(mt(m[0]), T), nivel + 1); } };
  if (itens.length) { const p = attr(itens[0], 'path'); poe(p ? p.replace(/^\//, '') : raiz, attr(itens[0], 'objectid'), mt(itens[0]), 0); }
  else for (const n of nomes) for (const id of abre(n).o.keys()) if (/<mesh\b/.test(abre(n).o.get(id))) poe(n, id, ID, 0);
  if (!total) return { erro: 'Não achei nenhuma peça nesse .3mf. Exporte como STL e tente de novo.' };
  if (total > MAX_TRI) return { erro: grande(total) };
  const pos = new Float32Array(total * 9); let k = 0; for (const { v, t } of partes) for (const i of t) { pos[k++] = v[i * 3]; pos[k++] = v[i * 3 + 1]; pos[k++] = v[i * 3 + 2]; }
  return { pos, varios: itens.length > 1 ? itens.length : 0 };
}

/** Junta pontos iguais (a 0,001 mm) e descarta triângulo sem área. */
function soldar(pos) {
  const n = pos.length / 3; let tam = 1; while (tam < n * 2) tam *= 2; const tab = new Int32Array(tam).fill(-1), V = new Float32Array(pos.length), ix = new Uint32Array(n); let nv = 0;
  const q = (x) => Math.round(x * 1000);
  for (let i = 0; i < n; i++) { const a = q(pos[i * 3]), b = q(pos[i * 3 + 1]), c = q(pos[i * 3 + 2]); let h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)) & (tam - 1);
    for (;; h = (h + 1) & (tam - 1)) { const j = tab[h]; if (j < 0) { tab[h] = nv; V[nv * 3] = a / 1000; V[nv * 3 + 1] = b / 1000; V[nv * 3 + 2] = c / 1000; ix[i] = nv++; break; } if (q(V[j * 3]) === a && q(V[j * 3 + 1]) === b && q(V[j * 3 + 2]) === c) { ix[i] = j; break; } } }
  const t = []; for (let i = 0; i < n; i += 3) if (ix[i] !== ix[i + 1] && ix[i + 1] !== ix[i + 2] && ix[i] !== ix[i + 2]) t.push(ix[i], ix[i + 1], ix[i + 2]);
  return { pos: V.slice(0, nv * 3), ix: new Uint32Array(t) };
}

export function lerArquivo(nome, dados, { unzipSync, texto }) {
  const u8 = new Uint8Array(dados); let r;
  try { r = u8[0] === 0x50 && u8[1] === 0x4b ? ler3MF(u8, unzipSync, texto) : /\.3mf$/i.test(nome) ? { erro: 'Esse .3mf está quebrado. Exporte de novo pelo fatiador.' } : lerSTL(u8); } catch (e) { console.error(e); r = { erro: 'Não consegui ler esse arquivo. Use .stl ou .3mf.' }; }
  if (r.erro) return r;
  for (const x of r.pos) if (!Number.isFinite(x)) return { erro: 'Esse arquivo tem medidas inválidas. Exporte de novo pelo fatiador.' };
  const s = soldar(r.pos); return s.ix.length ? { ...s, varios: r.varios || 0 } : { erro: 'Esse arquivo não tem peça dentro.' };
}
/** Vira a peça: um quarto de volta para a frente. Para arquivo que vem deitado. */
export const virar = ({ pos, ix, ...r }) => { const p = new Float32Array(pos.length); for (let i = 0; i < p.length; i += 3) { p[i] = pos[i]; p[i + 1] = -pos[i + 2]; p[i + 2] = pos[i + 1]; } return { ...r, pos: p, ix }; };
/** Um quarto de volta em pé: escolhe o lado em que o nome fica. */
export const rodar = ({ pos, ix, ...r }) => { const p = new Float32Array(pos.length); for (let i = 0; i < p.length; i += 3) { p[i] = -pos[i + 1]; p[i + 1] = pos[i]; p[i + 2] = pos[i + 2]; } return { ...r, pos: p, ix }; };

/** Centro da parte redonda: a alça de uma caneca, por exemplo, tira o meio da caixa do lugar. Procura o círculo com mais pontos em cima. */
export function eixo(pos, ix, H) {
  let m = null;
  for (const f of [0.12, 0.3, 0.5, 0.7, 0.88]) { const z = H * f + 1e-4, P = [];
    for (let t = 0; t < ix.length; t += 3) { const e = []; for (let i = 0; i < 3; i++) { const u = ix[t + i] * 3, v = ix[t + (i + 1) % 3] * 3; if ((pos[u + 2] > z) === (pos[v + 2] > z)) continue; const g = (z - pos[u + 2]) / (pos[v + 2] - pos[u + 2]); e.push(pos[u] + (pos[v] - pos[u]) * g, pos[u + 1] + (pos[v + 1] - pos[u + 1]) * g); }
      if (e.length === 4) for (let i = 0, k = Math.min(200, Math.ceil(Math.hypot(e[2] - e[0], e[3] - e[1]) / 0.8)); i < k; i++) P.push([e[0] + (e[2] - e[0]) * i / k, e[1] + (e[3] - e[1]) * i / k]); }
    if (P.length < 20) continue; const Q = P.length > 700 ? Array.from({ length: 700 }, (_, i) => P[Math.floor(i * P.length / 700)]) : P; let sem = 7; const um = () => Q[(sem = (sem * 16807) % 2147483647) % Q.length];
    for (let k = 0; k < 400; k++) { const [a, b, c] = [um(), um(), um()], d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])); if (Math.abs(d) < 5) continue;
      const A = a[0] ** 2 + a[1] ** 2, B = b[0] ** 2 + b[1] ** 2, C = c[0] ** 2 + c[1] ** 2, x = (A * (b[1] - c[1]) + B * (c[1] - a[1]) + C * (a[1] - b[1])) / d, y = (A * (c[0] - b[0]) + B * (a[0] - c[0]) + C * (b[0] - a[0])) / d, R = Math.hypot(a[0] - x, a[1] - y); if (R < 4) continue;
      let n = 0; for (const q of Q) if (Math.abs(Math.hypot(q[0] - x, q[1] - y) - R) < 0.3) n++; const nota = n / Q.length; if (nota > 0.35 && (!m || nota * R > m.v)) m = { v: nota * R, x, y, R }; } }
  return m && Math.hypot(m.x, m.y) > 0.3 ? [m.x, m.y] : null;
}
/** Apoia na mesa, centraliza e mede a volta inteira a cada `passo` de altura. zonas: trechos em que ela é redonda e segue lisa; melhor: a maior. */
export function medir({ pos: p0, ix }) {
  const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9], pos = p0.slice();
  for (let i = 0; i < pos.length; i++) { const k = i % 3; a[k] = Math.min(a[k], pos[i]); b[k] = Math.max(b[k], pos[i]); }
  const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]]; for (let i = 0; i < pos.length; i++) pos[i] -= c[i % 3];
  const ex = eixo(pos, ix, b[2] - a[2]); if (ex) for (let i = 0; i < pos.length; i += 3) { pos[i] -= ex[0]; pos[i + 1] -= ex[1]; }
  // Peça baixa ou alta: de 60 a 1500 cortes, para não faltar detalhe nem travar.
  const H = b[2] - a[2], passo = Math.min(1, Math.max(0.1, H > 300 ? H / 1500 : 0.2, H / 1500)), n = Math.max(2, Math.floor(H / passo) + 1), S = 48, fora = new Float32Array(n * S), baixo = new Float32Array(n * S).fill(1e9), z0 = (k) => Math.min(H - 1e-4, k * passo + 1e-4);
  const ponto = (k, x, y) => { const r = Math.hypot(x, y), s = k * S + Math.min(S - 1, Math.floor((Math.atan2(y, x) / Math.PI + 1) * S / 2)); if (r > fora[s]) fora[s] = r; };
  const seg = []; // cortes de cada faixa, para achar depois o fundo da textura
  for (let t = 0; t < ix.length; t += 3) { const q = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3], zs = q.map((i) => pos[i + 2]), k0 = Math.max(0, Math.floor(Math.min(...zs) / passo) - 1), k1 = Math.min(n - 1, Math.ceil(Math.max(...zs) / passo));
    for (let k = k0; k <= k1; k++) { const z = z0(k), e = []; for (let i = 0; i < 3; i++) { const u = q[i], v = q[(i + 1) % 3], zu = pos[u + 2], zv = pos[v + 2]; if ((zu > z) === (zv > z)) continue; const f = (z - zu) / (zv - zu); e.push(pos[u] + (pos[v] - pos[u]) * f, pos[u + 1] + (pos[v + 1] - pos[u + 1]) * f); }
      if (e.length !== 4) continue; const L = Math.hypot(e[2] - e[0], e[3] - e[1]), m = Math.min(400, Math.max(1, Math.ceil(L / 0.8))); for (let i = 0; i <= m; i++) { const x = e[0] + (e[2] - e[0]) * i / m, y = e[1] + (e[3] - e[1]) * i / m; ponto(k, x, y); seg.push(k, x, y); } } }
  for (let i = 0; i < seg.length; i += 3) { const x = seg[i + 1], y = seg[i + 2], r = Math.hypot(x, y), s = seg[i] * S + Math.min(S - 1, Math.floor((Math.atan2(y, x) / Math.PI + 1) * S / 2)); if (r > fora[s] - 1.2 && r < baixo[s]) baixo[s] = r; }
  // Primeiro, a volta inteira. Se a frente tiver um trecho redondo bem maior (caneca com alça), vale a frente: 75° para cada lado.
  const mede = (setores) => { const pico = new Float32Array(n), fundo = new Float32Array(n), torto = new Float32Array(n), zonas = [];
    for (let k = 0; k < n; k++) { let hi = 0, lo = 1e9, f = 1e9; for (const j of setores) { const s = k * S + j; hi = Math.max(hi, fora[s]); lo = Math.min(lo, fora[s]); f = Math.min(f, baixo[s]); } pico[k] = hi; fundo[k] = f > 1e8 ? hi : f; torto[k] = hi - lo; }
    let ini = -1; const bom = (k) => k < n && torto[k] < Math.max(1.3, pico[k] * 0.03) && pico[k] > 4;
    for (let k = 0; k <= n; k++) { const ok = bom(k) && (ini < 0 || Math.abs(pico[k] - pico[k - 1]) < 0.35 * Math.max(1, passo / 0.2)); if (ok && ini < 0) ini = k; if (!ok && ini >= 0) { if ((k - 1 - ini) * passo >= 3) zonas.push([ini * passo, (k - 1) * passo]); ini = bom(k) ? k : -1; } }
    return { pico, fundo, zonas }; };
  const volta = Array.from({ length: S }, (_, i) => i), frente = volta.filter((i) => { const g = (i + 0.5) * 360 / S - 180; return g > -165 && g < -15; }); // -90° é a frente
  const maior = (u) => Math.max(0, ...u.zonas.map((z) => z[1] - z[0])), F0 = mede(frente); let q = mede(volta), soFrente = false; if (maior(F0) > maior(q) * 1.5) { q = F0; soFrente = true; }
  const { pico, fundo, zonas } = q; let rMax = 0; for (const x of pico) rMax = Math.max(rMax, x);
  // Média com os vizinhos do mesmo trecho: tira o serrilhado da textura sem borrar os degraus.
  const lisa = (o) => o.map((x, k) => { let s = 0, q = 0; for (let j = Math.max(0, k - 3); j <= Math.min(n - 1, k + 3); j++) if (Math.abs(pico[j] - pico[k]) < 1.2) { s += o[j]; q++; } return s / q; });
  const P = lisa(pico), F = lisa(fundo), em = (o) => (z) => { const f = Math.max(0, Math.min(n - 1, z / passo)), i = Math.floor(f), t = f - i; return o[i] * (1 - t) + o[Math.min(n - 1, i + 1)] * t; };
  const melhor = zonas.reduce((m, z) => (m && (m[1] - m[0]) * em(P)((m[0] + m[1]) / 2) >= (z[1] - z[0]) * em(P)((z[0] + z[1]) / 2) ? m : z), null);
  return { pos, ix, H, rMax, larg: b[0] - a[0], prof: b[1] - a[1], pico: em(P), fundo: em(F), zonas, melhor, soFrente };
}
/** Transforma em sólido. Malha com falha continua servindo, mas como está: sem furar nem somar (crua = true). */
export function solido(w, { pos, ix }) {
  const tenta = (t) => { const g = new w.Mesh({ numProp: 3, vertProperties: pos, triVerts: t }); g.merge(); return new w.Manifold(g); };
  try { let m = tenta(ix); if (m.volume() < 0) { m.delete(); const t = ix.slice(); for (let i = 0; i < t.length; i += 3) [t[i + 1], t[i + 2]] = [t[i + 2], t[i + 1]]; m = tenta(t); } if (!m.isEmpty() && !m.status().value && m.volume() > 0) return { m, crua: false }; m.delete(); } catch { /* malha aberta */ }
  const c = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]]; for (let i = 0; i < pos.length; i++) { const k = i % 3; c[0][k] = Math.min(c[0][k], pos[i]); c[1][k] = Math.max(c[1][k], pos[i]); }
  return { crua: true, m: { crua: true, getMesh: () => ({ numProp: 3, numVert: pos.length / 3, vertProperties: pos, triVerts: ix }), boundingBox: () => ({ min: c[0], max: c[1] }), status: () => ({ value: 0 }), isEmpty: () => false, volume: () => 1, delete() {} } };
}
