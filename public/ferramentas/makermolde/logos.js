// Encaixe da logo no corpo da caneca (29/12/2026, dono): lê o logos-<time>.3mf, tira o contorno de cada logo e abre no corpo um rebaixo
// no mesmo formato, para colar reto. Conta pura, sem tela. O arquivo das logos fica só na memória da página, como o da caneca.
// Teste: src/makermolde.caneca.test.js
import { abreProjeto, limites, copia } from './caneca.js';
import { solido, transf } from './peca.js';

const NAOE = 'Não achei logo nesse arquivo. Escolha o logos-<time>.3mf, da pasta do time.';
/** Lugares no corpo: ângulo a partir da frente (onde fica o nome do aro), em graus, visto de fora. A alça fica em 180. */
export const LUGARES = { F: { nome: 'Frente', ang: 0 }, D: { nome: 'Lado direito', ang: 105 }, E: { nome: 'Lado esquerdo', ang: -105 } };
const semCopia = (t) => t.replace(/\.(stl|3mf)$/i, '').replace(/[\s_-]*(clone|copy|copia|cópia)?[\s_-]*\d*$/i, '').replace(/^emblema[-_ ]*/i, '').replace(/[-_]+/g, ' ').trim();

/** Na mesa a logo pode estar girada só para caber: desfaz o giro, para ela ficar em pé. */
const aprumo = (ps, T) => { const g = Math.hypot(T[0], T[1]), c = T[0] / g, s = T[1] / g; if (!(g > 0) || Math.abs(s) < 1e-4 && c > 0) return; for (const { pos } of ps) for (let i = 0; i < pos.length; i += 3) { const x = pos[i], y = pos[i + 1]; pos[i] = x * c + y * s; pos[i + 1] = y * c - x * s; } };
/** As logos do arquivo (com cor trocada na régua, vale a cor de cima da parte), uma de cada: nome, tamanho, espessura da base e as partes com cor, deitadas e centradas em (0,0), de z = 0 para cima. */
export function lerLogos(dados, leitor) {
  const pj = abreProjeto(dados, leitor, NAOE); if (pj.erro) return pj; const logos = [], vistos = new Set();
  for (const o of pj.confs) {
    const nome = semCopia(o.nome) || 'logo', ps = pj.partesDe(o); if (!ps) continue; aprumo(ps, transf(pj.itens.get(o.id))); const [a, b] = limites(ps), t = [0, 1, 2].map((k) => b[k] - a[k]); if (t[2] > 8 || Math.min(t[0], t[1]) < 8 || Math.max(t[0], t[1]) > 110) continue;
    const k = [nome, Math.round(t[0]), Math.round(t[1])].join('|'); if (vistos.has(k)) continue; vistos.add(k);
    const partes = ps.map((p) => { const q = new Float32Array(p.pos.length); for (let i = 0; i < q.length; i += 3) { q[i] = p.pos[i] - (a[0] + b[0]) / 2; q[i + 1] = p.pos[i + 1] - (a[1] + b[1]) / 2; q[i + 2] = p.pos[i + 2] - a[2]; } const topo = limites([p])[1][2], troca = pj.trocas(o.id).filter((r) => r.z - 0.15 < topo).pop(); return { pos: q, ix: p.ix, cor: troca ? troca.cor : p.cor }; });
    const deBaixo = partes.map((p) => limites([p])).filter(([x]) => x[2] < 0.1).map(([, y]) => y[2]), base = Math.min(...deBaixo);
    logos.push({ nome: logos.some((l) => l.nome === nome) ? `${nome} ${logos.length + 1}` : nome, larg: t[0], alt: t[1], esp: t[2], base: base > 1 ? 0.5 : Math.max(0.2, base), partes });
  }
  return logos.length ? { logos } : { erro: NAOE };
}
/** O que vai em cada lugar (dono, 29/12): emblema do time nos dois lados e patrocinador na frente. No Flamengo: Padrão com a Adidas preta e branca,
 *  Branca com o CRF e a Adidas branca e vermelha, Remo com o emblema histórico e a Adidas folha. É só a partida: a lista troca. */
export function sugereLogos(logos, modelo, todos = [modelo]) {
  const s = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), k = (m) => s(m).slice(0, 5), COR = /\b(branc|pret|vermelh|azu|verd|amarel|dourad|cinza|rox|ros)/, cor = (t) => (COR.exec(s(t)) || [])[1],
    // modelo com nome de cor (Branca): vale a primeira cor do nome da logo, porque "preto branco" é a outra. Remo é a camisa histórica.
    tem = (m) => (l) => (cor(m) ? cor(l.nome) === cor(m) : s(l.nome).includes(k(m)) || (k(m) === 'remo' && /histor/.test(s(l.nome)))), marca = (l) => /adidas|nike|puma|umbro|kappa|topper|patroc/i.test(l.nome);
  const deOutro = (l) => todos.some((m) => m !== modelo && tem(m)(l)), folha = (l) => /folha/i.test(l.nome), pega = (ls, ...regras) => { for (const r of regras) { const a = ls.find(r); if (a) return a.nome; } return ls.length ? ls[0].nome : ''; };
  const time = pega(logos.filter((l) => !marca(l)), tem(modelo), (l) => /padr/.test(s(l.nome)), (l) => !deOutro(l));
  return { F: pega(logos.filter(marca), tem(modelo), k(modelo) === 'remo' ? folha : (l) => !folha(l) && !deOutro(l), (l) => !folha(l)), D: time, E: time };
}

/** Contorno de fora da logo, com todas as partes juntas e sem furos: [[x, y], ...]. */
export function contornoDaLogo(w, logo) {
  if (logo.contorno) return logo.contorno; let cs = null;
  for (const p of logo.partes) { const s = solido(w, p), [a, b] = limites([p]); if (!s.crua) { const c = s.m.slice((a[2] + b[2]) / 2); cs = cs ? cs.add(c) : c; s.m.delete(); } }
  if (!cs) return null; const area = (c) => c.reduce((t, q, i) => { const n = c[(i + 1) % c.length]; return t + q[0] * n[1] - n[0] * q[1]; }, 0) / 2;
  // partes que se encostam por um fio viram uma só; pedaço solto minúsculo não conta
  const ps = cs.offset(0.15, 'Round', 2, 24).offset(-0.15, 'Round', 2, 24).simplify(0.02).toPolygons().filter((c) => area(c) > 4);
  return ps.length ? (logo.contorno = ps) : null;
}

/** A pele do corpo num trecho: um cone que passa pelo meio da superfície (a folha da logo dobra num cone sem amassar), e até onde o corpo vai em cada ângulo. */
export function pele(corpo, ang, meia, z0, z1) {
  const { pos } = corpo.partes[0], R = corpo.larg / 2, bins = new Map(), dentro = [], vai = new Float32Array(360), G = 180 / Math.PI;
  for (let i = 0; i < pos.length; i += 3) { const x = pos[i], y = pos[i + 1], z = pos[i + 2], r = Math.hypot(x, y); if (r < R * 0.9 || r > R * 1.06) continue;
    const g = Math.atan2(-x, -y) * G, d = ((g - ang + 540) % 360) - 180; const v = (Math.floor(d) + 360) % 360; if (z > vai[v]) vai[v] = z;
    if (Math.abs(d) > meia || z < z0 || z > z1) continue; const k = Math.floor(z / 2) * 1000 + Math.floor((d + 180) / 4); if (!(bins.get(k) >= r)) bins.set(k, r); dentro.push([d, z, r]); }
  const faixas = new Map(); for (const [k, r] of bins) { const f = Math.floor(k / 1000); if (!faixas.has(f)) faixas.set(f, []); faixas.get(f).push(r); }
  const pts = [...faixas].map(([f, l]) => [f * 2 + 1, l.sort((a, b) => a - b)[l.length >> 1]]); if (pts.length < 3) return null;
  const n = pts.length, mz = pts.reduce((s, p) => s + p[0], 0) / n, mr = pts.reduce((s, p) => s + p[1], 0) / n, b = pts.reduce((s, p) => s + (p[0] - mz) * (p[1] - mr), 0) / pts.reduce((s, p) => s + (p[0] - mz) ** 2, 0);
  const a = mr - b * mz;
  return { a, b, altos: dentro.filter(([, z, r]) => r - a - b * z > 0.9), limite: (d) => Math.max(...[-2, -1, 0, 1, 2].map((k) => vai[(Math.floor(d) + k + 360) % 360])) }; // vizinhos: num grau só pode não cair nenhum ponto da beirada
}
const noContorno = (c, x, y) => c.reduce((d, [ax, ay], i) => { const [bx, by] = c[(i + 1) % c.length]; return (ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !d : d; }, false);
/** Leva um ponto da logo deitada (x para a direita, y para cima, h para fora) para o corpo, que está de boca para baixo na mesa. */
export function dobra({ a, b }, ang, zc) {
  const alfa = Math.atan(Math.abs(b)), Rc = a + b * zc, k = b < 0 ? 1 : -1, reto = alfa < 1e-3, ro0 = reto ? 0 : Rc / Math.sin(alfa), A = ang * Math.PI / 180;
  return (x, y, h) => { let r, z, t; if (reto) { r = Rc + h; z = zc - y; t = x / Rc; } else { const ro = Math.hypot(ro0 + k * y, x); t = Math.atan2(x, ro0 + k * y) / Math.sin(alfa); r = ro * Math.sin(alfa) + h * Math.cos(alfa); z = zc - k * (ro - ro0) * Math.cos(alfa) + k * h * Math.sin(alfa); }
    return [-r * Math.sin(A + t), -r * Math.cos(A + t), z, t * 180 / Math.PI]; };
}

/** Abre os rebaixos. postas: [{ logo, lugar, sobe, lado, giro }]. Devolve as malhas do corpo novo, as logos já no lugar (para a prévia) e os avisos.
 *  O fundo acompanha a curva do corpo: a logo é curvada para colar. Com `leve`, só as logos: serve para arrastar um controle sem travar. */
export function encaixa(w, corpo, postas, { fundo = 0.5, folga = 0.2, leve = false } = {}) {
  const avisos = [], cortes = [], coladas = [];
  const leva = (m, f, dz) => { const g = copia(m.refineToLength(2)); for (let i = 0; i < g.pos.length; i += 3) { const q = f(g.pos[i], g.pos[i + 1], g.pos[i + 2] + dz); g.pos[i] = q[0]; g.pos[i + 1] = q[1]; g.pos[i + 2] = q[2]; } return g; };
  for (const { logo, lugar, sobe = 0, lado = 0, giro = 0 } of postas) {
    const L = LUGARES[lugar], ang = L.ang + lado, cont = contornoDaLogo(w, logo); if (!cont) { avisos.push(`${L.nome}: não consegui tirar o contorno de "${logo.nome}".`); continue; }
    const g = giro * Math.PI / 180, vira = (c) => c.map(([x, y]) => [x * Math.cos(g) - y * Math.sin(g), x * Math.sin(g) + y * Math.cos(g)]), ps = cont.map(vira), xs = ps.flat().map((p) => p[0]), ys = ps.flat().map((p) => p[1]), H = Math.max(...ys) - Math.min(...ys), meia = Math.min(70, (Math.max(...xs) - Math.min(...xs)) / 2 / (corpo.larg / 2) * 180 / Math.PI);
    const meioCorpo = pele(corpo, ang, 6, 0, 200); if (!meioCorpo) { avisos.push(`${L.nome}: ali não tem corpo para encaixar.`); continue; }
    const zc = Math.min(meioCorpo.limite(0), 68) / 2 - sobe, s = pele(corpo, ang, meia, Math.max(0, zc - H / 2), zc + H / 2); if (!s) { avisos.push(`${L.nome}: ali não tem corpo para encaixar.`); continue; }
    const f = dobra(s, ang, zc), fora = ps.flat().some(([x, y]) => { const q = f(x, y, 0); return q[2] < 0.8 || q[2] > s.limite(q[3]) - 0.8; });
    if (fora) avisos.push(`${L.nome}: a logo passa da borda do corpo. Suba, desça ou use uma menor.`); else if (s.altos.some(([d, z, r]) => ps.some((c) => noContorno(c, d * Math.PI / 180 * r, zc - z)))) avisos.push(`${L.nome}: a logo pega em cima das dobras do pano. O rebaixo corta a dobra.`);
    if (!leve) { const cs = new w.CrossSection(ps, 'Positive'), larga = cs.offset(folga, 'Round', 2, 24), bloco = larga.extrude(fundo + 6), corte = solido(w, leva(bloco, f, -fundo)); cs.delete();
    if (corte.crua) avisos.push(`${L.nome}: não consegui abrir o rebaixo de "${logo.nome}".`); else cortes.push(corte.m); }
    for (const p of logo.partes) { const q = solido(w, p); if (q.crua) continue; coladas.push({ ...leva(q.m.rotate([0, 0, giro]), f, -fundo), cor: p.cor }); q.m.delete(); }
  }
  if (!cortes.length) return { corpo: null, coladas, avisos };
  // o sólido do corpo leva quase um segundo para montar: fica guardado na própria malha até a caneca ser trocada
  const c = corpo.solido || (corpo.solido = solido(w, corpo.partes[0])); if (c.crua) { cortes.forEach((m) => m.delete()); return { corpo: null, coladas: [], avisos: ['A malha do corpo tem falhas: não dá para abrir o rebaixo nele.'] }; }
  let m = c.m; for (const k of cortes) m = m.subtract(k); const r = copia(m); cortes.forEach((k) => k.delete()); return { corpo: [r, ...corpo.partes.slice(1)], coladas, avisos };
}
