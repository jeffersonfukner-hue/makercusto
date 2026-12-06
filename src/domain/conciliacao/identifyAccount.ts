/** Identifica qual conta cadastrada corresponde ao extrato importado. */

export interface AccountCandidate {
  id: string;
  bank_code: string;
  agency: string;
  agency_digit?: string | null;
  account_number: string;
  account_digit?: string | null;
  is_active?: boolean;
}

export interface StatementIdentity {
  bankId: string | null;
  branchId: string | null;
  accountId: string | null;
}

export type IdentifyResult =
  | { status: 'found'; accountId: string }
  | { status: 'ambiguous'; accountIds: string[] }
  | { status: 'not_found' };

const digits = (s: string | null | undefined) => (s ?? '').replace(/\D/g, '');
const noLeadingZeros = (s: string) => s.replace(/^0+/, '');

function accountMatches(ofxAccount: string, acc: AccountCandidate): boolean {
  const ofx = noLeadingZeros(digits(ofxAccount));
  const num = noLeadingZeros(digits(acc.account_number));
  if (!ofx || !num) return false;
  const full = noLeadingZeros(num + digits(acc.account_digit));
  if (ofx === num || ofx === full) return true;
  // Alguns bancos colocam a agência antes do número da conta no ACCTID.
  const agency = noLeadingZeros(digits(acc.agency));
  if (agency && (ofx === noLeadingZeros(agency + num) || ofx === noLeadingZeros(agency + full))) return true;
  return false;
}

export function identifyAccount(statement: StatementIdentity, accounts: AccountCandidate[]): IdentifyResult {
  if (!statement.accountId) return { status: 'not_found' };
  const bank = noLeadingZeros(digits(statement.bankId));
  const matches = accounts.filter((acc) => {
    const accBank = noLeadingZeros(digits(acc.bank_code));
    if (bank && accBank && bank !== accBank) return false;
    return accountMatches(statement.accountId!, acc);
  });
  if (matches.length === 1) return { status: 'found', accountId: matches[0].id };
  if (matches.length > 1) {
    const branch = noLeadingZeros(digits(statement.branchId));
    const byBranch = branch ? matches.filter((a) => noLeadingZeros(digits(a.agency)) === branch) : [];
    if (byBranch.length === 1) return { status: 'found', accountId: byBranch[0].id };
    const active = matches.filter((a) => a.is_active !== false);
    if (active.length === 1) return { status: 'found', accountId: active[0].id };
    return { status: 'ambiguous', accountIds: matches.map((a) => a.id) };
  }
  return { status: 'not_found' };
}
