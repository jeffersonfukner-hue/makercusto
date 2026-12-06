import { describe, test, expect } from 'vitest';
import { parseOfx, parseOfxAmount, parseOfxDate, decodeOfxBytes, buildDedupKeys, transactionLabel } from './ofxParser';
import { identifyAccount } from './identifyAccount';
import { matchStatement, textSimilarity } from './matching';
import { detectAlerts, merchantKey, isRelevantAlert } from './alerts';

const OFX_SGML = `OFXHEADER:100
DATA:OFXSGML
VERSION:102
CHARSET:1252

<OFX>
<SIGNONMSGSRSV1><SONRS><STATUS><CODE>0<SEVERITY>INFO</STATUS><DTSERVER>20261205083000[-3:BRT]<LANGUAGE>POR</SONRS></SIGNONMSGSRSV1>
<BANKMSGSRSV1><STMTTRNRS><TRNUID>1<STATUS><CODE>0<SEVERITY>INFO</STATUS>
<STMTRS><CURDEF>BRL
<BANKACCTFROM><BANKID>0341<BRANCHID>1234<ACCTID>56789-0<ACCTTYPE>CHECKING</BANKACCTFROM>
<BANKTRANLIST><DTSTART>20261201000000[-3:BRT]<DTEND>20261204235959[-3:BRT]
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261202120000[-3:BRT]<TRNAMT>-1500,00<FITID>A1<NAME>PIX ENVIADO<MEMO>CIMENTOS SUL LTDA</STMTTRN>
<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261203<TRNAMT>25000.00<FITID>A2<MEMO>TED RECEBIDA JOAO SILVA</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261203<TRNAMT>-0.00<FITID>A3<MEMO>ZERADO</STMTTRN>
</BANKTRANLIST>
<LEDGERBAL><BALAMT>10.234,56<DTASOF>20261204</LEDGERBAL>
</STMTRS></STMTTRNRS></BANKMSGSRSV1>
</OFX>`;

const OFX_XML = `<?xml version="1.0" encoding="UTF-8"?><?OFX OFXHEADER="200" VERSION="211"?>
<OFX><CREDITCARDMSGSRSV1><CCSTMTTRNRS><CCSTMTRS><CURDEF>BRL</CURDEF>
<CCACCTFROM><ACCTID>5162********4321</ACCTID></CCACCTFROM>
<BANKTRANLIST><DTSTART>20261101</DTSTART><DTEND>20261130</DTEND>
<STMTTRN><TRNTYPE>DEBIT</TRNTYPE><DTPOSTED>20261110</DTPOSTED><TRNAMT>-49.90</TRNAMT><FITID>X1</FITID><MEMO>STREAMING &amp; CIA</MEMO></STMTTRN>
</BANKTRANLIST></CCSTMTRS></CCSTMTTRNRS></CREDITCARDMSGSRSV1></OFX>`;

describe('leitor OFX', () => {
  const [st] = parseOfx(OFX_SGML);
  test('lê conta, banco e agência', () => expect([st.kind, st.bankId, st.branchId, st.accountId]).toEqual(['bank', '0341', '1234', '56789-0']));
  test('lê período', () => expect([st.startDate, st.endDate]).toEqual(['2026-12-01', '2026-12-04']));
  test('valor com vírgula vira centavos negativos', () => expect(st.transactions[0].amountCents).toBe(-150000));
  test('ignora transação de valor zero', () => expect(st.transactions.length).toBe(2));
  test('saldo com milhar e vírgula', () => expect(st.ledgerBalanceCents).toBe(1023456));
  test('XML de cartão', () => {
    const [cc] = parseOfx(OFX_XML);
    expect([cc.kind, cc.accountId, cc.transactions[0].memo, cc.transactions[0].amountCents]).toEqual(['card', '5162********4321', 'STREAMING & CIA', -4990]);
  });
  test('arquivo que não é OFX', () => expect(() => parseOfx('data;valor\n01/12;10')).toThrow());
  test('datas inválidas', () => expect([parseOfxDate('20260231'), parseOfxDate('abc')]).toEqual([null, null]));
  test('valores', () => expect([parseOfxAmount('1,234.56'), parseOfxAmount('-0,01'), parseOfxAmount('x')]).toEqual([123456, -1, null]));
  test('acentos em windows-1252', () => {
    const bytes = new Uint8Array([...new TextEncoder().encode('CHARSET:1252\n<OFX><MEMO>'), 0xc7, 0xc3, 0x4f]);
    expect(decodeOfxBytes(bytes)).toContain('ÇÃO');
  });
  test('rótulo junta nome e memo sem repetir', () => {
    expect(transactionLabel({ name: 'PIX ENVIADO', memo: 'CIMENTOS SUL' })).toBe('PIX ENVIADO CIMENTOS SUL');
    expect(transactionLabel({ name: 'TARIFA', memo: 'TARIFA CESTA' })).toBe('TARIFA CESTA');
  });
  test('reimportar gera as mesmas chaves e repetições idênticas não colidem', () => {
    const t = { fitId: null, date: '2026-12-01', amountCents: -500, type: null, name: 'UBER', memo: '', checkNumber: null };
    expect(buildDedupKeys([t, t])).toEqual(['raw:2026-12-01:-500:UBER', 'raw:2026-12-01:-500:UBER#2']);
  });
});

describe('identificação da conta', () => {
  const accounts = [
    { id: 'itau', bank_code: '341', agency: '1234', account_number: '56789', account_digit: '0' },
    { id: 'bb', bank_code: '001', agency: '4321', account_number: '56789', account_digit: '0' },
  ];
  test('banco + conta com dígito', () => expect(identifyAccount({ bankId: '0341', branchId: null, accountId: '56789-0' }, accounts)).toEqual({ status: 'found', accountId: 'itau' }));
  test('conta com agência na frente', () => expect(identifyAccount({ bankId: '1', branchId: null, accountId: '4321567890' }, accounts)).toEqual({ status: 'found', accountId: 'bb' }));
  test('sem banco: mesma conta em dois bancos é ambígua', () => expect(identifyAccount({ bankId: null, branchId: null, accountId: '567890' }, accounts).status).toBe('ambiguous'));
  test('sem banco: agência desempata', () => expect(identifyAccount({ bankId: null, branchId: '1234', accountId: '567890' }, accounts)).toEqual({ status: 'found', accountId: 'itau' }));
  test('conta desconhecida', () => expect(identifyAccount({ bankId: '341', branchId: null, accountId: '999' }, accounts).status).toBe('not_found'));
});

const mv = (key: string, date: string, amountCents: number, label = '', groupKey: string | null = null) => ({ key, source: key.split(':')[0], sourceId: key.split(':')[1], groupKey, date, amountCents, label });
const ln = (id: string, date: string, amountCents: number, description = '') => ({ id, date, amountCents, description });

describe('motor de conferência', () => {
  test('mesmo valor e data: confiança alta', () => {
    const r = matchStatement([ln('l1', '2026-12-02', -150000, 'PIX CIMENTOS SUL')], [mv('pagamento:p1', '2026-12-02', -150000, 'Cimentos Sul')]);
    expect(r.matches).toEqual([{ lineId: 'l1', movementKeys: ['pagamento:p1'], confidence: 'alta', dayDiff: 0, grouped: false }]);
  });
  test('boleto compensado 1 dia depois ainda casa', () => {
    const r = matchStatement([ln('l1', '2026-12-04', -9900)], [mv('pagamento:p1', '2026-12-03', -9900)]);
    expect(r.matches[0].confidence).toBe('alta');
  });
  test('fora da janela não casa', () => {
    const r = matchStatement([ln('l1', '2026-12-20', -9900)], [mv('pagamento:p1', '2026-12-03', -9900)]);
    expect([r.matches.length, r.unmatchedLineIds, r.unmatchedMovementKeys]).toEqual([0, ['l1'], ['pagamento:p1']]);
  });
  test('entrada nunca casa com saída de mesmo valor', () => {
    const r = matchStatement([ln('l1', '2026-12-02', 9900)], [mv('pagamento:p1', '2026-12-02', -9900)]);
    expect(r.matches.length).toBe(0);
  });
  test('dois pagamentos iguais no dia: casa pelo nome e pede confirmação', () => {
    const r = matchStatement(
      [ln('l1', '2026-12-02', -50000, 'PIX ENVIADO JOSE PEDREIRO'), ln('l2', '2026-12-02', -50000, 'PIX ENVIADO MARIA ELETRICA')],
      [mv('folha:a', '2026-12-02', -50000, 'Maria Eletrica'), mv('folha:b', '2026-12-02', -50000, 'Jose Pedreiro')],
    );
    const byLine = Object.fromEntries(r.matches.map((m) => [m.lineId, m]));
    expect([byLine.l1.movementKeys[0], byLine.l2.movementKeys[0], byLine.l1.confidence]).toEqual(['folha:b', 'folha:a', 'media']);
  });
  test('um lançamento nunca é usado duas vezes', () => {
    const r = matchStatement([ln('l1', '2026-12-02', -100), ln('l2', '2026-12-02', -100)], [mv('pagamento:p1', '2026-12-02', -100)]);
    expect([r.matches.length, r.unmatchedLineIds.length]).toEqual([1, 1]);
  });
  test('fatura do cartão: um débito no banco = soma das compras', () => {
    const g = 'fatura:c1:2026-12-10';
    const r = matchStatement(
      [ln('l1', '2026-12-10', -30000, 'PAG FATURA CARTAO')],
      [mv('conta_pagar:a', '2026-12-10', -10000, 'Posto', g), mv('conta_pagar:b', '2026-12-10', -20000, 'Loja', g)],
    );
    expect([r.matches[0].grouped, r.matches[0].movementKeys.sort(), r.matches[0].confidence]).toEqual([true, ['conta_pagar:a', 'conta_pagar:b'], 'alta']);
  });
  test('item isolado da fatura com mesmo valor do débito prefere o casamento direto', () => {
    const g = 'fatura:c1:2026-12-10';
    const r = matchStatement([ln('l1', '2026-12-10', -10000)], [mv('conta_pagar:a', '2026-12-10', -10000, '', g), mv('conta_pagar:b', '2026-12-10', -20000, '', g)]);
    expect(r.matches[0].movementKeys).toEqual(['conta_pagar:a']);
  });
  test('semelhança de texto', () => expect(textSimilarity('PIX ENVIADO CIMENTOS SUL LTDA', 'Cimentos Sul')).toBe(1));
});

describe('alertas', () => {
  const hist = (id: string, date: string, amountCents: number, description: string, matched = false) => ({ id, date, amountCents, description, matched });
  test('chave do estabelecimento ignora termos do banco', () => expect(merchantKey('COMPRA CARTAO DEB STREAMINGFLIX 02/12')).toBe('STREAMINGFLIX'));
  test('cobrança recorrente nunca lançada = alerta (caso dos 10 meses)', () => {
    const line = ln('l1', '2026-12-05', -3990, 'DEB AUTOMATICO SEGURO XPTO');
    const history = [hist('h1', '2026-10-05', -3990, 'DEB AUTOMATICO SEGURO XPTO'), hist('h2', '2026-11-05', -3990, 'DEB AUTOMATICO SEGURO XPTO')];
    expect(detectAlerts([line], [line], history).get('l1')).toContain('recorrente_sem_lancamento');
  });
  test('recorrente que sempre foi lançada não é suspeita', () => {
    const line = ln('l1', '2026-12-05', -3990, 'DEB AUTOMATICO ALUGUEL');
    const history = [hist('h1', '2026-10-05', -3990, 'DEB AUTOMATICO ALUGUEL', true), hist('h2', '2026-11-05', -3990, 'DEB AUTOMATICO ALUGUEL', true)];
    expect(detectAlerts([line], [line], history).get('l1') ?? []).not.toContain('recorrente_sem_lancamento');
  });
  test('duplicidade no mesmo dia', () => {
    const a = ln('l1', '2026-12-05', -12000, 'COMPRA LOJA ABC');
    const b = ln('l2', '2026-12-05', -12000, 'COMPRA LOJA ABC');
    expect(detectAlerts([a], [a, b], []).get('l1')).toContain('duplicidade');
  });
  test('valor de teste', () => expect(detectAlerts([ln('l1', '2026-12-05', -100, 'APPLE COM BILL')], [], []).get('l1')).toContain('valor_teste'));
  test('tarifa pequena não vira valor de teste', () => expect(detectAlerts([ln('l1', '2026-12-05', -250, 'TARIFA PIX')], [], []).get('l1')).toEqual(['tarifa']));
  test('exterior', () => expect(detectAlerts([ln('l1', '2026-12-05', -9000, 'IOF COMPRA INTERNACIONAL')], [], []).get('l1')).toContain('exterior'));
  test('estabelecimento novo só com 60 dias de histórico', () => {
    const line = ln('l1', '2026-12-05', -9000, 'LOJA NOVA');
    expect(detectAlerts([line], [line], [hist('h1', '2026-11-20', -1, 'OUTRA')]).has('l1')).toBe(false);
    const flags = detectAlerts([line], [line], [hist('h1', '2026-09-01', -1, 'OUTRA'), hist('h2', '2026-11-20', -1, 'OUTRA')]).get('l1');
    expect([flags, isRelevantAlert(flags ?? [])]).toEqual([['estabelecimento_novo'], false]);
  });
  test('entradas não geram alerta', () => expect(detectAlerts([ln('l1', '2026-12-05', 100, 'PIX RECEBIDO')], [], []).size).toBe(0));
});
