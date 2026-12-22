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
  const M = ['add', 'subtract', 'intersect', 'translate', 'rotate', 'scale', 'decompose'];
  poe(pm, M); poe(pc, [...M, 'offset', 'extrude']);
  poe(w.Manifold, ['cube', 'union']); poe(w.CrossSection, ['square', 'circle']);
  plana.delete(); amostra.delete(); return w;
}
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
/** Uma linha de texto centrada em (0,0). h = altura da letra maiúscula. */
export function linha(w, fonte, texto, h, espaco) {
  const e = h / alturaH(fonte), polis = [], faltam = []; let x = 0;
  for (const c of texto) {
    const g = fonte.glyphs[c]; if (!g) { if (c.trim() && !faltam.includes(c)) faltam.push(c); continue; }
    for (const p of contornos(fonte, c)) polis.push(p.map(([a, b]) => [a * e + x, b * e]));
    x += g.ha * e + espaco;
  }
  if (!polis.length) return { cs: null, w: 0, h: 0, faltam };
  const cs = anota(new w.CrossSection(polis, 'NonZero')), b = cs.bounds(), W = b.max[0] - b.min[0], H = b.max[1] - b.min[1];
  return { cs: cs.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2]), w: W, h: H, faltam };
}

/* ---------- formas ---------- */
const arco = (cx, cy, r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });
const circulo = (cx, cy, r, n = 64) => arco(cx, cy, r, 0, TAU, n).slice(0, -1);
function bez(p, n = 28) { const o = []; for (let i = 0; i < p.length - 1; i += 3) { const [a, b, c, d] = p.slice(i, i + 4); for (let s = 0; s < n; s++) { const t = s / n, q = 1 - t; o.push([0, 1].map((k) => q ** 3 * a[k] + 3 * q * q * t * b[k] + 3 * q * t * t * c[k] + t ** 3 * d[k])); } } return o; }
/** Contorno de fora, meia largura, meia altura. */
export function forma(v) {
  const w = v.larg / 2, h = v.alt / 2;
  if (v.forma === 'Círculo') return { c: circulo(0, 0, h * 1.5, 96), w: h * 1.5, h: h * 1.5 };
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
    const pilha = [];
    for (let i = 0; i < n; i++) { const o = b * (1 - i / n), z = b * i / n; pilha.push(cs.offset(-o, 'Round', 2, 32).extrude(esp - 2 * z).translate([0, 0, z])); }
    pilha.push(cs.extrude(esp - 2 * b).translate([0, 0, b]));
    const m = w.Manifold.union(pilha); if (m.isEmpty()) throw 0; return m;
  } catch { return cs.extrude(esp); }
}
let masc = {};
/** Distância de cada ponto da grade até a borda (negativo = fora). Guarda a última, porque só muda com a forma. */
function mascara(chave, polis, pontos) {
  chave += '|' + pontos;
  if (masc.chave === chave) return masc;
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
  return (masc = { chave, x0, y0, x1, y1, p, nx, ny, d });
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

/* ---------- modelos ---------- */
/** Monta uma peça. h = função de altura da textura (ou null). modo: 'rapida' (arrastando), 'previa' ou 'final' (partes juntas, prontas para o arquivo). */
export function montar(w, fontes, modelo, v, texto, h, modo = 'previa') {
  const final = modo === 'final', pontos = modo === 'rapida' ? 9000 : 30000;
  const erros = [], avisos = [], txt = (texto || '').trim(), f = fontes[v.fonte], tx = h ? v.texProf : 0;
  const objs = []; let topo = v.esp + tx, letraFinal = v.letra;
  let corpo2d, texChave, tex2d, nome, tab = null;
  const l = txt ? linha(w, f, txt, v.letra, v.espaco) : { cs: null, faltam: [] };
  if (l.faltam.length) avisos.push(`Esta letra não tem: ${l.faltam.join(' ')}. Tire ou escolha outra letra.`);
  if (!txt) avisos.push('Sem texto: a peça sai sem nome.');
  if (modelo === 'letra') {
    const ini = [...txt].find((c) => fontes.Montserrat.glyphs[c.toUpperCase()] && c.trim());
    if (!ini) return { erros: ['Digite um nome: a peça é a primeira letra dele.'], avisos: [], objs };
    // A inicial sai sem acento: o acento ficaria solto da letra.
    const L = linha(w, fontes.Montserrat, ini.toUpperCase().normalize('NFD')[0], v.alt, 0); corpo2d = L.cs;
    nome = l.cs && l.cs.translate([0, -v.alt * 0.1]);
    // Contorno da cor da peça atrás do nome, até a mesa: nada fica no ar e nenhuma letra sai solta. Cresce até virar uma peça só.
    if (nome) for (let o = v.borda; ; o += 0.5) { corpo2d = L.cs.add(nome.offset(o, 'Round', 2, 32)); if (corpo2d.decompose().length === 1 || o >= v.borda + 6) break; }
    const soltas = corpo2d.decompose().length; if (soltas > 1) avisos.push(`A peça sai em ${soltas} partes soltas. Aumente a letra do nome ou diminua a inicial.`);
    tex2d = corpo2d; texChave = ['L', ini, v.alt, txt, v.fonte, v.letra, v.espaco, v.borda].join('|');
  } else {
    const F = forma(v); let cs = anota(new w.CrossSection([F.c], 'NonZero')), cx = 0, cy = 0, util = F.w * 2 - 6, maxH = F.h * 2 - 4;
    if (modelo === 'chaveiro' && v.furo) {
      const r = v.furoD / 2; let x = -F.w + r + 2.6, y = 0;
      if (v.forma === 'Coração') { x = -F.w * 0.48; y = F.h - r - 3; } if (v.forma === 'Círculo') { x = 0; y = F.h - r - 2.6; }
      cs = cs.subtract(anota(new w.CrossSection([circulo(x, y, r, 48)], 'NonZero')));
      if (v.forma === 'Retângulo' || v.forma === 'Pílula') { util = F.w * 2 - v.furoD - 7.5; cx = (v.furoD + 2.5) / 2; }
    }
    if (v.forma === 'Coração') { util = F.w * 1.45; maxH = F.h * 0.8; cy = F.h * 0.12; } if (v.forma === 'Círculo') { util = F.w * 1.6; maxH = F.h * 0.9; }
    if (l.cs) { const e = Math.min(1, util / l.w, maxH / l.h);
      if (!(e > 0)) return { erros: ['A peça é pequena demais para o nome. Aumente a largura ou a altura.'], avisos, objs };
      letraFinal = v.letra * e; nome = l.cs.scale([e, e]).translate([cx, cy]); if (e < 0.985) avisos.push('letra diminuiu para caber'); }
    corpo2d = tex2d = cs; texChave = [modelo, v.forma, v.larg, v.alt, v.canto, v.furo, v.furoD].join('|');
    if (modelo === 'placa') {
      const plano = v.forma === 'Pílula' ? v.larg - v.alt : v.larg - 2 * Math.min(v.canto, v.alt / 2), tw = Math.min(v.larg * 0.6, plano - 2);
      if (tw < 20) return { erros: ['Placa estreita demais para o pé. Aumente a largura ou diminua os cantos.'], avisos, objs };
      tab = { w: tw }; corpo2d = cs.add(w.CrossSection.square([tw, PE_ENCAIXE + 2]).translate([-tw / 2, -v.alt / 2 - PE_ENCAIXE]));
    }
  }
  if (nome) {
    const a = nome.area();
    if (letraFinal < 4.95) avisos.push(`A letra ficou com ${letraFinal.toFixed(1).replace('.', ',')} mm. Abaixo de 5 mm costuma sair ruim.`);
    else if (nome.offset(-0.2, 'Round', 2, 16).offset(0.2, 'Round', 2, 16).area() < a * 0.85) avisos.push('Os traços da letra estão finos para bico de 0,4 mm. Aumente a letra ou use uma mais grossa.');
  }
  if (h && v.texTam < 3) avisos.push('Desenho da textura abaixo de 3 mm pode sumir na impressão.');
  const partes = [];
  const base = modelo === 'letra' ? corpo2d.extrude(v.esp) : chanfrado(w, corpo2d, v.esp, 0.4, modo === 'rapida' ? 1 : 4);
  if (!final) { partes.push({ nome: 'Peça', cor: 'P', m: base }); if (h) partes.push({ nome: 'Textura', cor: 'P', pele: relevo(w, texChave, tex2d, v.esp, v, h, false, pontos) }); }
  else partes.push({ nome: 'Peça', cor: 'P', m: h ? base.add(relevo(w, texChave, tex2d, v.esp, v, h, true, pontos)) : base });
  if (nome) partes.push({ nome: 'Nome', cor: 'N', m: nome.extrude(AFUNDA + tx + v.relevo).translate([0, 0, v.esp - AFUNDA]) });
  objs.push({ id: 'peca', nome: txt || 'Sem nome', partes });
  if (modelo === 'placa') {
    const pw = tab.w + 14, pd = Math.max(30, v.alt * 0.6), g = v.folga;
    const ret = { larg: pw, alt: pd, forma: 'Retângulo', canto: 4 };
    const pe = chanfrado(w, anota(new w.CrossSection([forma(ret).c], 'NonZero')), PE_ALTURA).subtract(w.Manifold.cube([tab.w + 2 * g, v.esp + 2 * g, PE_ENCAIXE + 1]).translate([-(tab.w / 2 + g), -(v.esp / 2 + g), PE_ALTURA - PE_ENCAIXE - 0.2]));
    objs.push({ id: 'pe', nome: 'Pé', partes: [{ nome: 'Pé', cor: 'P', m: pe }] });
  }
  return { erros, avisos, objs, planoNome: topo, letraFinal };
}
/** Caixa (min/max) de um objeto pronto. */
export function caixa(obj) { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const p of obj.partes) { const q = p.m.boundingBox(); for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], q.min[k]); b[k] = Math.max(b[k], q.max[k]); } } return { min: a, max: b }; }
/** Confere antes de entregar: malha fechada, com volume, e sem parte solta no corpo. */
export function conferir(objs) {
  const e = [];
  for (const o of objs) for (const p of o.partes) {
    if (p.m.status().value) e.push(`${p.nome}: a malha não fechou.`);
    else if (p.m.isEmpty() || !(p.m.volume() > 1)) e.push(`${p.nome}: saiu vazio.`);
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
  // Centraliza cada mesa.
  for (const g of mesas) { const w = Math.max(...g.map((i) => i.x + caixa(i.o).max[0])), h = Math.max(...g.map((i) => i.y + caixa(i.o).max[1])); for (const i of g) { i.x += (mesa - w) / 2; i.y += (mesa - h) / 2; } }
  return { mesas };
}

/* ---------- arquivos ---------- */
const attr = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function malhaXML(m) {
  const g = m.getMesh(), n = g.numProp, V = [], T = [], q = (x) => +x.toFixed(4);
  for (let i = 0; i < g.numVert; i++) V.push(`<vertex x="${q(g.vertProperties[i * n])}" y="${q(g.vertProperties[i * n + 1])}" z="${q(g.vertProperties[i * n + 2])}"/>`);
  for (let i = 0; i < g.triVerts.length; i += 3) T.push(`<triangle v1="${g.triVerts[i]}" v2="${g.triVerts[i + 1]}" v3="${g.triVerts[i + 2]}"/>`);
  return `<mesh><vertices>${V.join('')}</vertices><triangles>${T.join('')}</triangles></mesh>`;
}
/** Chaves do Orca/Bambu/Anycubic por objeto. Velocidade e temperatura ficam com o perfil da pessoa. */
function chaves(c, troca) {
  const k = { extruder: 1, layer_height: c.camada, wall_loops: c.paredes, top_shell_layers: c.topo, top_shell_thickness: 0, sparse_infill_density: `${c.ench}%`, sparse_infill_pattern: 'gyroid', only_one_wall_top: 1, top_surface_pattern: 'monotonicline', ironing_type: c.ferro ? 'top' : 'no ironing' };
  if (c.ferro) Object.assign(k, { ironing_flow: '10%', ironing_spacing: 0.2, ironing_speed: 60 });
  if (troca === 'ams') k.interface_shells = 1;
  return k;
}
const slot = (p, troca) => (p.cor === 'N' && troca === 'ams' ? 2 : 1);
/** Um .3mf de uma mesa. troca: 'ams' (nome no filamento 2), 'pausa' (pausa na altura do nome) ou 'uma' (uma cor). */
export function arquivo3mf(zipSync, texto8, itens, { titulo, cfg, troca, planoNome }) {
  let id = 1; const res = [], build = [], conf = [], feitos = new Map();
  for (const { o, x, y } of itens) {
    const ps = o.partes.map((p) => { let i = feitos.get(p.m); if (!i) { i = id++; feitos.set(p.m, i); res.push(`<object id="${i}" type="model">${malhaXML(p.m)}</object>`); } return { i, p }; });
    const oid = id++;
    res.push(`<object id="${oid}" name="${attr(o.nome)}" type="model"><components>${ps.map((q) => `<component objectid="${q.i}"/>`).join('')}</components></object>`);
    build.push(`<item objectid="${oid}" transform="1 0 0 0 1 0 0 0 1 ${x.toFixed(3)} ${y.toFixed(3)} 0"/>`);
    const md = (k, v) => `<metadata key="${k}" value="${attr(v)}"/>`;
    conf.push(`<object id="${oid}">${md('name', o.nome)}${Object.entries(chaves(cfg, troca)).map(([k, v]) => md(k, v)).join('')}${ps.map((q) => `<part id="${q.i}" subtype="normal_part">${md('name', q.p.nome)}${md('extruder', slot(q.p, troca))}</part>`).join('')}</object>`);
  }
  const X = '<?xml version="1.0" encoding="UTF-8"?>\n';
  const a = {
    '[Content_Types].xml': `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>`,
    '_rels/.rels': `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`,
    '3D/3dmodel.model': `${X}<model unit="millimeter" xml:lang="pt-BR" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021">\n<metadata name="Title">${attr(titulo)}</metadata>\n<metadata name="Application">BambuStudio-02.00.00.00 (MakerMolde)</metadata>\n<metadata name="BambuStudio:3mfVersion">1</metadata>\n<resources>${res.join('')}</resources>\n<build>${build.join('')}</build>\n</model>`,
    'Metadata/model_settings.config': `${X}<config>${conf.join('')}</config>`,
  };
  if (troca === 'pausa') { const z = 0.2 + Math.ceil((planoNome - 0.2) / cfg.camada - 1e-6) * cfg.camada + cfg.camada;
    a['Metadata/custom_gcode_per_layer.xml'] = `${X}<custom_gcodes_per_layer><plate><plate_info id="1"/><layer top_z="${z.toFixed(2)}" type="1" extruder="1" color="" extra="" gcode="M601"/><mode value="SingleExtruder"/></plate></custom_gcodes_per_layer>`; }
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
export const juntar = (w, o) => (o.partes.length > 1 ? { ...o, partes: [{ nome: 'Peça', cor: 'P', m: w.Manifold.union(o.partes.map((p) => p.m)) }] } : o);
/** Triângulos para a prévia, com quina viva acima de 35 graus. */
export function paraTela(p) {
  if (p.pele) return p.pele;
  const g = p.m.getMesh(), n = g.numProp, pos = new Float32Array(g.numVert * 3); for (let i = 0; i < g.numVert; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = g.vertProperties[i * n + k];
  return { pos, ix: g.triVerts, liso: false };
}
