/**
 * Motor de conferência: liga cada linha do extrato a um lançamento do sistema
 * (ou a um grupo, como fatura de cartão e lote de pagamentos). Funções puras.
 */

export interface MatchLine {
  id: string;
  date: string; // AAAA-MM-DD
  amountCents: number; // + entrada, - saída
  description: string;
}

export interface MatchMovement {
  key: string; // `${source}:${sourceId}`
  source: string;
  sourceId: string;
  groupKey: string | null;
  date: string;
  amountCents: number;
  label: string;
}

export type MatchConfidence = 'alta' | 'media';

export interface MatchResult {
  lineId: string;
  movementKeys: string[];
  confidence: MatchConfidence;
  dayDiff: number;
  grouped: boolean;
}

export interface MatchOutput {
  matches: MatchResult[];
  unmatchedLineIds: string[];
  unmatchedMovementKeys: string[];
}

export interface MatchOptions {
  /** Dias tolerados entre a data do lançamento e a data no banco. */
  windowDays?: number;
}

export function dayDiff(a: string, b: string): number {
  const ms = Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10)) - Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10));
  return Math.round(ms / 86400000);
}

/** Texto em maiúsculas, sem acentos, números e pontuação. */
export function normalizeText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STOP = new Set(['DE', 'DA', 'DO', 'DOS', 'DAS', 'E', 'LTDA', 'ME', 'EIRELI', 'SA', 'PIX', 'TED', 'DOC', 'PAG', 'PAGTO', 'PAGAMENTO', 'ENVIADO', 'RECEBIDO', 'COMPRA', 'CARTAO', 'DEB', 'DEBITO', 'CRED', 'CREDITO', 'TRANSF', 'TRANSFERENCIA', 'BOLETO', 'TIT', 'TITULO', 'SISPAG', 'INT', 'ELO', 'VISA', 'MASTER']);

function tokens(s: string): Set<string> {
  return new Set(normalizeText(s).split(' ').filter((t) => t.length >= 3 && !STOP.has(t)));
}

/** Semelhança entre 0 e 1 pelas palavras em comum. */
export function textSimilarity(a: string, b: string): number {
  const ta = tokens(a);
  const tb = tokens(b);
  if (!ta.size || !tb.size) return 0;
  let common = 0;
  ta.forEach((t) => {
    if (tb.has(t)) common++;
  });
  return common / Math.min(ta.size, tb.size);
}

interface Candidate {
  lineId: string;
  movementKeys: string[];
  dayDiff: number;
  score: number;
  grouped: boolean;
}

export function matchStatement(lines: MatchLine[], movements: MatchMovement[], options: MatchOptions = {}): MatchOutput {
  const windowDays = options.windowDays ?? 5;
  const candidates: Candidate[] = [];

  for (const line of lines) {
    for (const mv of movements) {
      if (mv.amountCents !== line.amountCents) continue;
      const dd = Math.abs(dayDiff(line.date, mv.date));
      if (dd > windowDays) continue;
      const sim = textSimilarity(line.description, mv.label);
      candidates.push({ lineId: line.id, movementKeys: [mv.key], dayDiff: dd, score: 100 - dd * 10 + sim * 25, grouped: false });
    }
  }

  // Grupos: fatura de cartão ou lote que sai do banco em um único débito.
  const groups = new Map<string, MatchMovement[]>();
  for (const mv of movements) {
    if (!mv.groupKey) continue;
    const list = groups.get(mv.groupKey) ?? [];
    list.push(mv);
    groups.set(mv.groupKey, list);
  }
  groups.forEach((items) => {
    if (items.length < 2) return;
    const total = items.reduce((s, m) => s + m.amountCents, 0);
    const date = items.map((m) => m.date).sort().at(-1)!;
    for (const line of lines) {
      if (line.amountCents !== total) continue;
      const dd = Math.abs(dayDiff(line.date, date));
      if (dd > windowDays) continue;
      candidates.push({ lineId: line.id, movementKeys: items.map((m) => m.key), dayDiff: dd, score: 95 - dd * 10, grouped: true });
    }
  });

  // Quantas opções cada linha e cada lançamento têm: mais de uma = precisa confirmar.
  const perLine = new Map<string, number>();
  const perMovement = new Map<string, number>();
  for (const c of candidates) {
    perLine.set(c.lineId, (perLine.get(c.lineId) ?? 0) + 1);
    for (const k of c.movementKeys) perMovement.set(k, (perMovement.get(k) ?? 0) + 1);
  }

  candidates.sort((a, b) => b.score - a.score || a.dayDiff - b.dayDiff || a.lineId.localeCompare(b.lineId));

  const usedLines = new Set<string>();
  const usedMovements = new Set<string>();
  const matches: MatchResult[] = [];
  for (const c of candidates) {
    if (usedLines.has(c.lineId) || c.movementKeys.some((k) => usedMovements.has(k))) continue;
    usedLines.add(c.lineId);
    c.movementKeys.forEach((k) => usedMovements.add(k));
    const unique = perLine.get(c.lineId) === 1 && c.movementKeys.every((k) => perMovement.get(k) === 1);
    matches.push({
      lineId: c.lineId,
      movementKeys: c.movementKeys,
      dayDiff: c.dayDiff,
      grouped: c.grouped,
      confidence: unique && c.dayDiff <= 2 ? 'alta' : 'media',
    });
  }

  return {
    matches,
    unmatchedLineIds: lines.filter((l) => !usedLines.has(l.id)).map((l) => l.id),
    unmatchedMovementKeys: movements.filter((m) => !usedMovements.has(m.key)).map((m) => m.key),
  };
}
