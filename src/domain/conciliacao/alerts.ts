/**
 * Regras de alerta para cobranças que saíram do banco sem lançamento no sistema.
 * Objetivo: perceber cedo uma cobrança indevida, em vez de meses depois.
 */
import { dayDiff, normalizeText } from './matching';

export type AlertFlag =
  | 'recorrente_sem_lancamento'
  | 'duplicidade'
  | 'valor_teste'
  | 'exterior'
  | 'tarifa'
  | 'estabelecimento_novo';

export const ALERT_INFO: Record<AlertFlag, { label: string; hint: string; severity: 'alta' | 'media' | 'baixa' }> = {
  recorrente_sem_lancamento: {
    label: 'Cobrança recorrente sem lançamento',
    hint: 'Saiu em meses anteriores e nunca foi lançada no sistema. Confirme se o serviço foi contratado.',
    severity: 'alta',
  },
  duplicidade: {
    label: 'Possível cobrança em duplicidade',
    hint: 'Mesmo valor e mesmo estabelecimento no mesmo dia.',
    severity: 'alta',
  },
  valor_teste: {
    label: 'Valor muito baixo',
    hint: 'Cobranças de poucos reais costumam ser teste antes de uma fraude no cartão.',
    severity: 'alta',
  },
  exterior: {
    label: 'Compra no exterior ou IOF',
    hint: 'Confirme se alguém da empresa fez essa compra.',
    severity: 'media',
  },
  tarifa: {
    label: 'Tarifa ou encargo bancário',
    hint: 'Confira se a tarifa está no pacote contratado com o banco.',
    severity: 'media',
  },
  estabelecimento_novo: {
    label: 'Estabelecimento novo',
    hint: 'Primeira cobrança deste nome no extrato desta conta.',
    severity: 'baixa',
  },
};

export interface AlertLine {
  id: string;
  date: string;
  amountCents: number;
  description: string;
}

export interface HistoryLine extends AlertLine {
  /** true quando a linha foi conferida com um lançamento do sistema. */
  matched: boolean;
}

export interface AlertOptions {
  /** Valor máximo, em centavos, considerado "valor de teste". */
  testValueMaxCents?: number;
}

const NOISE = /\b(PIX|TED|DOC|ENVIADO|RECEBIDO|COMPRA|CARTAO|DEBITO|DEB|AUT|AUTOMATICO|PAG|PAGTO|PAGAMENTO|TRANSF|TRANSFERENCIA|SISPAG|INT|ELO|VISA|MASTER|MASTERCARD|CREDITO|PARC|PARCELA|EM|NO|NA|DE|DA|DO)\b/g;

/** Chave do estabelecimento: as palavras que sobram depois de tirar o que é do banco. */
export function merchantKey(description: string): string {
  const cleaned = normalizeText(description).replace(NOISE, ' ').replace(/\s+/g, ' ').trim();
  return cleaned.split(' ').filter((t) => t.length >= 2).slice(0, 3).join(' ');
}

const TARIFA_RE = /\b(TARIFA|TAR|CESTA|PACOTE SERV|ANUIDADE|MENSALIDADE PACOTE|JUROS|ENCARGO|ENCARGOS|MULTA|IOF|SEGURO PRESTAMISTA|MORA)\b/;
const EXTERIOR_RE = /\b(IOF COMPRA|INTERNACIONAL|EXTERIOR|USD|EUR|DOLAR)\b/;

function sameMoney(a: number, b: number, tolerance = 0.15): boolean {
  const x = Math.abs(a);
  const y = Math.abs(b);
  return Math.abs(x - y) <= Math.max(x, y) * tolerance;
}

/**
 * Calcula os alertas de cada saída ainda sem lançamento.
 * @param pending saídas desta conferência que não foram vinculadas
 * @param sameBatch todas as linhas da conferência atual (para detectar duplicidade)
 * @param history linhas anteriores da mesma conta
 */
export function detectAlerts(
  pending: AlertLine[],
  sameBatch: AlertLine[],
  history: HistoryLine[],
  options: AlertOptions = {},
): Map<string, AlertFlag[]> {
  const testMax = options.testValueMaxCents ?? 500;
  const result = new Map<string, AlertFlag[]>();
  const historyDays = history.length
    ? Math.abs(dayDiff(history.map((h) => h.date).sort()[0], history.map((h) => h.date).sort().at(-1)!))
    : 0;

  for (const line of pending) {
    if (line.amountCents >= 0) continue;
    const flags: AlertFlag[] = [];
    const key = merchantKey(line.description);
    const text = normalizeText(line.description);
    const month = line.date.slice(0, 7);

    if (key) {
      const previous = history.filter(
        (h) => h.id !== line.id && h.amountCents < 0 && h.date.slice(0, 7) !== month && merchantKey(h.description) === key && sameMoney(h.amountCents, line.amountCents),
      );
      const months = new Set(previous.filter((h) => !h.matched).map((h) => h.date.slice(0, 7)));
      if (months.size >= 2) flags.push('recorrente_sem_lancamento');

      const twins = sameBatch.filter(
        (o) => o.id !== line.id && o.date === line.date && o.amountCents === line.amountCents && merchantKey(o.description) === key,
      );
      if (twins.length) flags.push('duplicidade');

      if (historyDays >= 60 && !history.some((h) => h.id !== line.id && merchantKey(h.description) === key)) {
        flags.push('estabelecimento_novo');
      }
    }

    if (Math.abs(line.amountCents) <= testMax && !TARIFA_RE.test(text)) flags.push('valor_teste');
    if (EXTERIOR_RE.test(text)) flags.push('exterior');
    else if (TARIFA_RE.test(text)) flags.push('tarifa');

    if (flags.length) result.set(line.id, flags);
  }
  return result;
}

/** Alerta que merece aparecer na tela principal (alta ou média). */
export function isRelevantAlert(flags: string[]): boolean {
  return flags.some((f) => (ALERT_INFO as Record<string, { severity: string }>)[f]?.severity !== 'baixa');
}
