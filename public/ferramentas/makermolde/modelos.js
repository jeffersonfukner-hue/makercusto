// Meus modelos: o que a pessoa já fez, para abrir de novo como estava. Contas sem tela, com teste em src/makermolde.modelos.test.js.
// Guarda a configuração, não o arquivo gerado. O depósito (IndexedDB) vem de fora, de pasta.js.
export const LIMITE = 200;
/** Impressão digital de um texto comprido ou de uma lista de números: serve só para saber se é o mesmo. */
export function digital(x) { if (!x) return 0; const t = typeof x === 'string' ? x : null, n = x.length; let h = n | 0; for (let i = 0; i < n; i++) h = (Math.imul(h, 31) + (t ? t.charCodeAt(i) : Math.round(x[i] * 1000))) | 0; return h; }
/** Os modelos que entram na configuração: a embalagem do chaveiro depende também do chaveiro. */
export const dependeDe = (modelo, v) => (modelo === 'caixa' && v.caixa.formaC === 'Chaveiro' ? ['caixa', 'chaveiro'] : [modelo]);
/** Separa o que é leve (vai na lista) do que é pesado (imagem, textura e peça da pessoa). */
export function separar(S, { peca = null, textura = null } = {}) {
  const ks = dependeDe(S.modelo, S.v), vs = Object.fromEntries(ks.map((k) => [k, structuredClone(S.v[k])])), a = Object.values(vs), dele = S.v[S.modelo];
  const anexo = {}; if (S.img && a.some((v) => v.img)) { anexo.img = S.img; anexo.imgInv = !!S.imgInv; }
  if (textura && a.some((v) => v.textura === 'minha')) anexo.textura = textura;
  if (peca && (S.modelo === 'ajustar' || (S.modelo === 'redonda' && dele.peca === 'Arquivo'))) anexo.peca = peca;
  const cfg = { modelo: S.modelo, vs, lote: !!S.lote, lista: S.lote ? S.lista : '', troca: S.troca };
  const marca = digital(JSON.stringify([cfg, anexo.img ? digital(JSON.stringify(anexo.img)) : 0, digital(anexo.textura), anexo.peca ? [anexo.peca.nome, digital(anexo.peca.lida.pos)] : 0]));
  return { cfg, anexo: Object.keys(anexo).length ? anexo : null, marca };
}
export const ordenar = (l) => [...l].sort((a, b) => b.em - a.em);
/** Nome livre para a cópia: "Ana", "Ana (2)", "Ana (3)". */
export function nomeLivre(nome, itens) { const base = nome.replace(/ \(\d+\)$/, ''), tem = new Set(itens.map((i) => i.nome)); let n = 2; while (tem.has(`${base} (${n})`)) n++; return `${base} (${n})`; }
export function quando(em, agora = Date.now()) { const d = (t) => { const x = new Date(t); return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); }, n = Math.round((d(agora) - d(em)) / 864e5); return n <= 0 ? 'hoje' : n === 1 ? 'ontem' : new Date(em).toLocaleDateString('pt-BR'); }
/** Guarda o que está na tela. Configuração igual a uma já guardada só sobe para o topo da lista. Devolve 'novo', 'igual', 'cheio' ou 'falhou'. */
export async function guardarModelo(dep, { cfg, anexo, marca }, { nome, medida, mini }, agora = Date.now()) {
  const itens = await dep.todos(); if (!itens) return { como: 'falhou' };
  const igual = itens.find((i) => i.marca === marca);
  if (igual) return (await dep.poe(igual.id, { ...igual, em: agora, mini: mini || igual.mini })) === undefined ? { como: 'falhou' } : { como: 'igual', id: igual.id };
  if (itens.length >= LIMITE) return { como: 'cheio' };
  const id = `${agora.toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  if (anexo && (await dep.poe(id, anexo, 'anexos')) === undefined) return { como: 'falhou' };
  if ((await dep.poe(id, { id, nome, medida, mini, em: agora, marca, cfg, temAnexo: !!anexo })) === undefined) { await dep.poe(id, undefined, 'anexos'); return { como: 'falhou' }; }
  return { como: 'novo', id };
}
export async function duplicar(dep, item, agora = Date.now()) {
  const itens = await dep.todos(); if (!itens) return 'falhou'; if (itens.length >= LIMITE) return 'cheio';
  const id = `${agora.toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  if (item.temAnexo) { const a = await dep.le(item.id, 'anexos'); if (!a || (await dep.poe(id, a, 'anexos')) === undefined) return 'falhou'; }
  return (await dep.poe(id, { ...item, id, nome: nomeLivre(item.nome, itens), em: agora, marca: null })) === undefined ? 'falhou' : 'ok';
}
export async function apagar(dep, id) { await dep.poe(id, undefined); await dep.poe(id, undefined, 'anexos'); }
