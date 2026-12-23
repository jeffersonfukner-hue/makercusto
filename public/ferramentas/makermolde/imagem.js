// Imagem da pessoa (PNG, JPG ou SVG) vira contorno para relevo. Conta pura: recebe os pixels, devolve polígonos com altura 1, centrados.
// Tudo acontece no aparelho da pessoa. Teste: src/makermolde.motor.test.js
const LIMITE = 300; // mais pedaços do que isto é foto ou desenho cheio de detalhe: não imprime bem
/** Quanto cada pixel é "desenho" (0 a 1). Com transparência, usa ela; sem, usa a diferença para a cor do fundo (a da borda). */
export function cobertura(px, w, h) {
  const n = w * h, m = new Float32Array(n); let transp = 0;
  for (let i = 0; i < n; i++) if (px[i * 4 + 3] < 128) transp++;
  if (transp > n * 0.02) { for (let i = 0; i < n; i++) m[i] = px[i * 4 + 3] / 255; return m; }
  const borda = [[], [], []], pega = (i) => { for (let k = 0; k < 3; k++) borda[k].push(px[i * 4 + k]); };
  for (let x = 0; x < w; x++) { pega(x); pega((h - 1) * w + x); } for (let y = 0; y < h; y++) { pega(y * w); pega(y * w + w - 1); }
  const f = borda.map((b) => b.sort((a, c) => a - c)[b.length >> 1]), d = new Float32Array(n), hist = new Float64Array(256);
  for (let i = 0; i < n; i++) { d[i] = Math.min(255, Math.hypot(px[i * 4] - f[0], px[i * 4 + 1] - f[1], px[i * 4 + 2] - f[2]) / 1.733); hist[d[i] | 0]++; }
  // Otsu: o corte que melhor separa fundo e desenho.
  let soma = 0, sb = 0, wb = 0, melhor = 0, corte = 0; for (let i = 0; i < 256; i++) soma += i * hist[i];
  for (let i = 0; i < 256; i++) { wb += hist[i]; if (!wb || wb === n) continue; sb += i * hist[i]; const mb = sb / wb, mf = (soma - sb) / (n - wb), v = wb * (n - wb) * (mb - mf) ** 2; if (v > melhor) { melhor = v; corte = i; } }
  corte = Math.max(12, corte + 0.5); for (let i = 0; i < n; i++) m[i] = Math.min(1, Math.max(0, 0.5 + (d[i] - corte) / 60)); return m;
}
/** Contornos da linha de 0,5 (marching squares), com o desenho sempre à esquerda. */
function tracar(m, w, h) {
  const v = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : m[y * w + x]), prox = new Map();
  const seg = (a, b) => { const k = `${a[2]}`; prox.set(k, { p: a, para: `${b[2]}` }); };
  for (let y = -1; y < h; y++) for (let x = -1; x < w; x++) {
    const a = v(x, y), b = v(x + 1, y), c = v(x + 1, y + 1), d = v(x, y + 1), q = (a > .5 ? 8 : 0) | (b > .5 ? 4 : 0) | (c > .5 ? 2 : 0) | (d > .5 ? 1 : 0); if (q === 0 || q === 15) continue;
    const t = (p, r) => (0.5 - p) / (r - p), N = () => [x + t(a, b), y, `h${x},${y}`], S = () => [x + t(d, c), y + 1, `h${x},${y + 1}`], O = () => [x, y + t(a, d), `v${x},${y}`], L = () => [x + 1, y + t(b, c), `v${x + 1},${y}`];
    switch (q) { case 1: seg(O(), S()); break; case 2: seg(S(), L()); break; case 3: seg(O(), L()); break; case 4: seg(L(), N()); break; case 5: seg(O(), N()); seg(L(), S()); break; case 6: seg(S(), N()); break; case 7: seg(O(), N()); break;
      case 8: seg(N(), O()); break; case 9: seg(N(), S()); break; case 10: seg(N(), L()); seg(S(), O()); break; case 11: seg(N(), L()); break; case 12: seg(L(), O()); break; case 13: seg(L(), S()); break; case 14: seg(S(), O()); break; }
  }
  const out = []; while (prox.size) { const ini = prox.keys().next().value, c = []; let k = ini; while (prox.has(k)) { const s = prox.get(k); prox.delete(k); c.push([s.p[0], s.p[1]]); k = s.para; } if (k === ini && c.length > 3) out.push(c); }
  return out;
}
const area = (c) => c.reduce((s, p, i) => { const q = c[(i + 1) % c.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
function simplifica(c, tol) {
  const dp = (a, b) => { let m = 0, k = -1; const [x0, y0] = c[a], [x1, y1] = c[b % c.length], L = Math.hypot(x1 - x0, y1 - y0) || 1e-9; for (let i = a + 1; i < b; i++) { const d = L < 1e-6 ? Math.hypot(c[i][0] - x0, c[i][1] - y0) : Math.abs((x1 - x0) * (y0 - c[i][1]) - (x0 - c[i][0]) * (y1 - y0)) / L; if (d > m) { m = d; k = i; } } return m > tol ? [...dp(a, k), ...dp(k, b)] : [c[a]]; };
  const meio = c.length >> 1; return [...dp(0, meio), ...dp(meio, c.length)];
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Cores principais do desenho (até 4), da mais usada para a menos. */
function coresDe(px, m, n) {
  const h = new Map(); let tot = 0;
  for (let i = 0; i < n; i++) if (m[i] > 0.95) { tot++; const k = (px[i * 4] >> 4) << 8 | (px[i * 4 + 1] >> 4) << 4 | px[i * 4 + 2] >> 4; let e = h.get(k); if (!e) h.set(k, (e = [0, 0, 0, 0])); e[0]++; for (let c = 0; c < 3; c++) e[c + 1] += px[i * 4 + c]; }
  const c = []; for (const e of [...h.values()].sort((a, b) => b[0] - a[0])) { const rgb = [e[1] / e[0], e[2] / e[0], e[3] / e[0]], j = c.find((q) => dist(q.rgb, rgb) < 75); if (j) j.n += e[0]; else if (c.length < 8) c.push({ rgb, n: e[0] }); }
  return c.filter((q) => q.n > tot * 0.02).sort((a, b) => b.n - a.n).slice(0, 4).map((q) => q.rgb);
}
/** Rótulo da cor de cada pixel do desenho (-1 = fundo), sem os fiapos que a borda suavizada cria entre duas cores. */
function rotular(px, m, w, h, cores) {
  let r = new Int8Array(w * h).fill(-1); for (let i = 0; i < w * h; i++) if (m[i] > 0.5) { let b = 0, d = 1e9; cores.forEach((c, k) => { const q = dist(c, [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]); if (q < d) { d = q; b = k; } }); r[i] = b; }
  for (let v = 0; v < 3; v++) { const o = r.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (r[i] < 0) continue; const n = [0, 0, 0, 0]; for (let b = Math.max(0, y - 2); b <= Math.min(h - 1, y + 2); b++) for (let a = Math.max(0, x - 2); a <= Math.min(w - 1, x + 2); a++) if (r[b * w + a] >= 0) n[r[b * w + a]]++; let k = r[i]; for (let q = 0; q < 4; q++) if (n[q] > n[k]) k = q; o[i] = k; } r = o; }
  return r;
}
const dentro = (p, c) => { let d = false; for (let i = 0, j = c.length - 1; i < c.length; j = i++) if ((c[i][1] > p[1]) !== (c[j][1] > p[1]) && p[0] < (c[j][0] - c[i][0]) * (p[1] - c[i][1]) / (c[j][1] - c[i][1]) + c[i][0]) d = !d; return d; };
/** Separa os contornos em ilhas: cada parte solta com os furos dela. */
function ilhas(cs) { const n = cs.map((c) => cs.filter((o) => o !== c && Math.abs(area(o)) > Math.abs(area(c)) && dentro(c[0], o))); return cs.map((c, i) => (n[i].length % 2 ? null : [c, ...cs.filter((o, j) => n[j].length === n[i].length + 1 && n[j].includes(c))])).filter(Boolean); }
const MAX_PARTES = 40;
/** px = RGBA. Devolve { polis, prop, partes: [{ polis, cor }] } (prop = largura ÷ altura; cor null = a do nome) ou { erro }. */
export function contornoDaImagem(px, w, h, inverter = false) {
  let m = cobertura(px, w, h); if (inverter) m = m.map((x) => 1 - x);
  const todos = tracar(m, w, h), min = w * h * 0.00004, cs = todos.filter((c) => Math.abs(area(c)) > min);
  if (!cs.length) return { erro: 'Não achei um desenho nessa imagem. Use uma com fundo liso ou transparente.' };
  if (cs.length > LIMITE || todos.length > LIMITE * 6) return { erro: 'Essa imagem tem detalhe demais, parece uma foto. Use um logo ou desenho simples, com fundo liso ou transparente.' };
  const polis = cs.map((c) => simplifica(c, 0.35)).filter((c) => c.length > 2); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const c of polis) for (const [x, y] of c) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const H = y1 - y0, r = (n) => Math.round(n * 1e4) / 1e4;
  if (H < 4 || x1 - x0 < 4) return { erro: 'O desenho ficou pequeno demais na imagem. Recorte a sobra em volta e envie de novo.' };
  const norma = (cs) => cs.map((c) => c.map(([x, y]) => [r((x - (x0 + x1) / 2) / H), r(-(y - (y0 + y1) / 2) / H)]));
  // Mais de uma cor no desenho: cada cor vira partes próprias, já com a cor original. Uma cor só: as partes soltas, na cor do nome.
  const cores = inverter ? [] : coresDe(px, m, w * h), n = w * h; let partes = [];
  if (cores.length > 1) { const rot = rotular(px, m, w, h, cores);
    cores.forEach((cor, k) => { const f = new Float32Array(n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < w && Y < h && rot[Y * w + X] === k) s++; } f[y * w + x] = s / 9; }
      const hex = '#' + cor.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('');
      for (const i of ilhas(tracar(f, w, h).filter((c) => Math.abs(area(c)) > min).map((c) => simplifica(c, 0.35)).filter((c) => c.length > 2))) partes.push({ polis: i, cor: hex }); }); }
  if (new Set(partes.map((p) => p.cor)).size < 2) partes = ilhas(polis).map((i) => ({ polis: i, cor: null }));
  partes.sort((a, b) => Math.abs(area(b.polis[0])) - Math.abs(area(a.polis[0])));
  if (partes.length > MAX_PARTES) { const resto = partes.splice(MAX_PARTES - 1); for (const c of new Set(resto.map((p) => p.cor))) partes.push({ polis: resto.filter((p) => p.cor === c).flatMap((p) => p.polis), cor: c }); }
  return { polis: norma(polis), prop: r((x1 - x0) / H), partes: partes.map((p) => ({ polis: norma(p.polis), cor: p.cor })) };
}
