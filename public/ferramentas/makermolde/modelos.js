// Meus modelos: o que a pessoa já fez, para abrir de novo como estava. Contas sem tela, com teste em src/makermolde.modelos.test.js.
// Guarda a configuração, não o arquivo gerado. O depósito (IndexedDB) vem de fora, de pasta.js.
export const LIMITE = 200;
/** Impressão digital de um texto comprido ou de uma lista de números: serve só para saber se é o mesmo. */
export function digital(x) { if (!x) return 0; const t = typeof x === 'string' ? x : null, n = x.length; let h = n | 0; for (let i = 0; i < n; i++) h = (Math.imul(h, 31) + (t ? t.charCodeAt(i) : Math.round(x[i] * 1000))) | 0; return h; }
/** Os modelos que entram na configuração: a embalagem do chaveiro depende também do chaveiro. */
export const dependeDe = (modelo, v) => (modelo === 'caixa' && v.caixa.formaC === 'Chaveiro' ? ['caixa', 'chaveiro'] : [modelo]);
/** Do banco de imagens { id: imagem }, só as que alguma configuração usa. */
export const imagensEmUso = (vs, banco) => Object.fromEntries([...new Set(vs.flatMap((v) => [...(v.extras || []).map((x) => x.id), ...(v.verso === 'logo' && v.versoImg ? [v.versoImg] : [])]))].filter((id) => banco && banco[id]).map((id) => [id, banco[id]]));
/** Separa o que é leve (vai na lista) do que é pesado (imagem, textura e peça da pessoa). */
export function separar(S, { peca = null, textura = null } = {}) {
  const ks = dependeDe(S.modelo, S.v), vs = Object.fromEntries(ks.map((k) => [k, structuredClone(S.v[k])])), a = Object.values(vs), dele = S.v[S.modelo];
  const anexo = {}; if (S.img && a.some((v) => v.img || v.caminho === 'logo' || (v.verso === 'logo' && !v.versoImg))) { anexo.img = S.img; anexo.imgInv = !!S.imgInv; }
  // Outras imagens do chaveiro e a do verso: só as que estão em uso.
  const banco = imagensEmUso(a, S.banco); if (Object.keys(banco).length) anexo.banco = banco;
  if (textura && a.some((v) => v.textura === 'minha')) anexo.textura = textura;
  if (peca && (S.modelo === 'ajustar' || (S.modelo === 'redonda' && dele.peca === 'Arquivo'))) anexo.peca = peca;
  const cfg = { modelo: S.modelo, vs, lote: !!S.lote, lista: S.lote ? S.lista : '', troca: S.troca };
  const marca = digital(JSON.stringify([cfg, anexo.img ? digital(JSON.stringify(anexo.img)) : 0, digital(anexo.textura), anexo.peca ? [anexo.peca.nome, digital(anexo.peca.lida.pos)] : 0, ...(anexo.banco ? [digital(JSON.stringify(anexo.banco))] : [])]));
  return { cfg, anexo: Object.keys(anexo).length ? anexo : null, marca };
}
export const ordenar = (l) => [...l].sort((a, b) => b.em - a.em);
/** Nome livre para a cópia: "Ana", "Ana (2)", "Ana (3)". */
export function nomeLivre(nome, itens) { const base = nome.replace(/ \(\d+\)$/, ''), tem = new Set(itens.map((i) => i.nome)); let n = 2; while (tem.has(`${base} (${n})`)) n++; return `${base} (${n})`; }
export function quando(em, agora = Date.now()) { const d = (t) => { const x = new Date(t); return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); }, n = Math.round((d(agora) - d(em)) / 864e5); return n <= 0 ? 'hoje' : n === 1 ? 'ontem' : new Date(em).toLocaleDateString('pt-BR'); }
const novoId = (agora) => `${agora.toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
/** O que aparece na lista: sem os excluídos e sem os de outra conta que usou este mesmo navegador. */
export const visiveis = (itens, conta = null) => itens.filter((i) => !i.excluido && (!i.conta || i.conta === conta));
/** Guarda o que está na tela. Configuração igual a uma já guardada só sobe para o topo da lista. Devolve 'novo', 'igual', 'cheio' ou 'falhou'. */
export async function guardarModelo(dep, { cfg, anexo, marca }, { nome, medida, mini, conta = null }, agora = Date.now()) {
  const todos = await dep.todos(); if (!todos) return { como: 'falhou' };
  const itens = visiveis(todos, conta), igual = itens.find((i) => i.marca === marca);
  if (igual) return (await dep.poe(igual.id, { ...igual, em: agora, mudou: agora, mini: mini || igual.mini })) === undefined ? { como: 'falhou' } : { como: 'igual', id: igual.id };
  if (itens.length >= LIMITE) return { como: 'cheio' };
  const id = novoId(agora);
  if (anexo && (await dep.poe(id, anexo, 'anexos')) === undefined) return { como: 'falhou' };
  if ((await dep.poe(id, { id, nome, medida, mini, em: agora, mudou: agora, marca, cfg, conta, temAnexo: !!anexo })) === undefined) { await dep.poe(id, undefined, 'anexos'); return { como: 'falhou' }; }
  return { como: 'novo', id };
}
export const renomear = (dep, item, nome, agora = Date.now()) => dep.poe(item.id, { ...item, nome, mudou: agora });
export async function duplicar(dep, item, conta = null, agora = Date.now()) {
  const todos = await dep.todos(); if (!todos) return 'falhou'; const itens = visiveis(todos, conta); if (itens.length >= LIMITE) return 'cheio';
  const id = novoId(agora);
  if (item.temAnexo) { const a = await dep.le(item.id, 'anexos'); if (!a) return 'fora'; if ((await dep.poe(id, a, 'anexos')) === undefined) return 'falhou'; }
  return (await dep.poe(id, { ...item, id, nome: nomeLivre(item.nome, itens), em: agora, mudou: agora, marca: null, conta, fora: false, naNuvem: 0 })) === undefined ? 'falhou' : 'ok';
}
/** Excluir some daqui na hora. Se já estava na conta, fica um aviso guardado até a conta saber. */
export async function apagar(dep, item, agora = Date.now()) {
  await dep.poe(item.id, undefined, 'anexos');
  await dep.poe(item.id, item.naNuvem ? { id: item.id, cfg: { modelo: item.cfg.modelo }, conta: item.conta, naNuvem: item.naNuvem, excluido: true, em: agora, mudou: agora } : undefined);
}

/* ---------- na conta: o mesmo modelo em qualquer aparelho ---------- */
export const MAX_ANEXO = 200000;
const paraB64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const deB64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
const LISTAS = { Float32Array, Float64Array, Uint32Array, Uint16Array, Int32Array, Uint8Array };
/** Imagem, textura e peça viram um texto comprimido. As listas de números vão com o tipo, para voltarem idênticas. */
export function empacotar(anexo, gzip, texto2bytes) {
  const j = JSON.stringify(anexo, (k, v) => (ArrayBuffer.isView(v) ? { $: v.constructor.name, b: paraB64(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)) } : v));
  return j.length > MAX_ANEXO * 12 ? null : ((t) => (t.length > MAX_ANEXO ? null : t))(paraB64(gzip(texto2bytes(j), { level: 9 })));
}
export function desempacotar(t, gunzip, bytes2texto) { return JSON.parse(bytes2texto(gunzip(deB64(t))), (k, v) => (v && v.$ && LISTAS[v.$] ? new LISTAS[v.$](deB64(v.b).buffer) : v)); }
/** Iguala este aparelho com a conta. Vale a mudança mais nova. Devolve 'conta', 'local' (a conta ainda não guarda modelos), 'cheio' ou 'falhou'. */
export async function sincronizar(dep, nuvem, zip) {
  const conta = nuvem.conta;
  try {
    const todos = await dep.todos(); if (!todos) return 'falhou';
    const la = new Map((await nuvem.indice()).map((r) => [r.id, r])), daqui = new Map(todos.map((i) => [i.id, i])), baixar = []; let cheio = false;
    for (const r of la.values()) {
      const i = daqui.get(r.id);
      if (r.excluido) { if (i && (i.mudou || i.em) <= r.mudou) { await dep.poe(i.id, undefined); await dep.poe(i.id, undefined, 'anexos'); daqui.delete(i.id); } }
      else if (!i || r.mudou > (i.mudou || i.em)) baixar.push(r.id);
    }
    for (const i of daqui.values()) {
      if (i.conta && i.conta !== conta) continue;
      const r = la.get(i.id), mudou = i.mudou || i.em;
      if (!r && i.naNuvem) { await dep.poe(i.id, undefined); await dep.poe(i.id, undefined, 'anexos'); continue; } // excluído há tanto tempo que o aviso já saiu da conta
      if (r && (r.mudou > mudou || (r.mudou === mudou && !r.excluido && i.naNuvem === mudou))) continue;
      if (r && r.excluido && i.excluido) { await dep.poe(i.id, undefined); continue; }
      const linha = { id: i.id, modelo: i.cfg.modelo, em: i.em, mudou, excluido: !!i.excluido }; let fora = !!i.fora;
      if (!i.excluido) {
        const a = i.temAnexo ? await dep.le(i.id, 'anexos') : null, pacote = a ? zip.empacotar(a) : null; if (a) fora = !pacote;
        Object.assign(linha, { nome: i.nome.slice(0, 80), medida: (i.medida || '').slice(0, 120), mini: i.mini && i.mini.length <= 40000 ? i.mini : '', cfg: i.cfg, marca: i.marca ?? null, tem_anexo: !!i.temAnexo, fora });
        if (!i.temAnexo || a) linha.anexo = pacote; // sem o anexo aqui, o que está na conta fica como está
      }
      const q = await nuvem.enviar(linha); if (q === 'cheio') { cheio = true; continue; } if (q === 'recusado') continue;
      if (i.excluido) { await dep.poe(i.id, undefined); continue; }
      const agora = await dep.le(i.id); // pode ter mudado enquanto enviava
      if (agora && !agora.excluido) await dep.poe(i.id, { ...agora, conta, naNuvem: mudou, fora: q === 'fora' || fora, mudou: agora.mudou || mudou }); else if (agora) await dep.poe(i.id, { ...agora, conta, naNuvem: mudou });
      else await nuvem.enviar({ ...linha, mudou: Date.now(), excluido: true, anexo: null });
    }
    for (let n = 0; n < baixar.length; n += 30) for (const r of await nuvem.baixar(baixar.slice(n, n + 30))) {
      const i = await dep.le(r.id); if (i && (i.mudou || i.em) >= r.mudou) continue;
      if (i && i.marca !== r.marca) await dep.poe(r.id, undefined, 'anexos');
      await dep.poe(r.id, { id: r.id, nome: r.nome, medida: r.medida, mini: /^data:image\//.test(r.mini) ? r.mini : '', em: r.em, mudou: r.mudou, naNuvem: r.mudou, marca: r.marca, cfg: r.cfg, conta, temAnexo: r.tem_anexo, fora: r.fora });
    }
    return cheio ? 'cheio' : 'conta';
  } catch (e) { return e && e.semTabela ? 'local' : 'falhou'; }
}
/** Imagem ou peça do modelo: deste aparelho ou, se não estiver aqui, da conta. Devolve null quando não dá para achar. */
export async function anexoDe(dep, item, nuvem, zip) {
  const a = await dep.le(item.id, 'anexos'); if (a || !nuvem || item.fora) return a || null;
  try { const t = await nuvem.anexo(item.id); if (!t) return null; const n = zip.desempacotar(t); await dep.poe(item.id, n, 'anexos'); return n; } catch { return null; }
}
