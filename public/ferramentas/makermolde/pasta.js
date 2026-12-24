// Minha pasta (24/12/2026, dono): catálogo dos STL e 3MF que já estão no computador, sem enviar nada para a internet.
// Aqui ficam as contas (ler a foto de dentro do 3MF, sugerir nome e categoria, juntar escolhas); a tela mora em pasta.html.
// Teste: src/makermolde.pasta.test.js
export const ARQ_CATALOGO = 'catalogo-makermolde.json';
export const TIPOS = /\.(3mf|stl)$/i;
// Tipo da peça, com um símbolo para reconhecer de relance. São os mesmos nomes das pastas (24/12/2026, dono).
export const CATEGORIAS = ['🔑 Chaveiros', '🐙 Articulados', '🎲 Brinquedos e antiestresse', '🚀 Lançadores e voadores', '🍺 Canecas e porta-latas', '🧲 Suportes', '📦 Caixas e organizadores', '🖼️ Quadros e placas', '🌿 Vasos e decoração', '🍪 Cozinha e casa', '🎄 Natal', '🙏 Religioso', '🏆 Troféus', '⚽ Times', '🎬 Personagens', '👤 Clientes', '🔧 Oficina', '🧪 Testes', '💡 Meus projetos', '🏠 Pessoal', '❓ Sem nome', '🗄️ Arquivo'];
/** Aviso de venda, lido do catálogo ou do começo do nome do arquivo. */
export const AVISOS = { licenca: ['Sem licença', /^SEM LICENÇA - /], marca: ['Marca', /^MARCA - /], conferir: ['Conferir origem', /^CONFERIR - /] };
export const avisoDoNome = (n) => Object.keys(AVISOS).find((k) => AVISOS[k][1].test(n.normalize('NFC'))) || '';
export const DECISOES = { fica: 'Fica', duvida: 'Em dúvida', sai: 'Não fica' };
export const TESTES = { '': 'Ainda não testei', bom: 'Imprimiu bem', ajustar: 'Precisa de ajuste' };

const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Marca, time ou personagem com dono: serve para uso próprio, mas não vai para o sistema de outras pessoas. */
const MARCAS = /flamengo|adidas|\bcrf\b|corinth?ian|palmeiras|palestra|\bsantos\b|sao.?paulo|spfc|vasco|gremio|internacional|cruzeiro|atletico|athletico|\bbahia\b|botafogo|fluminense|\bflu\b|coritiba|chapecoense|mirassol|bragantino|red.?bull|\bvitoria\b|\bremo\b|selecao.brasileira|\bcbf\b|\bsep\b|campeonato|\btimes?\b|star.?wars|darth|tie.?fighter|x-wing|grogu|spider|batman|pokemon|harry|hogwarts|toy.?story|bluey|stitch|sonic|pac.?man|groot|light.?fury|hello.?kit|stranger|\bgta|bucks|\bapple\b|volvo|ikea/;
export const temMarca = (s) => MARCAS.test(semAcento(s).replace(/[_+]/g, ' '));

const REGRAS = [
  ['👤 Clientes', /(^|\/)(clientes|pedidos|personalizados)\//], ['🧪 Testes', /(^|\/)(testes?( de impress\w*)?|_testes|torre de purga[^/]*)\/|ironing|anel-teste/],
  ['🍺 Canecas e porta-latas', /caneca|koozie|camisinha|copo|\bmug\b|\baro-|emblema/], ['🎄 Natal', /natal|christmas|snowman|presepio|gnom|twistm|helix.?tree/], ['🙏 Religioso', /religios|jesus|maria\b|holy|senhora|aparecida|cruz\b|rogai|ore\b.*confie|noe\b/],
  ['🏆 Troféus', /trofe|trophy/], ['⚽ Times', /times? de futebol|flamengo|campeonato/], ['🔑 Chaveiros', /chaveiro|keychain|key.?ring|llavero/], ['🐙 Articulados', /articulad|flexi/], ['🎲 Brinquedos e antiestresse', /brinquedo|infantil|fidget|\btoy/],
  ['🎬 Personagens', /tematicos|star wars|\bgta|harry|stranger|pokemon/], ['🔧 Oficina', /utilitario|filament|marcenaria|furadeira|esquadro|kobra|spool|glue|\bpoop/], ['🖼️ Quadros e placas', /letras|\bsign\b|placa/],
  ['🌿 Vasos e decoração', /decora|vaso|vase|planter|flower|incens|litho/], ['🧲 Suportes', /suporte|holder|organizador|stand|porta|cable|cabo|bandeja|acessorio/], ['🍪 Cozinha e casa', /utensilio|bolacha|cookie|bottle|garrafa|coaster|towel/],
];
export const sugerirCategoria = (caminho) => { const c = semAcento(caminho).replace(/[_+]/g, ' '); return (REGRAS.find(([, r]) => r.test(c)) || ['❓ Sem nome'])[0]; };
/** Nome legível a partir do arquivo: "Dog+Paw_v2 (1).3mf" vira "Dog Paw v2". */
export function nomeLimpo(arquivo) {
  const n = arquivo.normalize('NFC').replace(/^(SEM LICENÇA|MARCA|CONFERIR) - /, '').replace(/(\.(3mf|stl|step))+$/i, '').replace(/[_+]+/g, ' ').replace(/\s*\(\d+\)$/, '').replace(/^obj \d+ /i, '').replace(/([a-zà-ú\d])-(?=[a-zà-ú\d])/gi, '$1 ').replace(/\s+/g, ' ').trim();
  return n ? n[0].toUpperCase() + n.slice(1) : arquivo;
}
export const licenca = (l) => (!l ? '' : /exclusive/i.test(l) ? 'Só uso pessoal (MakerWorld)' : /standard digital/i.test(l) ? 'Só uso pessoal' : /nc/i.test(l) ? 'Não pode vender' : /cc0/i.test(l) ? 'Livre' : /^(cc )?by(-sa|-nd)?$/i.test(l.trim()) ? 'Pode vender com crédito' : l.slice(0, 40));

/** Lista de dentro do zip sem ler o arquivo inteiro: um 3MF de 100 MB mostra a foto lendo só uns poucos KB. */
export async function indiceZip(blob) {
  const fim = new DataView(await blob.slice(Math.max(0, blob.size - 66000)).arrayBuffer()); let i = fim.byteLength - 22; while (i >= 0 && fim.getUint32(i, true) !== 0x06054b50) i--;
  if (i < 0) throw new Error('não é zip');
  const tam = fim.getUint32(i + 12, true), ini = fim.getUint32(i + 16, true), d = new DataView(await blob.slice(ini, ini + tam).arrayBuffer()), t = new TextDecoder(), L = [];
  for (let p = 0; p + 46 <= d.byteLength && d.getUint32(p, true) === 0x02014b50;) { const n = d.getUint16(p + 28, true), x = d.getUint16(p + 30, true), c = d.getUint16(p + 32, true);
    L.push({ nome: t.decode(new Uint8Array(d.buffer, p + 46, n)), metodo: d.getUint16(p + 10, true), comp: d.getUint32(p + 20, true), real: d.getUint32(p + 24, true), em: d.getUint32(p + 42, true) }); p += 46 + n + x + c; }
  return L;
}
export async function abrirEntrada(blob, e, inflar, ate = Infinity) {
  const h = new DataView(await blob.slice(e.em, e.em + 30).arrayBuffer()), a = e.em + 30 + h.getUint16(26, true) + h.getUint16(28, true), d = new Uint8Array(await blob.slice(a, a + Math.min(e.comp, ate)).arrayBuffer());
  return e.metodo === 0 ? d : inflar(d, e);
}
export const fotoDo3mf = (L) => ['Metadata/plate_1.png', /thumbnail_middle\.png$/i, /thumbnail[^/]*\.(png|jpe?g)$/i, /plate_\d+\.png$/i, /\.(png|jpe?g|webp)$/i].map((q) => L.find((e) => e.real > 0 && (typeof q === 'string' ? e.nome === q : q.test(e.nome)))).find(Boolean) || null;

/** Escolhas da pessoa sobre o que está gravado na pasta. Só o que ela mexeu agora (mudou) passa por cima. */
export function juntar(gravado, meu, mudou) {
  const g = gravado && typeof gravado.pecas === 'object' && gravado.pecas ? gravado.pecas : {}, r = { ...g };
  for (const k of mudou) if (meu[k]) r[k] = { ...g[k], ...meu[k] };
  return { versao: 1, app: 'MakerMolde', pecas: r };
}
/** Um cartão por peça: as partes do mesmo conjunto ficam juntas e as cópias iguais somem da lista (aparecem no filtro Repetidos). */
export function agrupar(arqs, cat) {
  const G = new Map();
  for (const a of arqs) { const c = cat[a.caminho] || {}, k = c.conj ? 'c:' + c.conj : a.caminho, g = G.get(k); if (g) g.itens.push(a); else G.set(k, { id: k, conj: c.conj || '', itens: [a] }); }
  return [...G.values()].map((g) => { const capa = g.itens.find((a) => cat[a.caminho]?.capa) || g.itens.find((a) => /\.3mf$/i.test(a.caminho)) || g.itens[0], c = cat[capa.caminho] || {};
    return { ...g, capa, nome: g.conj || c.nome || nomeLimpo(capa.nome), cat: c.cat || sugerirCategoria(capa.caminho), dec: c.dec || '', teste: c.teste || '', obs: c.obs || '', autor: c.autor || '', lic: c.lic || '', rep: g.itens.every((a) => cat[a.caminho]?.rep) ? c.rep : '', etapa: c.etapa || '', aviso: c.aviso ?? (avisoDoNome(capa.nome) || (temMarca(capa.caminho + ' ' + (c.nome || '')) ? 'marca' : '')) }; });
}
export const busca = (g, q) => { const t = semAcento(`${g.nome} ${g.cat} ${g.obs} ${g.autor} ${g.aviso ? AVISOS[g.aviso][0] : ''} ${g.itens.map((a) => a.caminho).join(' ')}`); return semAcento(q).split(/\s+/).every((p) => t.includes(p)); };

/* Guardado neste navegador: a pasta escolhida, as fotos prontas e a peça a caminho da tela Ajustar. */
/** Depósito no navegador (IndexedDB) com uma ou mais lojas. Sem espaço ou sem permissão, tudo devolve undefined e a tela segue. */
export function deposito(nome, lojas) {
  let banco = null;
  const abre = () => (banco ??= new Promise((ok, no) => { const r = indexedDB.open(nome, 1); r.onupgradeneeded = () => lojas.forEach((l) => r.result.createObjectStore(l)); r.onsuccess = () => ok(r.result); r.onerror = () => { banco = null; no(r.error); }; }));
  const pede = async (loja, modo, fn) => { try { const b = await abre(); return await new Promise((ok, no) => { const t = b.transaction(loja, modo), r = fn(t.objectStore(loja)); t.oncomplete = () => ok(r.result); t.onabort = t.onerror = () => no(t.error); }); } catch { return undefined; } };
  return {
    le: (k, loja = lojas[0]) => pede(loja, 'readonly', (s) => s.get(k)),
    poe: (k, v, loja = lojas[0]) => pede(loja, 'readwrite', (s) => (v === undefined ? s.delete(k) : s.put(v, k))),
    todos: (loja = lojas[0]) => pede(loja, 'readonly', (s) => s.getAll()),
  };
}
const geral = deposito('makermolde-pasta', ['geral', 'fotos']);
export const guardado = geral.le;
export const guarda = geral.poe;
/** Peça mandada para a tela Ajustar. Vale por um minuto, para não reabrir sozinha depois. */
export const mandar = (nome, dados) => guarda('passe', { nome, dados, em: Date.now() });
export async function receber() { const p = await guardado('passe'); if (!p) return null; await guarda('passe', undefined); return Date.now() - p.em < 60000 ? p : null; }
