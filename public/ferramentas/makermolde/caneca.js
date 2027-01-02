// Caneca completa (29/12/2026, só na conta do dono): corpo, base e aro num arquivo só. Conta pura, sem tela.
// O modelo da caneca NÃO mora aqui nem em public/: a licença proíbe distribuir. A pessoa escolhe o caneca-<time>.3mf no computador,
// ele fica só na memória da página, e o arquivo novo sai desse mesmo projeto: troca o aro, as cores e aplica o padrão de impressão.
// Teste: src/makermolde.caneca.test.js (com uma caneca de mentira, feita no próprio teste).
import { VEZES, transf, atributo, eixo } from './peca.js';
import { malhaXML, chaves, linha } from './motor.js';
import { solido } from './peca.js';

/** Padrão aprovado pelo dono em 27/12/2026: forte primeiro, depois rápido. Vai no corpo e na base. */
export const PADRAO = { layer_height: 0.24, sparse_infill_pattern: 'gyroid', outer_wall_speed: 150, inner_wall_speed: 300, sparse_infill_speed: 270, internal_solid_infill_speed: 250, brim_type: 'no_brim' };
const ARO = '3D/Objects/aro-makermolde.model', BASE = '3D/Objects/base-makermolde.model', CORPO = '3D/Objects/corpo-makermolde.model', X = '<?xml version="1.0" encoding="UTF-8"?>\n', PASSO = 1.2;
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const meta = (b, k) => { const m = new RegExp(`<metadata key="${k}" value="([^"]*)"`).exec(b); return m ? m[1] : ''; };
const cabeca = (b) => b.split(/<part\b/)[0];
/** Troca (ou põe) uma chave no começo do objeto, sem mexer nas partes. */
const poe = (b, k, v) => { const c = cabeca(b), r = new RegExp(`(<metadata key="${k}" value=")[^"]*(")`); return (r.test(c) ? c.replace(r, `$1${v}$2`) : c.replace(/(<object\b[^>]*>)/, `$1\n    <metadata key="${k}" value="${v}"/>`)) + b.slice(c.length); };
const cor6 = (c) => String(c).slice(0, 7).toLowerCase();
const NOMES = { padrao: 'Padrão' };
const NAOE = 'Não achei a base e o corpo nesse arquivo. Escolha o caneca-<time>.3mf, da pasta do time.';

/** Peça girada na mesa: gira de volta até a alça ficar para trás (+y), para a prévia montar e a largura da boca sair certa. */
function alinha(ps) {
  const { pos, ix } = ps[0]; let x0 = 1e9, y0 = 1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < pos.length; i += 3) { x0 = Math.min(x0, pos[i]); y0 = Math.min(y0, pos[i + 1]); z0 = Math.min(z0, pos[i + 2]); z1 = Math.max(z1, pos[i + 2]); }
  const p = new Float32Array(pos.length); for (let i = 0; i < p.length; i += 3) { p[i] = pos[i] - x0 + 1; p[i + 1] = pos[i + 1] - y0 + 1; p[i + 2] = pos[i + 2] - z0; }
  const c = eixo(p, ix, z1 - z0); if (!c) return;
  let D = 0; for (let i = 0; i < p.length; i += 3) D = Math.max(D, Math.hypot(p[i] - c[0], p[i + 1] - c[1]));
  let sx = 0, sy = 0; for (let i = 0; i < p.length; i += 3) { const dx = p[i] - c[0], dy = p[i + 1] - c[1]; if (Math.hypot(dx, dy) > D * 0.8) { sx += dx; sy += dy; } }
  const g = Math.atan2(sx, sy); if (Math.abs(g) < 0.03) return; const co = Math.cos(g), se = Math.sin(g);
  for (const { pos: q } of ps) for (let i = 0; i < q.length; i += 3) { const x = q[i], y = q[i + 1]; q[i] = x * co - y * se; q[i + 1] = x * se + y * co; }
}
function malhaDe(b) {
  const nv = b.split('<vertex ').length - 1, nt = b.split('<triangle ').length - 1, pos = new Float32Array(nv * 3), ix = new Uint32Array(nt * 3); let k = 0;
  for (const m of b.matchAll(/<vertex [^>]*?x="([^"]*)"[^>]*?y="([^"]*)"[^>]*?z="([^"]*)"/g)) { pos[k++] = +m[1]; pos[k++] = +m[2]; pos[k++] = +m[3]; }
  let j = 0; for (const m of b.matchAll(/<triangle [^>]*?v1="(\d+)"[^>]*?v2="(\d+)"[^>]*?v3="(\d+)"/g)) { ix[j++] = +m[1]; ix[j++] = +m[2]; ix[j++] = +m[3]; }
  return k === pos.length && j === ix.length ? { pos, ix } : null;
}

/** Abre um projeto do fatiador (.3mf): objetos, itens, placas, cores e as malhas de cada objeto, lidas só quando alguém pede. */
export function abreProjeto(dados, { unzipSync, texto }, nada) {
  const u8 = new Uint8Array(dados); let zip;
  if (u8[0] !== 0x50 || u8[1] !== 0x4b) return { erro: nada };
  try { zip = unzipSync(u8, { filter: (f) => /^(3D\/[^/]+\.model|Metadata\/[^/]+\.(config|xml)|\[Content_Types\]\.xml)$/.test(f.name) }); } catch { return { erro: 'Esse .3mf está quebrado. Escolha de novo ou salve pelo fatiador.' }; }
  const raiz = zip['3D/3dmodel.model'] && texto(zip['3D/3dmodel.model']), conf = zip['Metadata/model_settings.config'] && texto(zip['Metadata/model_settings.config']);
  let proj; try { proj = JSON.parse(texto(zip['Metadata/project_settings.config'])); } catch { proj = null; }
  if (!raiz || !conf || !proj || !Array.isArray(proj.filament_colour)) return { erro: nada };
  const objs = new Map(), itens = new Map(), placas = [...conf.matchAll(/<plate>[\s\S]*?<\/plate>/g)].map((m) => m[0]), placaDe = new Map();
  for (const m of raiz.matchAll(/<object\b[^>]*\bid="(\d+)"[^>]*>[\s\S]*?<\/object>/g)) objs.set(m[1], m[0]);
  for (const m of raiz.matchAll(/<item\b[^>]*>/g)) itens.set(atributo(m[0], 'objectid'), m[0]);
  placas.forEach((p, i) => { for (const m of p.matchAll(/key="object_id" value="(\d+)"/g)) placaDe.set(m[1], i); });
  const confs = [...conf.matchAll(/<object id="(\d+)">[\s\S]*?<\/object>/g)].map((m) => ({ id: m[1], b: m[0], nome: meta(cabeca(m[0]), 'name') })).filter((o) => objs.has(o.id) && itens.has(o.id));
  const cores = proj.filament_colour.map(cor6), pecas = {}, feitas = new Map(), textos = new Map();
  const bytes = (n) => { if (!(n in pecas)) Object.assign(pecas, { [n]: null }, unzipSync(u8, { filter: (f) => f.name === n })); return pecas[n]; };
  const malha = (arq, id) => { const k = `${arq}#${id}`; if (feitas.has(k)) return feitas.get(k); if (!textos.has(arq)) textos.set(arq, arq ? bytes(arq) && texto(bytes(arq)) : raiz);
    const t = textos.get(arq) || '', b = t.split(/<object\b/).slice(1).find((q) => atributo(q.slice(0, q.indexOf('>')), 'id') === id), r = b && malhaDe(b.slice(0, b.indexOf('</object>'))); feitas.set(k, r || null); return r; };
  // troca de cor por altura, feita na régua do fatiador: vale para a mesa inteira
  const xml = zip['Metadata/custom_gcode_per_layer.xml'] ? texto(zip['Metadata/custom_gcode_per_layer.xml']) : '', regua = new Map([...xml.matchAll(/<plate>[\s\S]*?<\/plate>/g)].map(([p]) => [+(/<plate_info id="(\d+)"/.exec(p) || [])[1] - 1, [...p.matchAll(/<layer\b[^>]*>/g)].map(([l]) => ({ z: +atributo(l, 'top_z'), cor: atributo(l, 'gcode') === 'tool_change' && cores[+atributo(l, 'extruder') - 1] })).filter((q) => q.cor).sort((a, b) => a.z - b.z)]));
  const trocas = (id) => regua.get(placaDe.get(id)) || [];
  /** As partes de um objeto, no lugar em que estão na mesa: [{ pos, ix, cor }]. Modificador e parte negativa ficam de fora. */
  const partesDe = (o) => { const T = transf(itens.get(o.id)), ps = [];
    for (const c of objs.get(o.id).matchAll(/<component\b[^>]*>/g)) { const id = atributo(c[0], 'objectid'), parte = new RegExp(`<part id="${id}" subtype="([^"]*)"[\\s\\S]*?</part>`).exec(o.b); if (parte && parte[1] !== 'normal_part') continue;
      const m = malha((atributo(c[0], 'path') || '').replace(/^\//, ''), id); if (!m) return null; const M = VEZES(transf(c[0]), T), p = new Float32Array(m.pos.length);
      for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) p[i + k] = m.pos[i] * M[k] + m.pos[i + 1] * M[3 + k] + m.pos[i + 2] * M[6 + k] + M[9 + k];
      ps.push({ pos: p, ix: m.ix, cor: cores[(+(parte && meta(parte[0], 'extruder')) || +meta(cabeca(o.b), 'extruder') || 1) - 1] || cores[0] }); }
    return ps.length && ps[0].ix.length ? ps : null; };
  return { zip, raiz, proj, objs, itens, placas, placaDe, confs, cores, partesDe, trocas, bytes };
}
/** Menor e maior ponto de uma lista de malhas. */
export const limites = (l) => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const { pos } of l) for (let i = 0; i < pos.length; i++) { const k = i % 3; if (pos[i] < a[k]) a[k] = pos[i]; if (pos[i] > b[k]) b[k] = pos[i]; } return [a, b]; };

/** Lê o projeto da caneca. Devolve os modelos (um por conjunto de base, corpo e aro), as cores e as malhas para a prévia. */
export function lerCaneca(dados, leitor) {
  const pj = abreProjeto(dados, leitor, NAOE); if (pj.erro) return pj; const { zip, raiz, proj, objs, itens, placas, placaDe, confs, cores, partesDe, bytes } = pj;
  const de = (r) => confs.filter((o) => r.test(o.nome)), bases = de(/^base\b/i), corpos = de(/^(corpo|meio)\b/i), aros = de(/^aro\b/i);
  if (!bases.length || !corpos.length) return { erro: NAOE };
  const corDe = (o) => (o && cores[(+meta(cabeca(o.b), 'extruder') || 1) - 1]) || cores[0];
  const area = (proj.printable_area || []).flatMap((p) => String(p).split('x').map(Number)).filter(Number.isFinite), mesa = area.length ? Math.max(...area) : 256;
  const modelos = corpos.map((corpo, i) => {
    const base = bases[Math.min(i, bases.length - 1)], aro = aros[i], placa = placas[placaDe.get(corpo.id)], antes = /^(.*?)\s+-\s+/.exec(placa ? meta(placa, 'plater_name') : '');
    const cs = { corpo: corDe(corpo), base: corDe(base), aro: aro ? corDe(aro) : corDe(base) };
    return { nome: antes ? NOMES[antes[1].toLowerCase()] || antes[1] : `Modelo ${i + 1}`, base, corpo, cores: { ...cs, nome: [cs.corpo, cs.base, ...cores].find((c) => c !== cs.aro) || cs.aro } };
  });
  const prontas = new Map();
  /** A peça como vai para a mesa, apoiada em z = 0 e com o centro da boca em x = y = 0. A alça fica para trás (+y). */
  const inteira = (o) => { if (prontas.has(o.id)) return prontas.get(o.id); const ps = partesDe(o); if (!ps) return null;
    alinha(ps); const [a, b] = limites(ps.slice(0, 1)), z = limites(ps)[0][2], cx = (a[0] + b[0]) / 2, cy = a[1] + (b[0] - a[0]) / 2; // a largura em x é a da parte redonda; a alça só aumenta o y
    for (const { pos } of ps) for (let i = 0; i < pos.length; i += 3) { pos[i] -= cx; pos[i + 1] -= cy; pos[i + 2] -= z; }
    const r = { partes: ps, larg: b[0] - a[0], H: b[2] - a[2], fim: b[1] - cy }; prontas.set(o.id, r); return r; };
  for (const m of modelos) { m.malhas = { base: inteira(m.base), corpo: inteira(m.corpo) }; if (!m.malhas.base || !m.malhas.corpo) return { erro: NAOE }; }
  const avisos = modelos.some((m) => /subtype="modifier_part"/.test(m.corpo.b)) ? ['O corpo tem uma caixa modificadora. Ela corta a alça: apague no fatiador antes de imprimir.'] : [];
  return { app: (/<metadata name="Application">[^<]*<\/metadata>/.exec(raiz) || [''])[0], modelos, cores, mesa, proj, avisos, zip, objs, itens, placaDe, nPlacas: placas.length, slice: zip['Metadata/slice_info.config'], bytes };
}

/** O diâmetro de fora do aro para esse corpo: um dos tamanhos conhecidos ou, se for outro, o do corpo mais 0,1 mm. */
export function foraDoCorpo(larg, corpos) { const c = corpos.find(([d]) => Math.abs(d - larg - 0.05) <= 0.16); return c ? c[0] : Math.round((larg + 0.1) * 10) / 10; }
/** Altura em que a boca fica com a caneca montada. Medida encostando as malhas da original, com os pinos nos furos: 128,55 mm para base de 117,35. */
export const alturaMontada = (base) => base.H * 1.0955;
/** Só na prévia: com os pinos nos furos, a ponta da alça da base passa 2 mm da do corpo. Acerta a base de arquivo em que o texto entrou na conta do centro. */
export const acertoBase = (m) => m.corpo.fim + 2 - m.base.fim;
/** O corpo imprime de boca para baixo. Para ver montado, vira em volta do eixo y (a alça continua atrás). */
export function montado(corpo, topo) { return corpo.partes.map(({ pos, ix }) => { const p = new Float32Array(pos.length); for (let i = 0; i < p.length; i += 3) { p[i] = -pos[i]; p[i + 1] = pos[i + 1]; p[i + 2] = topo - pos[i + 2]; } return { pos: p, ix }; }); }

/* ---------- a base: fundo por dentro e partes de cor ---------- */
/** Onde a base muda de cor, em fração da altura: até a faixa texturizada, e dela até o pano e a alça. Medido na original (18 e 22,3 de 117,35 mm).
 *  O corte é na horizontal, no fim de uma camada: a cor troca uma vez por divisa, e nenhuma parede fica cortada no meio. */
const DIVISAS = [18 / 117.35, 22.3 / 117.35], camadaCerta = (z) => 0.2 + Math.round((z - 0.2) / PADRAO.layer_height) * PADRAO.layer_height;
export const divisas = (H) => DIVISAS.map((f) => camadaCerta(f * H));
/** O chão por dentro da base e o desenho gravado nele, se tiver: altura do chão, fundo do desenho e o raio que ele ocupa. */
export function chao({ pos, ix }, H, larg) {
  const area = new Map(), raio = new Map(), alt = new Map(), R = larg * 0.4;
  for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3], z = pos[a + 2]; if (z < H * 0.15 || z > H * 0.35 || Math.abs(pos[b + 2] - z) > 0.01 || Math.abs(pos[c + 2] - z) > 0.01) continue;
    const n = (pos[b] - pos[a]) * (pos[c + 1] - pos[a + 1]) - (pos[b + 1] - pos[a + 1]) * (pos[c] - pos[a]), r = Math.max(...[a, b, c].map((k) => Math.hypot(pos[k], pos[k + 1]))); if (n <= 0 || Math.min(...[a, b, c].map((k) => Math.hypot(pos[k], pos[k + 1]))) > R) continue;
    const k = Math.round(z * 20); area.set(k, (area.get(k) || 0) + n / 2); alt.set(k, z); raio.set(k, Math.max(raio.get(k) || 0, r)); }
  const planos = [...area].filter(([, a]) => a > 100).sort((a, b) => b[0] - a[0]); if (!planos.length) return null;
  const z = alt.get(planos[0][0]), baixo = planos.find(([k]) => z - k / 20 > 0.3 && z - k / 20 < 4);
  return { z, fundo: baixo ? alt.get(baixo[0]) : null, raio: baixo ? raio.get(baixo[0]) : 0, livre: raio.get(planos[0][0]) };
}
/** Texto em arco, lido de frente (a alça fica do lado de lá), com um anel em volta. Cabe no raio dado. */
export function marcaRedonda(w, fonte, texto, R) {
  const t = texto.trim().toUpperCase(); if (!t) return null; const n = 96, disco = (r) => w.CrossSection.circle(r, n);
  let h = Math.min(9, R * 0.3), ls, volta; for (;; h -= 0.5) { const q = [...t].map((c) => (c === ' ' ? { w: h * 0.45 } : linha(w, fonte, c, h, 0))); ls = q; volta = q.reduce((s, l) => s + l.w + h * 0.16, 0) / (R - 3 - h); if (volta < 4.9 || h <= 3) break; }
  const alto = linha(w, fonte, 'H', h, 0), r = R - 3 - h; let a = volta / 2, cs = disco(R).subtract(disco(R - 1.2));
  for (const l of ls) { const p = (l.w + h * 0.16) / r; a -= p / 2; if (l.cs) cs = cs.add(l.cs.translate([0, r + h / 2 + ((l.base ?? 0) - alto.base)]).rotate(a * 180 / Math.PI)); a -= p / 2; }
  return cs;
}
export const copia = (m) => { const g = m.getMesh(), pos = new Float32Array(g.numVert * 3); for (let i = 0; i < g.numVert; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = g.vertProperties[i * g.numProp + k]; return { pos, ix: new Uint32Array(g.triVerts) }; };
/** A base pronta: fundo do arquivo, liso ou com a marca, em 3 partes de cor. Devolve só malhas, para guardar fora da memória do motor.
 *  O corte em partes é feito uma vez por base; mudar o fundo só refaz a parte de cima. inteira(w) junta tudo numa peça só, na hora de salvar. */
export function fazBase(w, base, { fundo = 'arquivo', marca = '', fonte = null } = {}) {
  const [a, b] = divisas(base.H); if (!base.corte) { const s = solido(w, base.partes[0]); base.corte = s.crua ? 'crua' : [s.m.trimByPlane([0, 0, -1], -a), s.m.trimByPlane([0, 0, 1], a).trimByPlane([0, 0, -1], -b), s.m.trimByPlane([0, 0, 1], b)].map(copia); if (!s.crua) s.m.delete(); }
  if (base.corte === 'crua') return { inteira: () => base.partes[0], zonas: null, aviso: 'A malha da base tem falhas: ela sai como está no arquivo, com uma cor só.' };
  let aviso = '', muda = null;
  if (fundo !== 'arquivo') { const c = chao(base.partes[0], base.H, base.larg);
    if (!c || (c.fundo ?? c.z) - 0.4 < b) aviso = 'Não achei o fundo da base: ele sai como está no arquivo.';
    else muda = (m) => { if (c.fundo !== null) m = m.add(w.Manifold.cylinder(c.z - c.fundo + 0.4, c.raio + 0.6, c.raio + 0.6, 128).translate([0, 0, c.fundo - 0.4]));
      const d = fundo === 'marca' && fonte ? marcaRedonda(w, fonte, marca, Math.min(33, c.livre - 4)) : null; return d ? m.subtract(d.extrude(1.5).translate([0, 0, c.z - 0.72])) : m; }; } // 3 camadas de fundo: lê bem e não fura
  const faz = (malha) => { if (!muda) return malha; const s = solido(w, malha), r = copia(muda(s.m)); s.m.delete(); return r; };
  let toda = null; return { zonas: [base.corte[0], base.corte[1], faz(base.corte[2])], inteira: () => (toda = toda || faz(base.partes[0])), aviso };
}
/** Malha guardada, no jeito que o motor escreve no arquivo. */
const comoPeca = ({ pos, ix }) => ({ getMesh: () => ({ numProp: 3, numVert: pos.length / 3, vertProperties: pos, triVerts: ix }) });

/** Cada cor num lugar do AMS. Cor que o arquivo já tem fica onde está; a nova entra num lugar que sobrou. */
export function lugares(doArquivo, usadas) {
  const quer = [...new Set(usadas.map(cor6))], cores = doArquivo.map(cor6), slots = new Map();
  if (quer.length > cores.length) return { erro: `São ${quer.length} cores e o arquivo tem ${cores.length} lugares de filamento. Repita alguma cor.` };
  for (const c of quer) if (cores.includes(c)) slots.set(c, cores.indexOf(c) + 1);
  const livres = cores.map((_, i) => i + 1).filter((n) => ![...slots.values()].includes(n));
  for (const c of quer) if (!slots.has(c)) { const n = livres.shift(); slots.set(c, n); cores[n - 1] = c; }
  return { slots, cores };
}

/** O projeto novo: base, corpo e aro, um por mesa, no lugar e com o perfil do arquivo da pessoa. aro: objeto do motor, com a peça e o nome. */
export function arquivoCaneca(zipSync, texto8, lida, { modelo, cores, paredes = 3, aro, cfgAro, titulo, base = null, corpo = null }) {
  const m = lida.modelos[modelo], P = aro.partes.map((p) => ({ ...p, cor6: cor6(p.cor === 'P' ? cores.aro : p.hex || cores.nome) })), L = lugares(lida.cores, [cores.corpo, cores.base, cores.faixa || cores.base, cores.baixo || cores.base, cores.letras || cores.base, cores.aro, ...P.map((p) => p.cor6)]);
  if (L.erro) return L;
  const slot = (c) => L.slots.get(cor6(c)), passo = lida.mesa * PASSO, col = 2, uuid = () => crypto.randomUUID();
  const lugar = (n) => [(n % col) * passo, -Math.floor(n / col) * passo], colA = Math.max(1, Math.ceil(Math.sqrt(lida.nPlacas)));
  // A base fica sempre com 3 paredes: é ela que segura quase toda a alça. "paredes" vale para o corpo.
  // corpo e base: o objeto do arquivo, com a cor escolhida e o padrão de impressão
  const muda = (o, c, voltas) => { let b = poe(o.b, 'extruder', slot(c)); for (const [k, v] of Object.entries({ ...PADRAO, wall_loops: voltas })) b = poe(b, k, v);
    const h = cabeca(b); return h + b.slice(h.length).replace(/(<metadata key="extruder" value=")\d+(")/g, `$1${slot(c)}$2`); };
  const ficam = [m.base, m.corpo], maior = Math.max(...[...lida.objs.keys()].map(Number)), oid = maior + 1, pid = (i) => maior + 2 + i;
  const item = (o, n) => { const s = lida.itens.get(o.id), t = transf(s).slice(), a = lida.placaDe.get(o.id) || 0, [x, y] = lugar(n); t[9] += x - (a % colA) * passo; t[10] += y + Math.floor(a / colA) * passo; return s.replace(/transform="[^"]*"/, `transform="${t.map((q) => +q.toFixed(6)).join(' ')}"`); };
  // base refeita (fundo ou cores por parte): mesmas chaves do arquivo, com as malhas novas
  const zs = [['Parte de baixo', cores.baixo], ['Faixa texturizada', cores.faixa], ['Pano e alça', cores.base]].map(([n, c]) => [n, c || cores.base]), letras = cores.letras || cores.base, umaCor = zs.every(([, c]) => cor6(c) === cor6(cores.base));
  const PB = base ? [...(umaCor || !base.zonas ? [{ nome: 'Base', cor: cores.base, m: base.inteira() }] : base.zonas.map((m, i) => ({ nome: zs[i][0], cor: zs[i][1], m }))), ...m.malhas.base.partes.slice(1).map((p) => ({ nome: 'Letras', cor: letras, m: p }))] : null, bid = (i) => maior + 50 + i, cid = (i) => maior + 90 + i;
  const [ax, ay] = lugar(2), md = (k, v) => `<metadata key="${k}" value="${esc(v)}"/>`;
  const objAro = () => novoObj(oid, ARO, P.map((_, i) => pid(i)));
  const confAro = `<object id="${oid}">${md('name', aro.nome || 'Aro')}${Object.entries({ ...chaves(cfgAro, 'ams'), extruder: slot(cores.aro), brim_type: 'no_brim' }).map(([k, v]) => md(k, v)).join('')}${P.map((p, i) => `<part id="${pid(i)}" subtype="normal_part">${md('name', p.nome)}${md('extruder', slot(p.cor6))}</part>`).join('')}</object>`;
  const placa = (id, n, nome) => `<plate>${md('plater_id', n + 1)}${md('plater_name', nome)}${md('locked', 'false')}<model_instance>${md('object_id', id)}${md('instance_id', 0)}${md('identify_id', 100 + n)}</model_instance></plate>`;
  const meio = lida.mesa / 2, centroY = (m.malhas.base.fim - m.malhas.base.larg / 2) / 2; // a alça passa para trás: o meio da peça não é o meio da boca
  const confBase = PB ? cabeca(poe(muda(m.base, cores.base, 3), 'interface_shells', 0)) + PB.map((p, i) => `<part id="${bid(i)}" subtype="normal_part">${md('name', p.nome)}${md('extruder', slot(p.cor))}</part>`).join('') + '</object>' : muda(m.base, cores.base, 3);
  const novoObj = (id, arq, ids) => `<object id="${id}" p:UUID="${uuid()}" type="model"><components>${ids.map((i) => `<component p:path="/${arq}" objectid="${i}" p:UUID="${uuid()}" transform="1 0 0 0 1 0 0 0 1 0 0 0"/>`).join('')}</components></object>`;
  const objBase = PB ? novoObj(m.base.id, BASE, PB.map((_, i) => bid(i))) : lida.objs.get(m.base.id);
  const itemBase = PB ? `<item objectid="${m.base.id}" p:UUID="${uuid()}" transform="1 0 0 0 1 0 0 0 1 ${meio} ${+(meio - centroY).toFixed(3)} 0" printable="1"/>` : item(m.base, 0);
  // corpo refeito (com o encaixe das logos): mesmas chaves do arquivo, numa malha só
  const mc = m.malhas.corpo, [cx, cy] = lugar(1), confCorpo = corpo ? `${cabeca(muda(m.corpo, cores.corpo, paredes))}${corpo.map((_, i) => `<part id="${cid(i)}" subtype="normal_part">${md('name', i ? 'Detalhe do corpo' : 'Corpo com encaixe da logo')}${md('extruder', slot(cores.corpo))}</part>`).join('')}</object>` : muda(m.corpo, cores.corpo, paredes);
  const objCorpo = corpo ? novoObj(m.corpo.id, CORPO, corpo.map((_, i) => cid(i))) : lida.objs.get(m.corpo.id), itemCorpo = corpo ? `<item objectid="${m.corpo.id}" p:UUID="${uuid()}" transform="1 0 0 0 1 0 0 0 1 ${cx + meio} ${+(cy + meio - (mc.fim - mc.larg / 2) / 2).toFixed(3)} 0" printable="1"/>` : item(m.corpo, 1);
  const NS = 'unit="millimeter" xml:lang="pt-BR" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021" xmlns:p="http://schemas.microsoft.com/3dmanufacturing/production/2015/06" requiredextensions="p"';
  const REL = 'http://schemas.openxmlformats.org/package/2006/relationships', TIPO = 'http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel', usados = [...new Set(ficam.filter((o) => (o === m.base ? !PB : !corpo)).flatMap((o) => [...lida.objs.get(o.id).matchAll(/<component\b[^>]*>/g)].map((c) => (atributo(c[0], 'path') || '').replace(/^\//, ''))).filter(Boolean))];
  const proj = { ...lida.proj };
  for (const k of ['filament_colour', 'filament_colour_info']) if (Array.isArray(proj[k]) && proj[k].length === L.cores.length) proj[k] = proj[k].map((c, i) => (cor6(c) === L.cores[i] ? c : L.cores[i].toUpperCase()));
  const a = {
    '[Content_Types].xml': lida.zip['[Content_Types].xml'],
    '_rels/.rels': `${X}<Relationships xmlns="${REL}"><Relationship Target="/3D/3dmodel.model" Id="rel-1" Type="${TIPO}"/></Relationships>`,
    '3D/_rels/3dmodel.model.rels': `${X}<Relationships xmlns="${REL}">${[...usados, ARO, ...(PB ? [BASE] : []), ...(corpo ? [CORPO] : [])].map((n, i) => `<Relationship Target="/${n}" Id="rel-${i + 1}" Type="${TIPO}"/>`).join('')}</Relationships>`,
    '3D/3dmodel.model': `${X}<model ${NS}>\n${lida.app}<metadata name="BambuStudio:3mfVersion">1</metadata><metadata name="Title">${esc(titulo)}</metadata>\n<resources>${objBase}\n${objCorpo}${objAro()}</resources>\n<build>${itemBase}${itemCorpo}<item objectid="${oid}" p:UUID="${uuid()}" transform="1 0 0 0 1 0 0 0 1 ${ax + lida.mesa / 2} ${ay + lida.mesa / 2} 0" printable="1"/></build>\n</model>`,
    [ARO]: `${X}<model ${NS}><metadata name="BambuStudio:3mfVersion">1</metadata><resources>${P.map((p, i) => `<object id="${pid(i)}" p:UUID="${uuid()}" type="model">${malhaXML(p.m, p.costura)}</object>`).join('')}</resources><build/></model>`,
    ...(PB ? { [BASE]: `${X}<model ${NS}><metadata name="BambuStudio:3mfVersion">1</metadata><resources>${PB.map((p, i) => `<object id="${bid(i)}" p:UUID="${uuid()}" type="model">${malhaXML(comoPeca(p.m))}</object>`).join('')}</resources><build/></model>` } : {}),
    ...(corpo ? { [CORPO]: `${X}<model ${NS}><metadata name="BambuStudio:3mfVersion">1</metadata><resources>${corpo.map((p, i) => `<object id="${cid(i)}" p:UUID="${uuid()}" type="model">${malhaXML(comoPeca(p))}</object>`).join('')}</resources><build/></model>` } : {}),
    'Metadata/model_settings.config': `${X}<config>\n${confBase}\n${confCorpo}\n${confAro}${placa(m.base.id, 0, 'Base')}${placa(m.corpo.id, 1, 'Corpo')}${placa(oid, 2, 'Aro')}</config>`,
    'Metadata/project_settings.config': JSON.stringify(proj, null, 4),
    ...(lida.slice ? { 'Metadata/slice_info.config': lida.slice } : {}),
    ...Object.fromEntries(usados.map((n) => [n, lida.bytes(n)])),
  };
  return { dados: zipSync(Object.fromEntries(Object.entries(a).map(([k, v]) => [k, typeof v === 'string' ? texto8(v) : v])), { level: 6 }), slots: L.slots };
}
