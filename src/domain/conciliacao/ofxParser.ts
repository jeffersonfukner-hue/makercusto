/**
 * Leitor de extrato OFX (versão 1 SGML e versão 2 XML), no formato exportado
 * pelos bancos brasileiros. Funções puras, sem dependência de tela ou banco.
 */

export interface OfxTransaction {
  /** Identificador único da transação no banco (FITID). */
  fitId: string | null;
  /** Data no formato AAAA-MM-DD. */
  date: string;
  /** Valor em centavos. Positivo = entrada, negativo = saída. */
  amountCents: number;
  type: string | null;
  name: string;
  memo: string;
  checkNumber: string | null;
}

export interface OfxStatement {
  kind: 'bank' | 'card';
  bankId: string | null;
  branchId: string | null;
  accountId: string | null;
  accountType: string | null;
  currency: string | null;
  startDate: string | null;
  endDate: string | null;
  ledgerBalanceCents: number | null;
  ledgerBalanceDate: string | null;
  transactions: OfxTransaction[];
}

interface OfxNode {
  name: string;
  value?: string;
  children: OfxNode[];
}

/** Converte os bytes do arquivo em texto, respeitando o CHARSET informado no cabeçalho. */
export function decodeOfxBytes(bytes: Uint8Array): string {
  const head = new TextDecoder('latin1').decode(bytes.slice(0, 600)).toUpperCase();
  const declaresUtf8 = /ENCODING:\s*UTF-?8|ENCODING="UTF-?8"|CHARSET:\s*UTF-?8/.test(head);
  if (declaresUtf8) {
    const text = new TextDecoder('utf-8').decode(bytes);
    if (!text.includes('�')) return text;
  }
  const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  if (!utf8.includes('�')) return utf8;
  return new TextDecoder('windows-1252').decode(bytes);
}

function decodeEntities(value: string): string {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

/** Monta a árvore de tags. Funciona com tags sem fechamento (SGML) e com XML. */
function parseTree(text: string): OfxNode {
  const start = text.search(/<OFX>/i);
  if (start < 0) throw new Error('Arquivo não reconhecido como OFX. Exporte o extrato no formato OFX (Money) pelo banco.');
  const body = text.slice(start);
  const root: OfxNode = { name: 'ROOT', children: [] };
  const stack: OfxNode[] = [root];
  const tagRe = /<(\/?)([A-Za-z0-9_.]+)\s*>([^<]*)/g;
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(body))) {
    const closing = m[1] === '/';
    const name = m[2].toUpperCase();
    const text = m[3].trim();
    if (closing) {
      const idx = stack.map((n) => n.name).lastIndexOf(name);
      if (idx > 0) stack.length = idx;
      continue;
    }
    const parent = stack[stack.length - 1];
    if (text) {
      parent.children.push({ name, value: decodeEntities(text), children: [] });
    } else {
      const node: OfxNode = { name, children: [] };
      parent.children.push(node);
      stack.push(node);
    }
  }
  return root;
}

function findAll(node: OfxNode, name: string, out: OfxNode[] = []): OfxNode[] {
  for (const child of node.children) {
    if (child.name === name) out.push(child);
    findAll(child, name, out);
  }
  return out;
}

function first(node: OfxNode | undefined, name: string): OfxNode | undefined {
  if (!node) return undefined;
  return findAll(node, name)[0];
}

function val(node: OfxNode | undefined, name: string): string | null {
  const found = first(node, name);
  return found?.value?.trim() || null;
}

/** "20261204120000[-3:BRT]" → "2026-12-04" */
export function parseOfxDate(raw: string | null): string | null {
  if (!raw) return null;
  const m = raw.trim().match(/^(\d{4})(\d{2})(\d{2})/);
  if (!m) return null;
  const [, y, mo, d] = m;
  const date = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d)));
  if (date.getUTCMonth() !== Number(mo) - 1 || date.getUTCDate() !== Number(d)) return null;
  return `${y}-${mo}-${d}`;
}

/** Aceita "-123.45", "-123,45" e "1.234,56". Retorna centavos. */
export function parseOfxAmount(raw: string | null): number | null {
  if (!raw) return null;
  let s = raw.trim().replace(/\s/g, '');
  if (s.includes(',') && s.includes('.')) {
    s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (s.includes(',')) {
    s = s.replace(',', '.');
  }
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return Math.round(n * 100);
}

export function parseOfx(text: string): OfxStatement[] {
  const root = parseTree(text);
  const statements: OfxStatement[] = [];

  const build = (rs: OfxNode, kind: 'bank' | 'card'): OfxStatement => {
    const from = first(rs, kind === 'bank' ? 'BANKACCTFROM' : 'CCACCTFROM');
    const list = first(rs, 'BANKTRANLIST');
    const ledger = first(rs, 'LEDGERBAL');
    const transactions: OfxTransaction[] = [];
    for (const trn of findAll(list ?? rs, 'STMTTRN')) {
      const date = parseOfxDate(val(trn, 'DTPOSTED'));
      const amountCents = parseOfxAmount(val(trn, 'TRNAMT'));
      if (!date || amountCents === null || amountCents === 0) continue;
      transactions.push({
        fitId: val(trn, 'FITID'),
        date,
        amountCents,
        type: val(trn, 'TRNTYPE'),
        name: val(trn, 'NAME') ?? '',
        memo: val(trn, 'MEMO') ?? '',
        checkNumber: val(trn, 'CHECKNUM'),
      });
    }
    return {
      kind,
      bankId: val(from, 'BANKID'),
      branchId: val(from, 'BRANCHID'),
      accountId: val(from, 'ACCTID'),
      accountType: val(from, 'ACCTTYPE'),
      currency: val(rs, 'CURDEF'),
      startDate: parseOfxDate(val(list, 'DTSTART')),
      endDate: parseOfxDate(val(list, 'DTEND')),
      ledgerBalanceCents: parseOfxAmount(val(ledger, 'BALAMT')),
      ledgerBalanceDate: parseOfxDate(val(ledger, 'DTASOF')),
      transactions,
    };
  };

  for (const rs of findAll(root, 'STMTRS')) statements.push(build(rs, 'bank'));
  for (const rs of findAll(root, 'CCSTMTRS')) statements.push(build(rs, 'card'));
  if (!statements.length) throw new Error('O arquivo OFX não tem extrato de conta nem de cartão.');
  return statements;
}

/** Texto exibido para a linha: nome e complemento, sem repetição. */
export function transactionLabel(t: Pick<OfxTransaction, 'name' | 'memo'>): string {
  const name = t.name.trim();
  const memo = t.memo.trim();
  if (!name) return memo;
  if (!memo || memo.toUpperCase() === name.toUpperCase() || memo.toUpperCase().includes(name.toUpperCase())) return memo || name;
  if (name.toUpperCase().includes(memo.toUpperCase())) return name;
  return `${name} ${memo}`;
}

/**
 * Chave que identifica a linha para não importar duas vezes. Usa o FITID do banco;
 * sem ele, usa data, valor e texto, numerando repetições idênticas no mesmo arquivo.
 */
export function buildDedupKeys(transactions: OfxTransaction[]): string[] {
  const seen = new Map<string, number>();
  return transactions.map((t) => {
    const base = t.fitId
      ? `fit:${t.fitId}:${t.date}:${t.amountCents}`
      : `raw:${t.date}:${t.amountCents}:${transactionLabel(t).toUpperCase().replace(/\s+/g, ' ')}`;
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return n === 1 ? base : `${base}#${n}`;
  });
}
