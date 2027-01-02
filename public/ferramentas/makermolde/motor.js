// Motor do MakerMolde (22/12/2026): conta pura, sem tela. A prévia e o arquivo saem das mesmas funções, para o que se vê ser o que se imprime.
// Medidas em mm. Tudo sai deitado, na posição de imprimir (Z para cima). w = biblioteca Manifold já iniciada.
// Teste: src/makermolde.motor.test.js
const TAU = Math.PI * 2;
export const PE_ALTURA = 9, PE_ENCAIXE = 7; // pé da placa de mesa: altura e fundo do encaixe
const AFUNDA = 0.6; // quanto o nome entra na peça, para colar bem

/* ---------- memória ---------- */
// A biblioteca guarda cada sólido fora da memória do JavaScript e não apaga sozinha a tempo: sem isto, arrastar um controle por
// alguns minutos derruba o celular. `vigiar` anota tudo o que nasce; `limpar` apaga o que não está na lista do que fica.
let nascidos = new Set();
const anota = (o) => { if (Array.isArray(o)) o.forEach(anota); else if (o && typeof o.delete === 'function') nascidos.add(o); return o; };
export function vigiar(w) {
  if (w.vigiado) return w; w.vigiado = true;
  const amostra = w.Manifold.cube([1, 1, 1]), plana = w.CrossSection.square([1, 1]);
  const pm = Object.getPrototypeOf(amostra), pc = Object.getPrototypeOf(plana);
  // Na versão que usamos, estas duas esquecem de apagar a lista de contornos que criam por dentro.
  const lista = (v, f) => { for (let i = 0; i < v.size(); i++) { const c = v.get(i); f?.(c); c.delete(); } v.delete(); };
  pc.extrude = function (alt) { const v = this._ToPolygons(), m = w._Extrude(v, alt, 0, 0, { x: 1, y: 1 }); lista(v); return m; };
  pc.toPolygons = function () { const o = []; lista(this._ToPolygons(), (c) => { const q = []; for (let j = 0; j < c.size(); j++) { const t = c.get(j); q.push([t.x, t.y]); } o.push(q); }); return o; };
  const poe = (alvo, nomes) => { for (const n of nomes) { const f = alvo[n]; if (typeof f === 'function') alvo[n] = function (...a) { return anota(f.apply(this, a)); }; } };
  const M = ['add', 'subtract', 'intersect', 'translate', 'rotate', 'scale', 'mirror', 'decompose', 'refineToLength', 'trimByPlane', 'slice'];
  poe(pm, M); poe(pc, [...M, 'offset', 'extrude', 'simplify']);
  poe(w.Manifold, ['cube', 'union', 'cylinder']); poe(w.CrossSection, ['square', 'circle']);
  plana.delete(); amostra.delete(); return w;
}
/** Põe na lista de limpeza um sólido criado fora daqui. */
export const guarda = (o) => anota(o);
export function limpar(ficam = []) {
  const f = new Set(ficam.flatMap((r) => (r ? r.objs.flatMap((o) => o.partes.map((p) => p.m).filter(Boolean)) : [])));
  for (const o of nascidos) if (!f.has(o)) { if (!o.isDeleted()) o.delete(); nascidos.delete(o); }
}

/* ---------- fonte ---------- */
const cache = new Map();
function contornos(fonte, letra) {
  const k = fonte.familyName + letra; if (cache.has(k)) return cache.get(k);
  const g = fonte.glyphs[letra], out = []; let atual = null, x = 0, y = 0;
  const t = g && g.o ? g.o.split(' ') : [];
  for (let i = 0; i < t.length;) {
    const c = t[i++];
    if (c === 'm') { atual = []; out.push(atual); x = +t[i++]; y = +t[i++]; atual.push([x, y]); }
    else if (c === 'l') { x = +t[i++]; y = +t[i++]; atual.push([x, y]); }
    else if (c === 'q' || c === 'b') {
      const fx = +t[i++], fy = +t[i++], ax = +t[i++], ay = +t[i++]; let bx = ax, by = ay; if (c === 'b') { bx = +t[i++]; by = +t[i++]; }
      const n = 8;
      for (let s = 1; s <= n; s++) { const p = s / n, q = 1 - p;
        atual.push(c === 'q' ? [q * q * x + 2 * q * p * ax + p * p * fx, q * q * y + 2 * q * p * ay + p * p * fy]
          : [q ** 3 * x + 3 * q * q * p * ax + 3 * q * p * p * bx + p ** 3 * fx, q ** 3 * y + 3 * q * q * p * ay + 3 * q * p * p * by + p ** 3 * fy]); }
      x = fx; y = fy;
    }
  }
  const bons = out.map((c) => c.filter((p, i) => { const a = c[(i + 1) % c.length]; return Math.hypot(a[0] - p[0], a[1] - p[1]) > 0.5; })).filter((c) => c.length > 2);
  cache.set(k, bons); return bons;
}
const caps = {};
const alturaH = (f) => (caps[f.familyName] ??= Math.max(...contornos(f, 'H').flat().map((p) => p[1])));
const grudadas = new Map();
/** Menor caminho entre dois desenhos: [dx, dy, distância] para levar A até B. */
function maisPerto(A, B) {
  let m = [0, 0, Infinity]; const vai = (P, Q, s) => { for (const c of P) for (const [x, y] of c) for (const d of Q) for (let i = 0; i < d.length; i++) { const a = d[i], b = d[(i + 1) % d.length], ux = b[0] - a[0], uy = b[1] - a[1], L = ux * ux + uy * uy || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (y - a[1]) * uy) / L)), dx = a[0] + t * ux - x, dy = a[1] + t * uy - y, q = Math.hypot(dx, dy); if (q < m[2]) m = [dx * s, dy * s, q]; } };
  vai(A, B, 1); vai(B, A, -1); return m;
}
/** Letra com o acento, o pingo ou o ponto encostado nela (22/12/2026, dono): a parte solta desce (ou sobe) até entrar um pouco na letra. */
function grudada(w, fonte, letra) {
  const k = fonte.familyName + letra; if (grudadas.has(k)) return grudadas.get(k);
  const c0 = contornos(fonte, letra); let r = c0;
  // Letra de estêncil (Militar) já é feita de pedaços: nela não mexe, senão perde o desenho.
  const nua = letra.normalize('NFD')[0], estencil = /\p{L}/u.test(nua) && !/[ij]/.test(nua) && anota(new w.CrossSection(contornos(fonte, nua), 'NonZero')).decompose().length > 1;
  if ((letra.normalize('NFD').length > 1 || /[ij!?]/.test(letra)) && c0.length > 1 && !estencil) {
    const ps = anota(new w.CrossSection(c0, 'NonZero')).decompose().sort((a, b) => b.area() - a.area());
    if (ps.length > 1) {
      let tudo = ps[0]; const H = alturaH(fonte), fundo = H * 0.035; // quanto entra na letra: firme, sem perder o desenho
      for (const p of ps.slice(1)) {
        const [dx, dy, dist] = maisPerto(p.toPolygons(), tudo.toPolygons());
        // De preferência reto, para cima ou para baixo. Se assim não encosta logo, vai pelo caminho mais curto.
        const sobe = dy > 0 ? 1 : -1; let m = null;
        for (let i = 1; i <= Math.ceil(dist * 1.5 / (H * 0.01)) + 2; i++) if (p.translate([0, sobe * i * H * 0.01]).intersect(tudo).area() > 0) { m = p.translate([0, sobe * (i * H * 0.01 + fundo)]); break; }
        for (let f = 1.4; f < 5 && (!m || m.intersect(tudo).area() < fundo * fundo * 0.3); f += 0.8) { const e = (dist + fundo * f) / (dist || 1); m = p.translate([dx * e, dy * e]); }
        tudo = tudo.add(m); }
      // Mesmo sentido de giro dos contornos da fonte: misturado, o encontro de duas letras viraria buraco.
      const giro = (cs) => cs.reduce((t, c) => t + c.reduce((s, q, i) => { const n = c[(i + 1) % c.length]; return s + q[0] * n[1] - n[0] * q[1]; }, 0), 0);
      r = tudo.toPolygons(); if (giro(r) * giro(c0) < 0) r = r.map((c) => [...c].reverse());
    }
  }
  grudadas.set(k, r); return r;
}
/** Uma linha de texto centrada em (0,0). h = altura da letra maiúscula. gruda: acento e pingo encostam na letra. */
export function linha(w, fonte, texto, h, espaco, gruda = false) {
  const e = h / alturaH(fonte), polis = [], faltam = []; let x = 0;
  for (const c of texto) {
    const g = fonte.glyphs[c]; if (!g) { if (c.trim() && !faltam.includes(c)) faltam.push(c); continue; }
    for (const p of gruda ? grudada(w, fonte, c) : contornos(fonte, c)) polis.push(p.map(([a, b]) => [a * e + x, b * e]));
    x += g.ha * e + espaco;
  }
  if (!polis.length) return { cs: null, w: 0, h: 0, faltam };
  const cs = anota(new w.CrossSection(polis, 'NonZero')), b = cs.bounds(), W = b.max[0] - b.min[0], H = b.max[1] - b.min[1];
  return { base: -(b.min[1] + b.max[1]) / 2, cs: cs.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2]), w: W, h: H, faltam };
}

/** Tudo o que vai em relevo: as linhas de texto e as imagens, num bloco centrado em (0,0). menor = altura da menor letra.
 *  mais = outras imagens [{ img, alt, pos }], cada uma encostada num lado do que já está montado, na ordem da lista. */
export function bloco(w, fontes, v, texto, img, gruda = false, mais = []) {
  const faltam = [], ls = [{ texto, fonte: v.fonte, letra: v.letra }]; for (const l of v.linhas || []) (l.acima ? ls.unshift(l) : ls.push(l));
  let menor = Infinity, y = 0; const partes = [];
  for (const l of ls) { const t = (l.texto || '').trim(); if (!t) continue; const q = linha(w, fontes[l.fonte] || fontes[v.fonte], t, l.letra, v.espaco, gruda); for (const c of q.faltam) if (!faltam.includes(c)) faltam.push(c);
    if (!q.cs) continue; menor = Math.min(menor, l.letra); partes.push(q.cs.translate([0, y - q.h / 2])); y -= q.h + v.entre; }
  let cs = partes.length ? partes.reduce((a, b) => a.add(b)) : null, txt = cs, lugar = null; const temTexto = !!cs;
  const meio = (c) => { const b = c.bounds(); return { x: (b.min[0] + b.max[0]) / 2, y: (b.min[1] + b.max[1]) / 2, w: b.max[0] - b.min[0], h: b.max[1] - b.min[1] }; };
  if (img) {
    const d = anota(new w.CrossSection(img.polis, 'EvenOdd')).scale([v.imgAlt, v.imgAlt]); lugar = [0, 0];
    if (!cs) cs = d; else { const c = meio(cs); txt = cs.translate([-c.x, -c.y]); lugar = v.imgPos === 'lado' ? [-(c.w + img.prop * v.imgAlt) / 2 - 3, 0] : [0, (c.h + v.imgAlt) / 2 + Math.max(2, v.entre)]; cs = txt.add(d.translate(lugar)); }
  }
  const lugares = mais.map((x) => {
    const d = anota(new w.CrossSection(x.img.polis, 'EvenOdd')).scale([x.alt, x.alt]); if (!cs) { cs = d; return [0, 0]; }
    const c = meio(cs), vao = Math.max(2, v.entre), dx = (c.w + x.img.prop * x.alt) / 2 + vao, dy = (c.h + x.alt) / 2 + vao;
    const p = x.pos === 'esquerda' ? [c.x - dx, c.y] : x.pos === 'direita' ? [c.x + dx, c.y] : [c.x, c.y + (x.pos === 'embaixo' ? -dy : dy)];
    cs = cs.add(d.translate(p)); return p;
  });
  if (!cs) return { cs: null, w: 0, h: 0, faltam, menor, temTexto };
  const c = meio(cs), t = [-c.x, -c.y]; // txt e lugar: onde ficaram o texto e a imagem dentro do bloco, para cada um ter a sua cor
  return { cs: cs.translate(t), w: c.w, h: c.h, faltam, menor, temTexto, txt: txt && txt.translate(t), lugar: lugar && [lugar[0] + t[0], lugar[1] + t[1]], lugares: lugares.map((p) => [p[0] + t[0], p[1] + t[1]]) };
}
/** Tira os furos de dentro: fica só o contorno de fora. */
function semFuros(w, cs) { const f = cs.toPolygons().filter((c) => c.reduce((s, p, i) => { const q = c[(i + 1) % c.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0); return anota(new w.CrossSection(f, 'NonZero')); }
/** Contorno em volta de um desenho, crescendo até virar uma peça só. */
function contorno(cs, folga, junta = null, max = 8) { for (let o = folga; ; o += 0.5) { let c = cs.offset(o, 'Round', 2, 32).simplify(0.02); if (junta) c = junta.add(c); if (c.decompose().length === 1 || o >= folga + max) return c; } }
/** Palavra grande com as letras encostadas: usa o aperto pedido e, onde uma letra não alcança a anterior, puxa só ela até encostar. */
function juntas(w, fonte, t, junta) {
  const e = 100 / alturaH(fonte), faltam = []; let x = 0, tudo = null, solto = false;
  for (const c of t) {
    const g = fonte.glyphs[c]; if (!g) { if (c.trim() && !faltam.includes(c)) faltam.push(c); continue; }
    const ps = grudada(w, fonte, c); if (!ps.length) { x += g.ha * e + junta; solto = true; continue; }
    const l = anota(new w.CrossSection(ps.map((p) => p.map(([a, b]) => [a * e, b * e])), 'NonZero'));
    if (tudo && !solto) { const encosta = (d) => l.translate([x - d, 0]).intersect(tudo).area() > 0;
      if (!encosta(0)) for (let d = 1; d <= 70; d++) if (encosta(d)) { x -= d + 2; break; } }
    const m = l.translate([x, 0]); tudo = tudo ? tudo.add(m) : m; x += g.ha * e + junta; solto = false;
  }
  if (!tudo) return { cs: null, faltam };
  const b = tudo.bounds(), W = b.max[0] - b.min[0], H = b.max[1] - b.min[1];
  return { cs: tudo.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2]), base: -(b.min[1] + b.max[1]) / 2, w: W, h: H, faltam };
}
const guardados = new Map();
/** Maior escala e melhor lugar para um retângulo W × H caber numa área qualquer (losango, estrela, imagem). Com `desenho`, vale o contorno dele, não o retângulo. */
function encaixa(w, area, W, H, chave, desenho = null) {
  const k = [chave, W.toFixed(2), H.toFixed(2)].join('|'); if (guardados.has(k)) return guardados.get(k);
  const b = area.bounds(); let m = { e: 0, x: 0, y: 0 };
  const cabe = (e, x, y) => (desenho ? desenho.scale([e, e]) : w.CrossSection.square([W * e, H * e], true)).translate([x, y]).subtract(area).area() < 0.01;
  for (let j = 1; j < 10; j++) for (let i = 1; i < 10; i++) { const x = b.min[0] + (b.max[0] - b.min[0]) * i / 10, y = b.min[1] + (b.max[1] - b.min[1]) * j / 10;
    if (!cabe(m.e + 0.02, x, y)) continue; let a = m.e + 0.02, c = Math.min(4, (b.max[0] - b.min[0]) / W + 0.1); for (let n = 0; n < 7; n++) { const q = (a + c) / 2; if (cabe(q, x, y)) a = q; else c = q; }
    if (a > m.e) m = { e: a, x, y }; }
  if (guardados.size > 20) guardados.clear(); guardados.set(k, m); return m;
}
/** Furo da argola num lado, com borda de 2,5 mm. fora: o furo fica do lado de fora do contorno (para não comer o desenho). */
function comFuro(w, cs, d, pos, fora) {
  const r = d / 2, dir = pos === 'direita' ? [1, 0] : pos === 'topo' ? [0, 1] : [-1, 0], k = dir[0] ? 0 : 1, s = dir[k], pts = cs.toPolygons().flat(), ext = Math.max(...pts.map((p) => p[k] * s));
  const perto = pts.filter((p) => p[k] * s > ext - 0.05).map((p) => p[1 - k]), meio = (Math.min(...perto) + Math.max(...perto)) / 2, a = (ext + (fora ? r + 0.5 : -(r + 2.6))) * s, c = k ? [meio, a] : [a, meio];
  return { cs: cs.add(anota(new w.CrossSection([circulo(c[0], c[1], r + 2.5, 64)], 'NonZero'))).subtract(anota(new w.CrossSection([circulo(c[0], c[1], r, 48)], 'NonZero'))), zona: anota(new w.CrossSection([circulo(c[0], c[1], r + 3, 32)], 'NonZero')) };
}

/* ---------- formas ---------- */
const arco = (cx, cy, r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });
const circulo = (cx, cy, r, n = 64) => arco(cx, cy, r, 0, TAU, n).slice(0, -1);
function bez(p, n = 28) { const o = []; for (let i = 0; i < p.length - 1; i += 3) { const [a, b, c, d] = p.slice(i, i + 4); for (let s = 0; s < n; s++) { const t = s / n, q = 1 - t; o.push([0, 1].map((k) => q ** 3 * a[k] + 3 * q * q * t * b[k] + 3 * q * t * t * c[k] + t ** 3 * d[k])); } } return o; }
/** Contorno de fora, meia largura, meia altura. */
export function forma(v) {
  const w = v.larg / 2, h = v.alt / 2;
  if (v.forma === 'Círculo') return { c: circulo(0, 0, h * 1.5, 96), w: h * 1.5, h: h * 1.5 };
  if (v.forma === 'Losango') return { c: [[0, -h], [w, 0], [0, h], [-w, 0]], w, h };
  if (v.forma === 'Estrela') { const c = Array.from({ length: 10 }, (_, i) => { const R = i % 2 ? 0.52 : 1, t = Math.PI / 2 + i * Math.PI / 5; return [w * R * Math.cos(t), w * R * Math.sin(t)]; }); return { c, w, h: w }; }
  if (v.forma === 'Coração') { const k = w, q = k * 0.92, p = (a, b) => [a * k, b * q];
    return { c: bez([p(0, -1), p(-.5, -.55), p(-1, -.1), p(-1, .35), p(-1, .8), p(-.72, 1), p(-.48, 1), p(-.24, 1), p(-.06, .86), p(0, .62), p(.06, .86), p(.24, 1), p(.48, 1), p(.72, 1), p(1, .8), p(1, .35), p(1, -.1), p(.5, -.55), p(0, -1)]).reverse(), w: k, h: q }; }
  const m = Math.min(w, h), r = v.forma === 'Pílula' ? m - 0.01 : Math.max(0.2, Math.min(v.canto, m - 0.01)), n = 20, Q = Math.PI / 2;
  return { c: [...arco(w - r, -h + r, r, -Q, 0, n), ...arco(w - r, h - r, r, 0, Q, n), ...arco(-w + r, h - r, r, Q, 2 * Q, n), ...arco(-w + r, -h + r, r, 2 * Q, 3 * Q, n)], w, h };
}

/* ---------- sólidos ---------- */
/** Extrusão com chanfro pequeno embaixo e em cima (tira o pé de elefante e dá acabamento). Se o contorno não aceitar, sai reta. */
export function chanfrado(w, cs, esp, b = 0.4, n = 4) {
  try {
    const den = cs.offset(-b, 'Miter', 2);
    if (den.isEmpty() || den.numContour() !== cs.numContour()) throw 0;
    // Degraus de 0,1 mm: menores que uma camada, viram chanfro na impressão e nunca dão malha aberta.
    // Contorno de imagem vem com milhares de pontos: só nesse caso tira os que não fazem diferença.
    const pilha = [], leve = (c) => (c.numVert() > 600 ? c.simplify(0.01) : c);
    for (let i = 0; i < n; i++) { const o = b * (1 - i / n), z = b * i / n; pilha.push(leve(cs.offset(-o, 'Round', 2, 32)).extrude(esp - 2 * z).translate([0, 0, z])); }
    pilha.push(cs.extrude(esp - 2 * b).translate([0, 0, b]));
    const m = w.Manifold.union(pilha); if (m.isEmpty()) throw 0; return m;
  } catch { return cs.extrude(esp); }
}
const mascs = new Map();
/** Distância de cada ponto da grade até a borda (negativo = fora). Guarda as últimas, porque só mudam com a forma. */
function mascara(chave, polis, pontos) {
  chave += '|' + pontos;
  if (mascs.has(chave)) return mascs.get(chave);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const s = [];
  for (const c of polis) for (let i = 0; i < c.length; i++) { const a = c[i], b = c[(i + 1) % c.length]; if (a[0] === b[0] && a[1] === b[1]) continue; s.push(a[0], a[1], b[0], b[1]); x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); y0 = Math.min(y0, a[1]); y1 = Math.max(y1, a[1]); }
  const p = Math.max(0.3, Math.sqrt((x1 - x0) * (y1 - y0) / pontos)), nx = Math.ceil((x1 - x0) / p) + 1, ny = Math.ceil((y1 - y0) / p) + 1, d = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * p, y = y0 + j * p; let m = 1e9, dentro = false;
    for (let k = 0; k < s.length; k += 4) { const ax = s[k], ay = s[k + 1], bx = s[k + 2], by = s[k + 3], ux = bx - ax, uy = by - ay;
      if ((ay > y) !== (by > y) && x < ax + ux * (y - ay) / uy) dentro = !dentro;
      const t = Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy))), qx = ax + t * ux - x, qy = ay + t * uy - y, q = qx * qx + qy * qy; if (q < m) m = q; }
    d[j * nx + i] = dentro ? Math.sqrt(m) : -1;
  }
  if (mascs.size > 60) mascs.clear();
  const m = { x0, y0, x1, y1, p, nx, ny, d }; mascs.set(chave, m); return m;
}
/** Relevo da textura. solido=false: só a pele, para a prévia. solido=true: bloco fechado, para juntar na peça. */
function relevo(w, chave, cs, z, v, h, solido, pontos) {
  const { x0, y0, x1, y1, p, nx, ny, d } = mascara(chave, cs.toPolygons(), pontos), N = nx * ny, pos = new Float32Array(N * (solido ? 6 : 3)), ix = [];
  for (let j = 0, n = 0; j < ny; j++) for (let i = 0; i < nx; i++, n++) {
    const x = solido ? x0 + i * p : Math.min(x1, x0 + i * p), y = solido ? y0 + j * p : Math.min(y1, y0 + j * p), b = Math.min(1, Math.max(0, (d[n] - 0.6) / 0.8));
    const zz = z - 0.06 + (b ? b * v.texProf * Math.min(1, Math.max(0, h(x / v.texTam, y / v.texTam))) : 0);
    pos.set([x, y, zz], n * 3); if (solido) pos.set([x, y, z - 0.5], (N + n) * 3);
    if (i && j && (solido || (d[n] > 0.1 && d[n - 1] > 0.1 && d[n - nx] > 0.1 && d[n - nx - 1] > 0.1))) {
      const a = n - nx - 1, c = n - nx, e = n, f = n - 1; ix.push(a, c, e, a, e, f); if (solido) ix.push(N + a, N + e, N + c, N + a, N + f, N + e);
    }
  }
  if (!solido) return { pos, ix, liso: true };
  const lado = (a, b) => ix.push(a, N + b, N + a, a, b, N + b);
  for (let i = 1; i < nx; i++) { lado(i, i - 1); lado((ny - 1) * nx + i - 1, (ny - 1) * nx + i); }
  for (let j = 1; j < ny; j++) { lado((j - 1) * nx, j * nx); lado(j * nx + nx - 1, (j - 1) * nx + nx - 1); }
  const bloco = anota(new w.Manifold(new w.Mesh({ numProp: 3, vertProperties: pos, triVerts: new Uint32Array(ix) })));
  return bloco.intersect(cs.offset(-0.05, 'Round', 2, 32).extrude(v.texProf + 2).translate([0, 0, z - 1]));
}

/** O relevo por cor: o texto na cor do nome e, com imagem, cada parte dela na cor escolhida. Partes da mesma cor viram uma peça só. */
function porCor(w, v, l, nome, escala, onde, img, mais = []) {
  const o = [], poe = (cs, cor, rot) => { const hex = cor === 'N' ? v.corN : cor, j = o.find((x) => x.hex === hex); if (j) { j.cs = j.cs.add(cs); if (cor === 'N') Object.assign(j, { cor, rot }); } else o.push({ cs, cor, hex, rot }); };
  if (!img && !mais.length) { poe(nome, 'N', 'Nome'); return o; }
  if (l.txt) poe(l.txt.scale([escala, escala]).translate(onde), 'N', 'Nome');
  const logo = (im, alt, lugar, cor) => im.partes.forEach((p, i) => { const e = alt * escala, c = anota(new w.CrossSection(p.polis, 'EvenOdd')).scale([e, e]).translate([lugar[0] * escala + onde[0], lugar[1] * escala + onde[1]]); if (c.area() > 0.05) poe(c, cor(i) || p.cor || 'N', 'Logo'); });
  if (img) logo(img, v.imgAlt, l.lugar, (i) => v.imgCores && v.imgCores[i]);
  mais.forEach((x, k) => logo(x.img, x.alt, l.lugares[k], () => x.cor));
  return o;
}

/* ---------- chaveiro ---------- */
export const VERSO = 0.4, BORDA_VERSO = 1; // verso: 2 camadas de 0,2; fica a 1 mm da borda, para dentro do chanfro de 0,4
/** Caminho "minha logo vira chaveiro": a mesma peça, sem texto, no contorno da logo. logoTam = lado maior da logo. */
export function comCaminho(v, img) {
  if (v.caminho !== 'logo') return v;
  const p = img ? img.prop : 1;
  return { ...v, texto: '', linhas: [], img: true, imgAlt: v.logoTam / Math.max(1, p), larg: v.logoTam * Math.min(1, p), forma: 'Contorno', imgPos: v.logoForma === 'recorte' ? 'forma' : 'cima' };
}
/** Desenho do verso, rente e espelhado (é lido por baixo), no maior lugar livre da base. Devolve { cs } ou { aviso }. */
function verso(w, fontes, v, corpo, img) {
  const logo = v.verso === 'logo', ls = (v.versoTexto || '').split('\n').map((t) => t.trim()).filter(Boolean).slice(0, 3);
  if (logo ? !img : !ls.length) return { aviso: logo ? 'Envie a logo do verso.' : 'Escreva o texto do verso.' };
  const l = bloco(w, fontes, { fonte: v.versoFonte, letra: v.versoLetra, espaco: 0, entre: 1.5, imgAlt: v.versoAlt, linhas: logo ? [] : ls.slice(1).map((texto) => ({ texto, fonte: v.versoFonte, letra: v.versoLetra })) }, logo ? '' : ls[0], logo ? img : null);
  const avisos = l.faltam.length ? [`Verso: esta letra não tem: ${l.faltam.join(' ')}.`] : []; if (!l.cs) return { avisos };
  const area = corpo.offset(-BORDA_VERSO, 'Round', 2, 24).simplify(0.02), des = l.cs.mirror([1, 0]).simplify(0.02), b = corpo.bounds();
  const q = area.isEmpty() ? { e: 0 } : encaixa(w, area, l.w, l.h, ['verso', corpo.area().toFixed(3), corpo.numVert(), ...b.min, ...b.max, l.cs.area().toFixed(3)].join('|'), des), e = Math.min(1, q.e);
  if (e < 0.05) return { aviso: 'O verso não coube. Aumente o chaveiro.' };
  const cs = des.scale([e, e]).translate([q.x, q.y]), grosso = cs.offset(-0.49, 'Round', 2, 16).offset(0.49, 'Round', 2, 16);
  if (grosso.area() < cs.area() * 0.85) avisos.push(`Verso com traço abaixo de 1 mm: pode falhar. ${logo ? 'Use um desenho mais simples ou maior.' : 'Aumente a letra ou use uma mais grossa.'}`);
  else if (!logo && e < 0.985) avisos.push('O verso diminuiu para caber.');
  return { cs, avisos };
}

/* ---------- modelos ---------- */
/** Monta uma peça. h = função de altura da textura (ou null). modo: 'rapida' (arrastando), 'previa' ou 'final' (partes juntas, prontas para o arquivo).
 *  img = { polis, prop } da pessoa. mais = outras imagens do chaveiro. imgVerso = a do verso. troca = como a cor é trocada: o verso só sai com 'ams'. colar = o nome sai separado, com acento e pingo grudados, e a peça ganha um rebaixo para ele (o rebaixo só no final). */
export function montar(w, fontes, modelo, v, texto, h, modo = 'previa', { img = null, colar = false, arq = null, mais = [], imgVerso = null, troca = 'ams' } = {}) {
  const chav = modelo === 'chaveiro', soLogo = chav && v.caminho === 'logo'; if (!chav) mais = [];
  if (soLogo) { if (!img) return { erros: ['Envie a sua logo: ela vira o chaveiro.'], avisos: [], objs: [] }; v = comCaminho(v, img); texto = ''; mais = []; }
  if (modelo === 'redonda') return redonda(w, fontes, v, texto, h, modo, { img, arq });
  const final = modo === 'final', pontos = modo === 'rapida' ? 9000 : 30000;
  const erros = [], avisos = [], txt = (texto || '').trim(), tx = h ? v.texProf : 0, objs = [], lin = JSON.stringify([v.linhas, v.entre, mais.map((x) => [x.alt, x.pos, x.img.prop, x.img.polis.length, x.img.polis[0][0]])]);
  const topo = v.esp + tx; let corpo2d, texChave, tex2d, nome, tab = null, escala = 1, onde = [0, 0];
  const usaImg = img && v.img && (modelo === 'chaveiro' || modelo === 'placa'), formaImg = usaImg && v.imgPos === 'forma' && modelo === 'chaveiro';
  const l = bloco(w, fontes, v, txt, usaImg && !formaImg ? img : null, colar, mais);
  if (l.faltam.length) avisos.push(`Esta letra não tem: ${l.faltam.join(' ')}. Tire ou escolha outra letra.`);
  if (!l.cs && !soLogo) avisos.push(modelo === 'palavra' ? 'Sem frase: sai só a palavra.' : 'Sem texto: a peça sai sem nome.');
  if (modelo === 'letra') {
    const ini = [...txt].find((c) => fontes.Montserrat.glyphs[c.toUpperCase()] && c.trim());
    if (!ini) return { erros: ['Digite um nome: a peça é a primeira letra dele.'], avisos: [], objs };
    const L = linha(w, fontes.Montserrat, ini.toUpperCase(), v.alt, 0, true); corpo2d = L.cs;
    nome = l.cs && l.cs.translate([0, -v.alt * 0.1]);
    // Contorno da cor da peça atrás do nome, até a mesa: nada fica no ar e nenhuma letra sai solta. Cresce até virar uma peça só.
    if (nome) corpo2d = contorno(nome, v.borda, L.cs, 6);
    tex2d = corpo2d; texChave = ['L', ini, v.alt, txt, v.fonte, v.letra, v.espaco, v.borda, lin].join('|');
  } else if (modelo === 'palavra') {
    const pal = (v.palavra || '').trim(), P = pal ? juntas(w, fontes[v.palFonte], pal, v.junta) : { cs: null, faltam: [] };
    if (!P.cs) return { erros: ['Digite a palavra grande.'], avisos: [], objs };
    if (P.faltam.length) avisos.push(`A letra da palavra não tem: ${P.faltam.join(' ')}.`);
    const e = v.larg / P.w, chao = P.base * e; corpo2d = P.cs.scale([e, e]);
    const acima = (c) => (v.baseReta ? c.intersect(w.CrossSection.square([2000, 2000]).translate([-1000, chao])) : c);
    corpo2d = acima(corpo2d);
    if (l.cs) { nome = l.cs.rotate(v.giro).translate([v.dx, v.dy]);
      // Fundo da cor da palavra atrás da frase: apoia o que passa por um vazio e prende tudo numa peça só.
      const c = nome.offset(v.borda, 'Round', 2, 32); corpo2d = corpo2d.add(acima(c));
      if (v.baseReta && nome.bounds().min[1] < chao - 0.05) avisos.push('A frase passa da base: a peça não fica em pé. Suba a frase.'); }
    // Sobrou parte solta (duas palavras com espaço, ou letra que só encostava embaixo do corte)? Uma tira baixa no pé liga as vizinhas.
    if (v.baseReta) { const c = corpo2d.decompose().map((q) => q.bounds()).sort((a, b) => a.min[0] - b.min[0]), H = corpo2d.bounds().max[1] - chao, meio = (b) => (b.min[0] + b.max[0]) / 2;
      for (let i = 1; i < c.length; i++) { const x0 = meio(c[i - 1]), x1 = meio(c[i]); corpo2d = corpo2d.add(w.CrossSection.square([Math.abs(x1 - x0) + 0.1, Math.max(3, H * 0.07)]).translate([Math.min(x0, x1), chao])); } }
    const alt = corpo2d.bounds(); if (alt.max[1] - alt.min[1] < 10) avisos.push('A palavra ficou baixa. Aumente a largura.');
    tex2d = corpo2d; texChave = ['W', pal, v.palFonte, v.larg, v.junta, v.baseReta, txt, v.fonte, v.letra, v.espaco, v.borda, v.giro, v.dx, v.dy, lin].join('|');
  } else if (v.forma === 'Contorno' || formaImg) {
    // Contorno: a peça acompanha o nome e a imagem. Formato da imagem: a peça é a silhueta, com o nome em cima.
    if (formaImg) { const e = v.larg / img.prop; corpo2d = contorno(semFuros(w, anota(new w.CrossSection(img.polis, 'EvenOdd')).scale([e, e])).simplify(0.03), 0.01); corpo2d = semFuros(w, corpo2d); }
    else { if (!l.cs) return { erros: ['Escreva um nome ou envie uma imagem: a peça acompanha o contorno deles.'], avisos: [], objs }; nome = l.cs; corpo2d = semFuros(w, contorno(l.cs, v.margem)); }
    let area = corpo2d;
    if (modelo === 'chaveiro' && v.furo) { const f = comFuro(w, corpo2d, v.furoD, v.furoPos === 'auto' ? (formaImg ? 'topo' : 'esquerda') : v.furoPos, !formaImg); corpo2d = f.cs; area = area.subtract(f.zona); }
    texChave = ['C', formaImg ? JSON.stringify(img.polis).length + '|' + img.prop : '', v.larg, txt, v.fonte, v.letra, v.espaco, v.margem, v.furo, v.furoD, v.furoPos, v.img, v.imgAlt, v.imgPos, usaImg ? JSON.stringify(img.polis).length + '|' + img.prop : 0, lin].join('|');
    if (formaImg && l.cs) { const q = encaixa(w, area.offset(-1.5, 'Round', 2, 16), l.w, l.h, texChave); if (q.e < 0.05) return { erros: ['O nome não cabe nessa imagem. Aumente a largura ou tire o nome.'], avisos, objs }; escala = Math.min(1, q.e); nome = l.cs.scale([escala, escala]).translate([q.x, q.y]); }
    tex2d = corpo2d;
  } else {
    const F = forma(v), solta = v.forma === 'Losango' || v.forma === 'Estrela'; let cs = anota(new w.CrossSection([F.c], 'NonZero')), cx = 0, cy = 0, util = F.w * 2 - 6, maxH = F.h * 2 - 4, zona = null;
    if (modelo === 'chaveiro' && v.furo) {
      const r = v.furoD / 2, pos = v.furoPos === 'auto' ? (v.forma === 'Círculo' || solta ? 'topo' : 'esquerda') : v.furoPos;
      // No coração, "em cima" (e o automático) é no lóbulo esquerdo: no meio fica a fenda.
      if (v.forma === 'Coração' && (v.furoPos === 'auto' || pos === 'topo')) cs = cs.subtract(anota(new w.CrossSection([circulo(-F.w * 0.48, F.h - r - 3, r, 48)], 'NonZero')));
      else { const f = comFuro(w, cs, v.furoD, pos, false); cs = f.cs; zona = f.zona; }
      if (v.forma === 'Retângulo' || v.forma === 'Pílula') { const g = v.furoD + 2.5; if (pos === 'topo') { maxH = F.h * 2 - g - 4.5; cy = -g / 2; } else { util = F.w * 2 - g - 5; cx = (pos === 'esquerda' ? 1 : -1) * g / 2; } }
    }
    if (v.forma === 'Coração') { util = F.w * 1.45; maxH = F.h * 0.8; cy = F.h * 0.12; } if (v.forma === 'Círculo') { util = F.w * 1.6; maxH = F.h * 0.9; }
    texChave = [modelo, v.forma, v.larg, v.alt, v.canto, v.furo, v.furoD, v.furoPos].join('|');
    if (l.cs) { let e = Math.min(1, util / l.w, maxH / l.h);
      if (solta) { let area = anota(new w.CrossSection([F.c], 'NonZero')).offset(-1.5, 'Round', 2, 16); if (zona) area = area.subtract(zona); const q = encaixa(w, area, l.w, l.h, texChave); e = Math.min(1, q.e); cx = q.x; cy = q.y; }
      if (!(e > 0.05)) return { erros: ['A peça é pequena demais para o nome. Aumente a largura ou a altura.'], avisos, objs };
      // Canto arredondado pode comer a ponta de um bloco alto: aperta até ficar tudo a 1 mm da borda.
      const dentro = cs.offset(-1, 'Round', 2, 16); for (let n = 0; ; n++) { nome = l.cs.scale([e, e]).translate([cx, cy]); if (n > 24 || nome.subtract(dentro).area() < 0.01) break; e *= 0.96; }
      escala = e; onde = [cx, cy]; }
    corpo2d = tex2d = cs;
    if (modelo === 'placa') {
      const plano = v.forma === 'Pílula' ? v.larg - v.alt : v.larg - 2 * Math.min(v.canto, v.alt / 2), tw = Math.min(v.larg * 0.6, plano - 2);
      if (tw < 20) return { erros: ['Placa estreita demais para o pé. Aumente a largura ou diminua os cantos.'], avisos, objs };
      tab = { w: tw }; corpo2d = cs.add(w.CrossSection.square([tw, PE_ENCAIXE + 2]).translate([-tw / 2, -v.alt / 2 - PE_ENCAIXE]));
    }
  }
  if (escala < 0.985) avisos.push('letra diminuiu para caber');
  const soltas = corpo2d.decompose().length; if (soltas > 1) avisos.push(modelo === 'palavra' ? `A peça sai em ${soltas} partes soltas. Ligue a "Base reta" para uma tira no pé juntar tudo, ou use uma palavra só.` : `A peça sai em ${soltas} partes soltas. Aumente a letra do nome ou diminua a inicial.`);
  const letraFinal = l.temTexto ? l.menor * escala : 0;
  if (nome) {
    if (l.temTexto && letraFinal < 4.95) avisos.push(`A letra ficou com ${letraFinal.toFixed(1).replace('.', ',')} mm. Abaixo de 5 mm costuma sair ruim.`);
    else if (nome.offset(-0.2, 'Round', 2, 16).offset(0.2, 'Round', 2, 16).area() < nome.area() * 0.85) avisos.push((usaImg && !formaImg) || mais.length ? 'Há traços finos demais para bico de 0,4 mm. Aumente a imagem ou a letra.' : 'Os traços da letra estão finos para bico de 0,4 mm. Aumente a letra ou use uma mais grossa.');
  }
  if (h && v.texTam < 3) avisos.push('Desenho da textura abaixo de 3 mm pode sumir na impressão.');
  const partes = [];
  const base = modelo === 'letra' || modelo === 'palavra' ? corpo2d.extrude(v.esp) : chanfrado(w, corpo2d, v.esp, 0.4, modo === 'rapida' ? 1 : 4);
  if (!final) { partes.push({ nome: 'Peça', cor: 'P', m: base }); if (h) partes.push({ nome: 'Textura', cor: 'P', pele: relevo(w, texChave, tex2d, v.esp, v, h, false, pontos) }); }
  else partes.push({ nome: 'Peça', cor: 'P', m: h ? base.add(relevo(w, texChave, tex2d, v.esp, v, h, true, pontos)) : base });
  const relevos = nome ? porCor(w, v, l, nome, escala, onde, usaImg && !formaImg && img.partes ? img : null, mais) : [];
  if (nome && final && colar) {
    const fundo = Math.min(1.2, v.esp / 2), zf = v.esp - fundo;
    partes[0].m = partes[0].m.subtract(nome.offset(v.folga, 'Round', 2, 16).extrude(fundo + tx + 1).translate([0, 0, zf]));
    for (const q of relevos) objs.push({ id: 'nome', nome: `${txt || 'Imagem'} (${q.rot.toLowerCase()})`, partes: [{ nome: q.rot, cor: q.cor, hex: q.hex, m: q.cs.extrude(fundo + tx + v.relevo) }] });
    const n = nome.decompose().length; if (n > 1) avisos.push(`O nome para colar sai em ${n} pedaços. Letra cursiva sai inteira.`);
  } else {
    // Chaveiro liso com troca automática: o relevo começa em cima da base. Afundado, teria duas cores em mais 3 camadas, com o dobro de trocas (medido no fatiador, 02/01/2027).
    const fundo = chav && !h && troca === 'ams' ? 0 : AFUNDA;
    for (const q of relevos) partes.push({ nome: q.rot, cor: q.cor, hex: q.hex, m: q.cs.extrude(fundo + tx + v.relevo).translate([0, 0, v.esp - fundo]) });
  }
  // Verso rente: o lugar dele sai da base e entra a mesma forma na outra cor, nas primeiras camadas. Nada imprime no ar.
  if (chav && v.verso && v.verso !== 'nada') {
    if (troca !== 'ams') avisos.unshift('O verso não sai: ele precisa da troca automática de cor (AMS, ACE).');
    else { const q = verso(w, fontes, v, corpo2d, imgVerso); avisos.unshift(...(q.aviso ? [q.aviso] : q.avisos));
      if (q.cs) { partes[0].m = partes[0].m.subtract(q.cs.extrude(VERSO + 1).translate([0, 0, -1])); partes.push({ nome: 'Verso', cor: 'N', hex: v.corN, m: q.cs.extrude(VERSO) }); } }
  }
  objs.unshift({ id: 'peca', nome: [txt, ...(v.linhas || []).map((x) => x.texto)].filter(Boolean).join(' ') || (soLogo ? 'Chaveiro' : 'Sem nome'), partes });
  if (modelo === 'placa') {
    const pw = tab.w + 14, pd = Math.max(30, v.alt * 0.6), g = v.folga;
    const ret = { larg: pw, alt: pd, forma: 'Retângulo', canto: 4 };
    const pe = chanfrado(w, anota(new w.CrossSection([forma(ret).c], 'NonZero')), PE_ALTURA).subtract(w.Manifold.cube([tab.w + 2 * g, v.esp + 2 * g, PE_ENCAIXE + 1]).translate([-(tab.w / 2 + g), -(v.esp / 2 + g), PE_ALTURA - PE_ENCAIXE - 0.2]));
    objs.push({ id: 'pe', nome: 'Pé', partes: [{ nome: 'Pé', cor: 'P', m: pe }] });
  }
  return { erros, avisos, objs, planoNome: topo, letraFinal, fora: () => semFuros(w, corpo2d).toPolygons(), grosso: topo + (nome ? v.relevo : 0) };
}
/* ---------- caixas ---------- */
const PE_CAIXA = 2.5, PLUGUE = 4; // quanto a base entra na caixa de baixo; quanto a tampa entra na boca
/** Medidas de dentro. Por peça: o tamanho dela e quantas vão empilhadas, com 1 mm de sobra de cada lado. */
export function medidasCaixa(v, peca) {
  if (v.formaC === 'Chaveiro' && peca) { const p = peca.fora.flat(), x = p.map((q) => q[0]), y = p.map((q) => q[1]); return { larg: Math.max(...x) - Math.min(...x) + 2 * v.sobra, prof: Math.max(...y) - Math.min(...y) + 2 * v.sobra, alt: peca.grosso * v.itN + 1 }; }
  if (!v.porPeca) return { larg: v.larg, prof: v.formaC === 'Retângulo' ? v.prof : v.larg, alt: v.altI };
  const alt = v.itE * v.itN + 1; if (v.formaC === 'Retângulo') return { larg: v.itL + 2, prof: v.itA + 2, alt };
  const d = Math.hypot(v.itL, v.itA) + 2; return { larg: d, prof: d, alt };
}
/** Contorno de dentro. Em polígono, a medida é a do maior círculo que cabe: o que mede isso entra sempre. */
function dentroCaixa(w, v, m, peca) {
  if (v.formaC === 'Chaveiro') return semFuros(w, anota(new w.CrossSection(peca.fora, 'NonZero')).offset(v.sobra, 'Round', 2, 32)).simplify(0.02);
  if (v.formaC === 'Retângulo') return anota(new w.CrossSection([forma({ forma: 'Retângulo', larg: m.larg, alt: m.prof, canto: v.cantoC }).c], 'NonZero'));
  const n = v.formaC === 'Círculo' ? 120 : v.formaC === 'Hexágono' ? 6 : Math.round(v.lados), R = m.larg / 2 / Math.cos(Math.PI / n), t0 = -Math.PI / 2 + Math.PI / n;
  const cs = anota(new w.CrossSection([Array.from({ length: n }, (_, i) => [R * Math.cos(t0 + i * TAU / n), R * Math.sin(t0 + i * TAU / n)])], 'NonZero')), c = Math.min(v.cantoC, m.larg * 0.3);
  return n > 60 || c < 0.3 ? cs : cs.offset(-c, 'Miter', 4).offset(c, 'Round', 2, 48);
}
/** Textura em volta da parede: um anel fechado, com o desenho repetindo um número inteiro de vezes para emendar atrás. */
function cinta(w, cs, z0, z1, v, h, pontos) {
  const c = cs.toPolygons()[0], per = c.reduce((s, p, i) => s + Math.hypot(p[0] - c[(i + 1) % c.length][0], p[1] - c[(i + 1) % c.length][1]), 0), alt = z1 - z0;
  const passo = Math.max(0.4, Math.sqrt(per * alt / pontos)), nu = Math.round(per / passo), nz = Math.max(3, Math.round(alt / passo)), reps = Math.max(2, Math.round(per / v.texTam / 2) * 2);
  const P = []; { let i = 0, acum = 0, L = 0; const tam = (k) => Math.hypot(c[(k + 1) % c.length][0] - c[k][0], c[(k + 1) % c.length][1] - c[k][1]); L = tam(0); for (let u = 0; u < nu; u++) { const s = per * u / nu; while (acum + L < s && i < c.length - 1) { acum += L; i++; L = tam(i); } const f = L ? (s - acum) / L : 0, a = c[i], b = c[(i + 1) % c.length]; P.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); } }
  const N = P.map((_, i) => { const a = P[(i + nu - 1) % nu], b = P[(i + 1) % nu], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
  return anel(w, nu, nz, reps, z0, z1, v, h, (i, z, d) => [P[i][0] + N[i][0] * (d ?? -0.6), P[i][1] + N[i][1] * (d ?? -0.6)]);
}
/** Malha do anel texturizado. fora(i, z, d): ponto i da volta, na altura z, d mm para fora; d nulo = o lado de dentro. */
function anel(w, nu, nz, reps, z0, z1, v, h, fora) {
  const alt = z1 - z0, n = nu * (nz + 1), pos = new Float32Array(n * 6), ix = [];
  for (let j = 0, k = 0; j <= nz; j++) for (let i = 0; i < nu; i++, k++) {
    const z = z0 + alt * j / nz, x = reps * i / nu, y = z / v.texTam, borda = Math.min(1, Math.min(z - z0, z1 - z) / 0.8);
    let q = h(x, y); if (x > reps - 1) q += (h(x - reps, y) - q) * (x - reps + 1); // última repetição se mistura com a primeira
    pos.set([...fora(i, z, -0.05 + borda * v.texProf * Math.min(1, Math.max(0, q))), z], k * 3); pos.set([...fora(i, z, null), z], (n + k) * 3);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nu; i++) { const a = j * nu + i, b = j * nu + (i + 1) % nu, e = a + nu, f = b + nu; ix.push(a, b, f, a, f, e, n + a, n + f, n + b, n + a, n + e, n + f); }
  for (let i = 0; i < nu; i++) { const a = i, b = (i + 1) % nu, T = nz * nu; ix.push(a, n + b, b, a, n + a, n + b, T + a, T + b, n + T + b, T + a, n + T + b, n + T + a); }
  return anota(new w.Manifold(new w.Mesh({ numProp: 3, vertProperties: pos, triVerts: new Uint32Array(ix) })));
}
/** Caixa e tampa, na posição de imprimir. peca = { fora, grosso } do chaveiro, para a embalagem no formato dele. */
export function caixote(w, v, h, modo = 'previa', peca = null, { fontes = null, img = null } = {}) {
  const avisos = [], m = medidasCaixa(v, peca), passos = modo === 'rapida' ? 3 : 8, pontos = modo === 'rapida' ? 7000 : modo === 'final' ? 120000 : 26000;
  if (v.formaC === 'Chaveiro' && !peca) return { erros: ['Monte o chaveiro primeiro: a embalagem usa o contorno dele.'], avisos, objs: [] };
  if (Math.min(m.larg, m.prof) < 8 || m.alt < 3) return { erros: ['A caixa ficou pequena demais. Aumente as medidas.'], avisos, objs: [] };
  const I = dentroCaixa(w, v, m, peca), O = I.offset(v.parede, 'Round', 2, 48), emp = v.empilha, rampa = v.parede + v.folga, piso = emp ? Math.max(v.fundo, PE_CAIXA + rampa) : v.fundo;
  const H = piso + m.alt + Math.max(emp ? PE_CAIXA : 0, v.tampa ? PLUGUE : 0), pilha = [], sobe = (cs, z) => pilha.push(cs.extrude(H - z).translate([0, 0, z]));
  if (emp) { const F = I.offset(-v.folga, 'Round', 2, 48); if (F.isEmpty()) return { erros: ['A caixa é estreita demais para empilhar.'], avisos, objs: [] };
    sobe(F, 0); for (let i = 1; i < passos; i++) sobe(F.offset(rampa * i / passos, 'Round', 2, 48), PE_CAIXA + rampa * i / passos); sobe(O, PE_CAIXA + rampa); }
  else { for (let i = 0; i < 4; i++) sobe(O.offset(-0.4 * (1 - i / 4), 'Round', 2, 48), 0.1 * i); sobe(O, 0.4); }
  let corpo = w.Manifold.union(pilha);
  if (h && v.formaC !== 'Chaveiro') { const z0 = (emp ? PE_CAIXA + rampa : 0.4) + 0.6, z1 = H - 1; if (z1 - z0 > 4) corpo = corpo.add(cinta(w, O, z0, z1, v, h, pontos)); }
  corpo = corpo.subtract(I.extrude(H).translate([0, 0, piso]));
  const objs = [{ id: 'caixa', nome: 'Caixa', partes: [{ nome: 'Caixa', cor: 'P', m: corpo }] }];
  if (v.tampa) { // Sai de cabeça para baixo; por isso o contorno vai espelhado, para encaixar depois de virar.
    const o = O.mirror([0, 1]), e = I.offset(-v.folga, 'Round', 2, 48).mirror([0, 1]), miolo = e.offset(-1.6, 'Round', 2, 48);
    let tampa = chanfrado(w, o, 2, 0.4, modo === 'rapida' ? 1 : 4).add((miolo.isEmpty() ? e : e.subtract(miolo)).extrude(PLUGUE + 0.5).translate([0, 0, 1.5])); const partes = [];
    // Logo ou nome na tampa: ela imprime com a face de fora na mesa, então o desenho entra nas primeiras camadas, rente e liso.
    // Vai espelhado aqui porque a tampa também está: virada e fechada, lê certo.
    const usaImg = img && v.img, texto = (v.texto || '').trim(), l = fontes && (texto || usaImg) ? bloco(w, fontes, v, texto, usaImg ? img : null) : null;
    if (l && l.faltam.length) avisos.push(`Esta letra não tem: ${l.faltam.join(' ')}. Tire ou escolha outra letra.`);
    if (l && l.cs) {
      const area = O.offset(-2, 'Round', 2, 24), q = area.isEmpty() ? { e: 0 } : encaixa(w, area, l.w, l.h, 'tampa' + JSON.stringify([v.formaC, m, v.lados, v.cantoC, v.parede, v.formaC === 'Chaveiro' ? peca.fora.flat().slice(0, 40) : 0])), e = Math.min(1, q.e);
      if (e < 0.05) avisos.push('O logo não cabe na tampa. Diminua ou use uma caixa maior.');
      else {
        const nome = l.cs.scale([e, e]).translate([q.x, q.y]), fundo = 0.6; if (e < 0.985) avisos.push('letra diminuiu para caber');
        if (nome.offset(-0.2, 'Round', 2, 16).offset(0.2, 'Round', 2, 16).area() < nome.area() * 0.85) avisos.push('Há traços finos demais para bico de 0,4 mm. Aumente o logo ou a letra.');
        tampa = tampa.subtract(nome.mirror([0, 1]).extrude(fundo + 0.5).translate([0, 0, -0.5]));
        if (v.marca === 'cor') for (const c of porCor(w, v, l, nome, e, [q.x, q.y], usaImg && img.partes ? img : null)) partes.push({ nome: c.rot, cor: c.cor, hex: c.hex, m: c.cs.mirror([0, 1]).extrude(fundo) });
      } }
    objs.push({ id: 'tampa', nome: 'Tampa', partes: [{ nome: 'Tampa', cor: 'P', m: tampa }, ...partes] }); }
  if (v.parede < 0.8) avisos.push('Parede abaixo de 0,8 mm é uma linha só: quebra fácil.');
  if (emp && v.tampa) avisos.push('Com a tampa fechada, a caixa de cima apoia sem encaixar.');
  if (h && v.texTam < 3) avisos.push('Desenho da textura abaixo de 3 mm pode sumir na impressão.');
  const bo = O.bounds(); return { erros: [], avisos, objs, dentro: m, fora: [bo.max[0] - bo.min[0], bo.max[1] - bo.min[1], H], passo: H - PE_CAIXA - v.folga, plugue: PLUGUE };
}

/* ---------- peça redonda ---------- */
/** Gira um desenho de meia peça em volta do eixo: linha de [raio, altura], do centro embaixo até o centro em cima. */
function torno(w, linhaR, n = 180) {
  const m = linhaR.slice(1, -1), k = m.length, pos = [], ix = [];
  for (const [R, z] of m) for (let i = 0; i < n; i++) pos.push(R * Math.cos(TAU * i / n), R * Math.sin(TAU * i / n), z);
  const A = k * n, B = A + 1; pos.push(0, 0, linhaR[0][1], 0, 0, linhaR[k + 1][1]);
  for (let i = 0; i < n; i++) { const g = (i + 1) % n; ix.push(A, g, i, B, (k - 1) * n + i, (k - 1) * n + g); for (let j = 0; j < k - 1; j++) { const a = j * n + i, b = j * n + g; ix.push(a, b, b + n, a, b + n, a + n); } }
  return anota(new w.Manifold(new w.Mesh({ numProp: 3, vertProperties: new Float32Array(pos), triVerts: new Uint32Array(ix) })));
}
/** Base maciça ou pote feitos no app. Devolve as mesmas medidas que a peça da pessoa (peca.js). */
function pronta(w, v) {
  const H = v.altP, a = v.diam / 2, b = v.diamT / 2, c = Math.min(0.6, H / 5), ang = (z) => a + (b - a) * z / H;
  const pts = [[0, 0], [ang(0) - c, 0], [ang(c), c], [ang(H - c), H - c], [ang(H) - c, H]];
  if (v.peca === 'Pote') { const zf = Math.min(v.fundo, H - 1), i0 = ang(zf) - v.parede, i1 = ang(H) - v.parede; if (Math.min(i0, i1) < 2 || v.parede < c + 0.2 && i1 >= ang(H) - c) return { erro: 'A parede não cabe nesse diâmetro. Diminua a parede ou aumente a peça.' }; pts.push([i1, H], [i0, zf], [0, zf]); }
  else if (v.encD > 0 && v.encP > 0) { const r = v.encD / 2, f = H - Math.min(v.encP, H - 1); if (r > ang(H) - c - 1.2 || r > ang(f) - 1.2) return { erro: 'O encaixe é largo demais para essa base. Diminua o encaixe ou aumente a base.' }; pts.push([r, H], [r, f], [0, f]); }
  else pts.push([0, H]);
  const z = [[c, H - c]]; return { m: torno(w, pts), H, rMax: Math.max(a, b), larg: 2 * Math.max(a, b), prof: 2 * Math.max(a, b), pico: ang, fundo: ang, zonas: z, melhor: z[0] };
}
/** Dobra um desenho plano em volta da peça: x vira volta, y vira altura. tras e frente: raio em cada altura. */
function dobra(w, cs, R, tras, frente) {
  const g = cs.simplify(0.005).extrude(1).refineToLength(0.9).getMesh(), n = g.numProp, N = g.numVert, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const z = g.vertProperties[i * n + 1], t = g.vertProperties[i * n + 2], a = g.vertProperties[i * n] / R, q = tras(z), r = q + (frente(z) - q) * t; pos.set([r * Math.sin(a), -r * Math.cos(a), z], i * 3); }
  return anota(new w.Manifold(new w.Mesh({ numProp: 3, vertProperties: pos, triVerts: g.triVerts })));
}
/** Nome, logo e textura em volta de uma peça redonda. arq: a peça da pessoa já medida, com o sólido em m (ver peca.js). */
function redonda(w, fontes, v, texto, h, modo, { img, arq }) {
  const avisos = [], txt = (texto || '').trim(), final = modo === 'final';
  if (v.peca === 'Arquivo' && !arq) return { erros: ['Envie a sua peça em .stl ou .3mf.'], avisos, objs: [] };
  const B = v.peca === 'Arquivo' ? arq : pronta(w, v); if (B.erro) return { erros: [B.erro], avisos, objs: [] };
  const Z = B.melhor, crua = !!B.crua, partes = []; let corpo = B.m, tz = null;
  if (!Z) avisos.push('Não achei uma parte redonda nessa peça. Toque em "Tombar" até ela ficar em pé, ou em "Girar" para mudar a frente.');
  else if (h && B.soFrente) avisos.push('A peça tem uma parte para fora, como uma alça: vai o nome, mas a textura não.');
  else if (h) { const [a, b] = B.texZona || [Z[0] + v.lisa, Z[1] - v.lisa]; if (b - a < 3) avisos.push('Não sobrou altura para a textura. Diminua a borda lisa.'); else tz = [a, b]; }
  if (tz) {
    const R = B.pico((tz[0] + tz[1]) / 2), per = TAU * R, alt = tz[1] - tz[0], pontos = modo === 'rapida' ? 7000 : final ? 120000 : 26000, passo = Math.max(0.4, Math.sqrt(per * alt / pontos)), nu = Math.round(per / passo), nz = Math.max(3, Math.round(alt / passo)), reps = Math.max(2, Math.round(per / v.texTam));
    // Começa atrás, para a emenda ficar do lado contrário ao nome.
    const an = anel(w, nu, nz, reps, tz[0], tz[1], v, h, (i, z, d) => { const t = Math.PI / 2 + TAU * i / nu, r = d === null ? Math.max(0.5, B.fundo(z) - 0.6) : B.pico(z) + d; return [r * Math.cos(t), r * Math.sin(t)]; });
    if (crua) partes.push({ nome: 'Textura', cor: 'P', m: an }); else corpo = corpo.add(an);
    if (v.texTam < 3) avisos.push('Desenho da textura abaixo de 3 mm pode sumir na impressão.');
  }
  partes.unshift({ nome: 'Peça', cor: 'P', costura: true, m: corpo });
  const usaImg = img && v.img, l = bloco(w, fontes, v, txt, usaImg ? img : null); let letraFinal = 0;
  if (l.faltam.length) avisos.push(`Esta letra não tem: ${l.faltam.join(' ')}. Tire ou escolha outra letra.`);
  if (!l.cs) avisos.push('Sem texto: a peça sai sem nome.');
  else if (Z) {
    const meio = B.centro ?? (Z[0] + Z[1]) / 2, zc = Math.max(1, Math.min(B.H - 1, meio + v.dy)), T = B.zonas.find((q) => zc >= q[0] - 0.3 && zc <= q[1] + 0.3);
    if (!T) avisos.push('Nessa altura a peça não é redonda ou tem um degrau. Suba ou desça o nome.');
    const [a, b] = T || [0.3, B.H - 0.3], livre = 2 * Math.min(zc - a, b - zc) - 0.6, R = B.pico(zc), arco = R * v.volta * Math.PI / 180, e = Math.min(1, arco / l.w, livre / l.h);
    if (!(e > 0.05)) return { erros: ['O nome não cabe nessa altura. Use uma peça mais alta ou mude o lugar do nome.'], avisos, objs: [] };
    if (e < 0.985) avisos.push('letra diminuiu para caber'); letraFinal = l.temTexto ? l.menor * e : 0;
    const nome = l.cs.scale([e, e]).translate([0, zc]);
    if (l.temTexto && letraFinal < 4.95) avisos.push(`A letra ficou com ${letraFinal.toFixed(1).replace('.', ',')} mm. Abaixo de 5 mm costuma sair ruim.`);
    else if (nome.offset(-0.2, 'Round', 2, 16).offset(0.2, 'Round', 2, 16).area() < nome.area() * 0.85) avisos.push('Há traços finos demais para bico de 0,4 mm. Aumente a letra ou use uma mais grossa.');
    const sobe = tz && zc + l.h * e / 2 > tz[0] && zc - l.h * e / 2 < tz[1] ? v.texProf : 0;
    for (const q of porCor(w, v, l, nome, e, [0, zc], usaImg && img.partes ? img : null)) partes.push({ nome: q.rot, cor: q.cor, hex: q.hex, m: dobra(w, q.cs, R, (z) => Math.max(0.5, B.fundo(z) - 0.8), (z) => B.pico(z) + sobe + v.relevo) });
  }
  const objs = [{ id: 'peca', nome: [txt, ...(v.linhas || []).map((x) => x.texto)].filter(Boolean).join(' ') || 'Peça redonda', partes }];
  return { erros: [], avisos, objs, planoNome: 0, letraFinal, crua, redonda: { larg: B.larg, prof: B.prof, H: B.H } };
}

/* ---------- ajustar peça ---------- */
const mm = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
/** Aplica os ajustes em ordem, cada um sobre o resultado do anterior, sempre com a peça apoiada na mesa.
 *  marcas: para cada ajuste, as alturas dele já no lugar em que ficaram na peça pronta. Ajuste que não dá é pulado, com aviso. */
export function ajustar(w, peca, passos) {
  const avisos = [], marcas = []; let m = peca;
  passos.forEach((p, i) => {
    const b = m.boundingBox(), H = b.max[2], n = `Ajuste ${i + 1}`, dentro = (z) => z > 0.05 && z < H - 0.05; let novo = null, minhas = [], leva = (z) => z;
    if (p.t === 'cortar') { if (!dentro(p.z)) return void (avisos.push(`${n}: o corte precisa ficar entre 0 e ${mm(H)} mm.`), marcas.push([]));
      if (p.lado === 'cima') { novo = m.trimByPlane([0, 0, 1], p.z); minhas = [0]; leva = (z) => z - p.z; } else { novo = m.trimByPlane([0, 0, -1], -p.z); minhas = [p.z]; } }
    else if (p.t === 'esticar') { if (!dentro(p.z)) return void (avisos.push(`${n}: a altura precisa ficar entre 0 e ${mm(H)} mm.`), marcas.push([]));
      if (p.mais > 0) novo = w.Manifold.union([m.trimByPlane([0, 0, -1], -p.z), m.slice(p.z).extrude(p.mais + 0.02).translate([0, 0, p.z - 0.01]), m.trimByPlane([0, 0, 1], p.z).translate([0, 0, p.mais])]);
      minhas = [p.z, p.z + p.mais]; leva = (z) => (z > p.z ? z + p.mais : z); }
    else if (p.t === 'cilindro') { const a = Math.min(p.z1, p.z2), c = Math.min(H, Math.max(p.z1, p.z2)); if (!(c - a > 0.1)) return void (avisos.push(`${n}: "Até" precisa ser maior que "De".`), marcas.push([]));
      const ps = [w.Manifold.cylinder(c - a + 0.02, p.d / 2, p.d / 2, 160).translate([0, 0, a - 0.01])]; if (a > 0.05) ps.push(m.trimByPlane([0, 0, -1], -a)); if (c < H - 0.05) ps.push(m.trimByPlane([0, 0, 1], c)); novo = w.Manifold.union(ps); minhas = [a, c]; }
    else if (p.t === 'disco') { if (p.furo >= p.d - 0.8) return void (avisos.push(`${n}: o furo precisa ser menor que o diâmetro de fora.`), marcas.push([]));
      let d = w.Manifold.cylinder(p.h + 0.02, p.d / 2, p.d / 2, 160); if (p.furo > 0) d = d.subtract(w.Manifold.cylinder(p.h + 2, p.furo / 2, p.furo / 2, 160).translate([0, 0, -1]));
      if (p.lado === 'cima') { novo = m.add(d.translate([0, 0, H - 0.02])); minhas = [H]; } else { novo = m.translate([0, 0, p.h]).add(d); minhas = [p.h]; leva = (z) => z + p.h; } }
    else if (p.t === 'furar') { const f = p.fundo > 0 ? Math.min(p.fundo, H) : H, passa = f >= H - 0.05, z = p.lado === 'baixo' ? -1 : passa ? -1 : H - f, h = passa ? H + 2 : f + 1;
      novo = m.subtract(w.Manifold.cylinder(h, p.d / 2, p.d / 2, 96).translate([p.x, p.y, z])); if (!passa) minhas = [p.lado === 'baixo' ? f : H - f]; if (Math.abs(novo.volume() - m.volume()) < 0.01) avisos.push(`${n}: o furo não pegou na peça. Mude o lugar dele.`); }
    else if (p.t === 'tamanho') { const f = p.pct / 100; novo = m.scale([f, f, f]); leva = (z) => z * f; }
    if (novo && (novo.isEmpty() || !(novo.volume() > 0.01))) { avisos.push(`${n}: não sobrou peça. Confira as medidas.`); marcas.push([]); return; }
    if (novo) { const z = novo.boundingBox().min[2]; m = Math.abs(z) > 1e-6 ? novo.translate([0, 0, -z]) : novo; }
    marcas.forEach((l, k) => { marcas[k] = l.map(leva); }); marcas.push(minhas);
  });
  const b = m.boundingBox(), soltas = passos.length ? m.decompose().length : 1;
  if (soltas > 1) avisos.push(`A peça ficou em ${soltas} partes soltas. Confira na prévia se é isso que você quer.`);
  return { m, avisos, marcas, medida: [b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]] };
}

/** Jeitos de dividir um total em embalagens: [{ caixas, cada, sobra }]. max: quantas cabem numa. firme: até quantas a torre não fica fina demais.
 *  Prefere divisão exata; o primeiro da lista marcado com `bom` é o recomendado. */
export function dividir(total, max, firme = max) {
  const t = Math.max(1, Math.round(total)), k0 = Math.ceil(t / max), tudo = [];
  for (let k = k0; k <= Math.min(t, Math.max(100, k0), k0 + 60); k++) { const cada = Math.ceil(t / k), sobra = cada * k - t; if (!tudo.some((x) => x.cada === cada)) tudo.push({ caixas: k, cada, sobra, exata: !sobra }); }
  const l = tudo.filter((x) => x.exata), bom = l.find((x) => x.cada <= firme) || tudo.find((x) => x.cada <= firme) || tudo[0], fica = new Set([tudo[0], bom]);
  for (const x of l) if (fica.size < 5 && x.cada > 1) fica.add(x); for (const x of tudo) if (fica.size < 3) fica.add(x);
  return [...fica].sort((a, b) => a.caixas - b.caixas).map((x) => ({ caixas: x.caixas, cada: x.cada, sobra: x.sobra, bom: x === bom }));
}

/** Uma mesa cheia (dono, 23/12/2026): o arquivo leva o que cabe numa mesa, e a pessoa repete a impressão. grupos: o que vai junto em cada mesa
 *  (ex.: [[caixa, tampa]] ou, com as tampas à parte, [[caixa], [tampa]]). Devolve uma mesa por grupo, sempre com a mesma quantidade. */
export function mesaCheia(grupos, qtd, mesa) {
  const monta = (g, n) => distribuir(Array.from({ length: n }, () => g.map((o) => ({ ...o }))).flat(), mesa); let n = qtd;
  for (const g of grupos) { const um = monta(g, 1); if (um.erro) return um; if (um.mesas.length > 1) return { erro: 'A caixa e a tampa não cabem juntas na mesa. Use "Tampas em outra mesa".' };
    n = Math.min(n, Math.ceil(monta(g, n).mesas[0].length / g.length)); while (n > 1 && monta(g, n).mesas.length > 1) n--; }
  return { mesas: grupos.map((g) => monta(g, n).mesas[0]), n, vezes: Math.ceil(qtd / n), resto: qtd % n };
}

/** Peso estimado, em gramas. Corta a peça em fatias e mede, em cada uma, o que é parede e o que é miolo; no miolo entram as camadas cheias
 *  de topo e fundo e o enchimento. Densidade do PLA. Não conta purga da troca de cor nem aba. Conferido com o PrusaSlicer (23/12/2026). */
export function gramas(m, cfg, densidade = 1.24) {
  const lado = cfg.paredes * 0.42, g = m.getMesh(), V = g.vertProperties, n = g.numProp, ix = g.triVerts, b = m.boundingBox(), z0 = b.min[2], H = b.max[2] - z0;
  const K = Math.min(28, Math.max(4, Math.ceil(H / 0.4))), dz = H / K, miolo = new Array(K).fill(1); let parede = 0, dentro = 0, cheio = 0;
  if (m.crua) { let casca = 0; for (let i = 0; i < ix.length; i += 3) { const [A, B, C] = [0, 1, 2].map((k) => V.subarray(ix[i + k] * n, ix[i + k] * n + 3)), u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]]; casca += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2 * lado; } return casca * densidade / 1000; }
  for (let k = 0; k < K; k++) { const c = m.slice(z0 + (k + 0.5) * dz), A = c.area(), D = A > 0 ? c.simplify(0.02).offset(-lado, 'Miter', 2) : null, I = D ? Math.max(0, D.area()) : 0;
    miolo[k] = A > 0 ? Math.min(1, I / A) : 0; parede += (A - I) * dz; dentro += I * dz; }
  for (let i = 0; i < ix.length; i += 3) { const p = ix[i] * n, q = ix[i + 1] * n, r = ix[i + 2] * n, x1 = V[q] - V[p], y1 = V[q + 1] - V[p + 1], z1 = V[q + 2] - V[p + 2], x2 = V[r] - V[p], y2 = V[r + 1] - V[p + 1], z2 = V[r + 2] - V[p + 2];
    const nz = x1 * y2 - y1 * x2, N = Math.hypot(y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, nz); if (Math.abs(nz) < N * 0.05 || !N) continue;
    const z = (V[p + 2] + V[q + 2] + V[r + 2]) / 3 - z0 + (nz > 0 ? -dz / 2 : dz / 2), k = Math.max(0, Math.min(K - 1, Math.floor(z / dz))); cheio += Math.abs(nz) / 2 * miolo[k] * (nz > 0 ? cfg.topo : 3) * cfg.camada; }
  cheio = Math.min(cheio, dentro); return (parede + cheio + (dentro - cheio) * cfg.ench / 100) * densidade / 1000;
}

/* ---------- alfabeto ---------- */
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', ACENTOS = 'ÁÀÂÃÇÉÊÍÓÔÕÚÜ';
export const CONJUNTOS = { maius: AZ, minus: AZ.toLowerCase(), num: '0123456789', acentos: ACENTOS, pont: '.,;:!?-&@#' };
/** As letras pedidas, em ordem. Com `letras` escrito, saem só elas, e as repetidas contam. */
export function letrasDe(v) {
  const o = []; const poe = (c, conj) => { for (let i = 0; i < v.qtd; i++) o.push({ c, conj }); };
  const so = [...(v.letras || '')].filter((c) => c.trim());
  if (so.length) { const qual = (c) => Object.keys(CONJUNTOS).find((k) => CONJUNTOS[k].includes(c)) || (/\p{Ll}/u.test(c) && ACENTOS.includes(c.toUpperCase()) ? 'acentosmin' : 'pont'), ord = ['maius', 'acentos', 'minus', 'acentosmin', 'num', 'pont'];
    so.map((c) => ({ c, conj: qual(c) })).sort((a, b) => ord.indexOf(a.conj) - ord.indexOf(b.conj) || a.c.localeCompare(b.c, 'pt')).forEach((x) => poe(x.c, x.conj)); return o; }
  for (const k of ['maius', 'acentos', 'minus', 'acentosmin', 'num', 'pont']) {
    const liga = k === 'acentos' ? v.acentos && (v.maius || !v.minus) : k === 'acentosmin' ? v.acentos && v.minus : v[k];
    if (liga) for (const c of k === 'acentosmin' ? ACENTOS.toLowerCase() : CONJUNTOS[k]) poe(c, k);
  }
  return o;
}
/** Uma letra inteira, deitada, com a base em (0,0). pontos: detalhe da textura. */
function umaLetra(w, fonte, v, c, h, modo, pontos) {
  const l = linha(w, fonte, c, v.alt, 0, v.gruda); if (!l.cs) return null;
  let m = modo === 'final' && h ? l.cs.extrude(v.esp).add(relevo(w, [fonte.familyName, c, v.alt, v.gruda].join('|'), l.cs, v.esp, v, h, true, pontos)) : l.cs.extrude(v.esp);
  // Sinal de duas partes (: ;) ou letra de estêncil: uma ponte baixa, só nos vãos e na face de trás, segura tudo junto.
  if ((v.gruda || c === ':' || c === ';') && l.cs.decompose().length > 1) for (let f = 0.02; f < 0.6; f += 0.03) { const d = v.alt * f, p = l.cs.offset(d, 'Round', 2, 24).offset(-d * 0.98, 'Round', 2, 24).add(l.cs); if (p.decompose().length === 1) { m = m.add(p.extrude(Math.min(v.esp / 3, 2.4))); break; } }
  const partes = [{ nome: 'Letra', cor: 'P', m }];
  if (modo !== 'final' && h) partes.push({ nome: 'Textura', cor: 'P', pele: relevo(w, [fonte.familyName, c, v.alt, v.gruda].join('|'), l.cs, v.esp, v, h, false, pontos) });
  return partes;
}
/** Alfabeto: distribui pelas mesas só com o contorno (rápido) e monta de verdade as letras da mesa pedida, ou todas no final. */
export function alfabeto(w, fontes, v, h, mesa, modo = 'previa', qual = 0) {
  const fonte = fontes[v.fonte], itens = [], faltam = [], medidas = new Map(), avisos = [];
  for (const { c, conj } of letrasDe(v)) {
    if (!fonte.glyphs[c] || !contornos(fonte, c).length) { if (!faltam.includes(c)) faltam.push(c); continue; }
    if (!medidas.has(c)) { const l = linha(w, fonte, c, v.alt, 0, v.gruda); medidas.set(c, { min: [-l.w / 2, -l.h / 2, 0], max: [l.w / 2, l.h / 2, v.esp], fino: l.cs.offset(-0.4, 'Round', 2, 16).isEmpty() }); }
    itens.push({ id: 'letra', nome: c, conj, caixa: medidas.get(c) });
  }
  if (!itens.length) return { erros: ['Escolha pelo menos um conjunto de letras.'], avisos, objs: [], mesas: [] };
  if (faltam.length) avisos.push(`Esta letra não tem: ${faltam.join(' ')}. Eles ficam de fora.`);
  if (h && v.texTam < 3) avisos.push('Desenho da textura abaixo de 3 mm pode sumir na impressão.');
  if (v.alt < 30) avisos.push('Letra pequena: para menores de 3 anos, peça pequena é perigo de engasgo.');
  const d = distribuir(itens, mesa); if (d.erro) return { erros: [d.erro + ' Diminua a letra.'], avisos, objs: [], mesas: [] };
  const n = Math.min(qual, d.mesas.length - 1), quais = modo === 'final' ? d.mesas.flat() : d.mesas[n], prontas = new Map();
  const pontos = modo === 'final' ? 20000 : Math.max(1200, (modo === 'rapida' ? 9000 : 40000) / new Set(quais.map((i) => i.o.nome)).size);
  if (modo !== 'final' || !quais.length) for (const { o } of quais) { if (!prontas.has(o.nome)) prontas.set(o.nome, umaLetra(w, fonte, v, o.nome, h, modo, pontos)); o.partes = prontas.get(o.nome); }
  return { erros: [], avisos, mesas: d.mesas, qual: n, total: itens.length, fazer: (c) => umaLetra(w, fonte, v, c, h, 'final', pontos) };
}
/** Faixa de letras para o nome do arquivo: "a-ate-f", "minusculas-a-ate-f", "numeros-0-ate-5", "acentos", "pontuacao". */
export function faixa(itens) {
  const NOME = { maius: '', minus: 'minusculas', acentos: 'acentos', acentosmin: 'acentos-minusculas', num: 'numeros', pont: 'pontuacao' }, nu = (c) => c.normalize('NFD')[0], g = [];
  for (const { o } of itens) { const u = g[g.length - 1]; if (u && u.k === o.conj) u.b = o.nome; else g.push({ k: o.conj, a: o.nome, b: o.nome }); }
  return g.map(({ k, a, b }) => (k === 'pont' || (k.startsWith('acentos') && /[Áá]/.test(a) && /[Üü]/.test(b)) ? NOME[k] : [NOME[k], nu(a) === nu(b) ? nu(a) : `${nu(a)}-ate-${nu(b)}`].filter(Boolean).join('-'))).join('-').toLowerCase();
}

/** Caixa (min/max) de um objeto. Peça ainda não montada já traz a sua. */
export function caixa(obj) { if (obj.caixa) return obj.caixa; const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const p of obj.partes) { const q = p.m.boundingBox(); for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], q.min[k]); b[k] = Math.max(b[k], q.max[k]); } } return { min: a, max: b }; }
/** Confere antes de entregar: malha fechada, com volume, e sem parte solta no corpo. */
export function conferir(objs) {
  const e = [];
  for (const o of objs) for (const p of o.partes) {
    if (p.m.status().value) e.push(`${p.nome}: a malha não fechou.`);
    else if (p.m.isEmpty() || !(p.m.volume() > 0.01)) e.push(`${p.nome}: saiu vazio.`);
  }
  return e;
}

/* ---------- distribuir nas mesas ---------- */
/** Coloca os objetos em fileiras, da esquerda para a direita, até encher a mesa. Devolve uma lista por mesa: [{ o, x, y }]. Peça que não cabe: erro. */
export function distribuir(objs, mesa, vao = 6, margem = 5) {
  const util = mesa - 2 * margem, mesas = []; let m = null, x = 0, y = 0, alt = 0;
  const nova = () => { m = []; mesas.push(m); x = y = alt = 0; };
  for (const o of objs) {
    const c = caixa(o), W = c.max[0] - c.min[0], H = c.max[1] - c.min[1];
    if (W > util || H > util) return { erro: `A peça mede ${Math.ceil(W)} × ${Math.ceil(H)} mm e não cabe na mesa de ${mesa} mm.` };
    if (!m) nova();
    if (x && x + W > util) { x = 0; y += alt + vao; alt = 0; }
    if (y + H > util) nova();
    m.push({ o, x: x - c.min[0], y: y - c.min[1], W, H }); x += W + vao; alt = Math.max(alt, H);
  }
  // A primeira fileira fica em cima, para ler na ordem. Depois centraliza cada mesa.
  for (const g of mesas) for (const i of g) { const c = caixa(i.o); i.y = -(i.y + c.min[1]) - i.H - c.min[1]; }
  for (const g of mesas) { const b = Math.min(...g.map((i) => i.y + caixa(i.o).min[1])); for (const i of g) i.y -= b; }
  for (const g of mesas) { const w = Math.max(...g.map((i) => i.x + caixa(i.o).max[0])), h = Math.max(...g.map((i) => i.y + caixa(i.o).max[1])); for (const i of g) { i.x += (mesa - w) / 2; i.y += (mesa - h) / 2; } }
  return { mesas };
}

/* ---------- arquivos ---------- */
const attr = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** costura: pinta de "costura aqui" a faixa de trás da parede de fora, do lado contrário ao nome (Orca, Bambu e Anycubic). */
export function malhaXML(m, costura) {
  const g = m.getMesh(), n = g.numProp, V = [], T = [], q = (x) => +x.toFixed(4);
  for (let i = 0; i < g.numVert; i++) V.push(`<vertex x="${q(g.vertProperties[i * n])}" y="${q(g.vertProperties[i * n + 1])}" z="${q(g.vertProperties[i * n + 2])}"/>`);
  for (let i = 0; i < g.triVerts.length; i += 3) T.push(`<triangle v1="${g.triVerts[i]}" v2="${g.triVerts[i + 1]}" v3="${g.triVerts[i + 2]}"${costura && atras(g, n, i) ? ' paint_seam="4"' : ''}/>`);
  return `<mesh><vertices>${V.join('')}</vertices><triangles>${T.join('')}</triangles></mesh>`;
}
function atras(g, n, i) {
  const [A, B, C] = [0, 1, 2].map((k) => { const j = g.triVerts[i + k] * n; return [g.vertProperties[j], g.vertProperties[j + 1], g.vertProperties[j + 2]]; }), x = (A[0] + B[0] + C[0]) / 3, y = (A[1] + B[1] + C[1]) / 3; if (y <= 0 || Math.abs(Math.atan2(x, y)) > 0.06) return false;
  const u = B.map((q, k) => q - A[k]), v = C.map((q, k) => q - A[k]), N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  return (N[0] * x + N[1] * y) / ((Math.hypot(...N) || 1) * (Math.hypot(x, y) || 1)) > 0.5;
}
/** Chaveiro liso, aprovado pelo dono na Kobra X com PLA (01/01/2027). Só o que o fatiador aceita por objeto; o resto vai como orientação na janela de salvar. */
export const CFG_CHAVEIRO = { wall_generator: 'arachne', bottom_shell_layers: 3, elefant_foot_compensation: 0.1, outer_wall_line_width: 0.3, inner_wall_line_width: 0.45, internal_solid_infill_line_width: 0.45, sparse_infill_line_width: 0.45, top_surface_line_width: 0.42, outer_wall_speed: 60, outer_wall_acceleration: 1000, inner_wall_speed: 150, top_surface_speed: 150, internal_solid_infill_speed: 250, sparse_infill_speed: 300, small_perimeter_speed: 30, flush_into_infill: 0 };
/** Chaves do Orca/Bambu/Anycubic por objeto. Temperatura fica com o perfil da pessoa; velocidade também, menos no aro e no chaveiro liso (`extra`). */
export function chaves(c, troca) {
  const k = { extruder: 1, layer_height: c.camada, wall_loops: c.paredes, top_shell_layers: c.topo, top_shell_thickness: 0, sparse_infill_density: `${c.ench}%`, sparse_infill_pattern: 'gyroid', only_one_wall_top: 1, top_surface_pattern: 'monotonicline', ironing_type: c.ferro ? 'top' : 'no ironing' };
  if (c.ferro) Object.assign(k, { ironing_flow: '10%', ironing_spacing: 0.2, ironing_speed: 60 });
  if (troca === 'ams') k.interface_shells = 1;
  return { ...k, ...c.extra };
}
/** Só o modo automático usa o filamento 2; nos outros a pessoa troca à mão. */
const slot = (p, troca, slots) => (troca !== 'ams' ? 1 : slots && p.hex ? slots.get(p.hex) || 1 : p.cor === 'N' ? 2 : 1);
/** Cada cor num filamento: 1 = peça, 2 = nome, 3 em diante = as outras cores do logo. */
export function filamentos(objs, corP) { const m = new Map([[corP, 1]]); for (const pri of ['N', null]) for (const o of objs) for (const p of o.partes) if (p.hex && (pri ? p.cor === pri : true) && !m.has(p.hex)) m.set(p.hex, m.size + 1); return m; }
/** Um .3mf de uma mesa. troca: 'ams' (nome no filamento 2), 'pausa' (pausa na altura do nome) ou 'uma' (uma cor). */
export function arquivo3mf(zipSync, texto8, itens, { titulo, cfg, troca, planoNome, slots, mesa = 256 }) {
  // itens: uma mesa, ou uma lista de mesas. Com mais de uma, cada mesa fica no lugar em que o Orca/Bambu/Anycubic desenha as placas (passo de 1,2 × a mesa).
  const placas = Array.isArray(itens[0]) ? itens : [itens], col = Math.ceil(Math.sqrt(placas.length)), donos = placas.map(() => []);
  let id = 1; const res = [], build = [], conf = [], feitos = new Map();
  for (const [np, itensP] of placas.entries()) for (const { o, x: x0, y: y0 } of itensP) {
    const x = x0 + (np % col) * mesa * 1.2, y = y0 - Math.floor(np / col) * mesa * 1.2;
    const ps = o.partes.map((p) => { let i = feitos.get(p.m); if (!i) { i = id++; feitos.set(p.m, i); res.push(`<object id="${i}" type="model">${malhaXML(p.m, p.costura)}</object>`); } return { i, p }; });
    const oid = id++;
    res.push(`<object id="${oid}" name="${attr(o.nome)}" type="model"><components>${ps.map((q) => `<component objectid="${q.i}"/>`).join('')}</components></object>`);
    build.push(`<item objectid="${oid}" transform="1 0 0 0 1 0 0 0 1 ${x.toFixed(3)} ${y.toFixed(3)} 0"/>`);
    const md = (k, v) => `<metadata key="${k}" value="${attr(v)}"/>`;
    conf.push(`<object id="${oid}">${md('name', o.nome)}${Object.entries(chaves(cfg, troca)).map(([k, v]) => md(k, v)).join('')}${ps.map((q) => `<part id="${q.i}" subtype="normal_part">${md('name', q.p.nome)}${md('extruder', slot(q.p, troca, slots))}</part>`).join('')}</object>`); donos[np].push(oid);
  }
  const X = '<?xml version="1.0" encoding="UTF-8"?>\n';
  const a = {
    '[Content_Types].xml': `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>`,
    '_rels/.rels': `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`,
    '3D/3dmodel.model': `${X}<model unit="millimeter" xml:lang="pt-BR" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021">\n<metadata name="Title">${attr(titulo)}</metadata>\n<metadata name="Application">BambuStudio-02.00.00.00 (MakerMolde)</metadata>\n<metadata name="BambuStudio:3mfVersion">1</metadata>\n<resources>${res.join('')}</resources>\n<build>${build.join('')}</build>\n</model>`,
    'Metadata/model_settings.config': `${X}<config>${conf.join('')}${placas.length > 1 ? donos.map((ids, i) => `<plate><metadata key="plater_id" value="${i + 1}"/><metadata key="plater_name" value=""/><metadata key="locked" value="false"/>${ids.map((o) => `<model_instance><metadata key="object_id" value="${o}"/><metadata key="instance_id" value="0"/></model_instance>`).join('')}</plate>`).join('') : ''}</config>`,
  };
  if (troca === 'pausa') { const z = 0.2 + Math.ceil((planoNome - 0.2) / cfg.camada - 1e-6) * cfg.camada + cfg.camada;
    a['Metadata/custom_gcode_per_layer.xml'] = `${X}<custom_gcodes_per_layer>${placas.map((_, i) => `<plate><plate_info id="${i + 1}"/><layer top_z="${z.toFixed(2)}" type="1" extruder="1" color="" extra="" gcode="M601"/><mode value="SingleExtruder"/></plate>`).join('')}</custom_gcodes_per_layer>`; }
  return zipSync(Object.fromEntries(Object.entries(a).map(([k, v]) => [k, texto8(v)])), { level: 6 });
}
/** STL binário de um sólido. */
export function stl(m) {
  const g = m.getMesh(), n = g.numProp, t = g.triVerts, b = new ArrayBuffer(84 + t.length / 3 * 50), d = new DataView(b), P = (i) => [0, 1, 2].map((k) => g.vertProperties[i * n + k]);
  d.setUint32(80, t.length / 3, true); let o = 84;
  for (let i = 0; i < t.length; i += 3) { const [A, B, C] = [P(t[i]), P(t[i + 1]), P(t[i + 2])], u = B.map((x, k) => x - A[k]), v = C.map((x, k) => x - A[k]), N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...N) || 1;
    for (const q of [N.map((x) => x / l), A, B, C]) for (const x of q) { d.setFloat32(o, x, true); o += 4; } o += 2; }
  return new Uint8Array(b);
}
/** Junta as partes de um objeto num sólido só (uma cor). */
export const juntar = (w, o) => (o.partes.some((p) => p.m.crua) ? { ...o, partes: o.partes.map((p) => ({ ...p, cor: 'P', hex: undefined })) } : o.partes.length > 1 ? { ...o, partes: [{ nome: 'Peça', cor: 'P', costura: o.partes[0].costura, m: w.Manifold.union(o.partes.map((p) => p.m)) }] } : o);
/** Triângulos para a prévia, com quina viva acima de 35 graus. */
export function paraTela(p) {
  if (p.pele) return p.pele;
  const g = p.m.getMesh(), n = g.numProp, pos = new Float32Array(g.numVert * 3); for (let i = 0; i < g.numVert; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = g.vertProperties[i * n + k];
  return { pos, ix: g.triVerts, liso: g.triVerts.length > 6e5 }; // malha muito fina: sem quina viva, para não pesar no celular
}
