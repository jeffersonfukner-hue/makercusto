import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { analisarExtrato, candidatos, linhasDoExtrato, periodoDoExtrato, resumoExtrato, type LinhaExtrato, type MovimentoSistema } from './analise'
import { identifyAccount } from './identifyAccount'
import { decodeOfxBytes, parseOfx } from './ofxParser'
import { addContaFin, codigoDoBanco, contaFinVazia, parseContasFin } from '../contasFin'

const L = (id: string, data: string, valorCents: number, descricao = '', x: Partial<LinhaExtrato> = {}): LinhaExtrato => ({ id, importacaoId: 'i', contaId: 'c', data, valorCents, descricao,
  status: 'pendente', vinculoTipo: null, confianca: null, sugestoes: [], nota: '', alertas: [], alertaStatus: 'nenhum', alertaNota: '', ...x })
const M = (origemId: string, data: string, valorCents: number, rotulo = '', origem: 'lancamento' | 'recebimento' = 'lancamento', grupo: string | null = null): MovimentoSistema => ({ origem, origemId, grupo, rotulo, data, valorCents })

describe('análise do extrato', () => {
  test('confiança alta confere; lançamento já vinculado não é usado de novo', () => {
    const r = analisarExtrato([L('l1', '2026-12-02', -12990, 'PIX ENVIADO LOJA FILAMENTOS'), L('l2', '2026-12-02', 18000, 'PIX RECEBIDO MARIA')],
      [M('a', '2026-12-02', -12990, 'Loja Filamentos'), M('p', '2026-12-02', 18000, 'Pedido #3 (Maria)', 'recebimento')], [{ linhaId: 'x', origem: 'recebimento', origemId: 'p' }])
    expect(r.find((x) => x.linha_id === 'l1')).toMatchObject({ refs: [{ origem: 'lancamento', origem_id: 'a' }], confianca: 'alta' })
    expect(r.find((x) => x.linha_id === 'l2')?.refs).toBeUndefined()
  })
  test('só linhas pendentes entram e a saída sem lançamento recebe alerta', () => {
    const r = analisarExtrato([L('l1', '2026-12-02', -199, 'APPSTORE'), L('l2', '2026-12-01', -100, '', { status: 'conferida' })], [], [])
    expect(r.map((x) => x.linha_id)).toEqual(['l1'])
    expect(r[0].alertas).toContain('valor_teste')
  })
  test('candidatos: mesmo sinal, perto da data, valor mais parecido primeiro', () => {
    const c = candidatos(L('l1', '2026-12-10', -5000), [M('a', '2026-12-09', -4000), M('b', '2026-12-12', -5000), M('c', '2026-12-10', 5000), M('d', '2026-11-01', -5000)], [])
    expect(c.map((m) => m.origemId)).toEqual(['b', 'a'])
  })
  test('resumo', () => {
    const r = resumoExtrato([L('a', '2026-12-01', -100), L('b', '2026-12-01', 300), L('c', '2026-12-01', -5, '', { status: 'ignorada', nota: 'x' }),
      L('d', '2026-12-01', -10, '', { alertas: ['duplicidade'], alertaStatus: 'aberto' })])
    expect(r).toMatchObject({ pendentes: 3, justificadas: 1, alertas: 1, pendenteSaiCents: 110, pendenteEntraCents: 300 })
  })
})

describe('extrato de exemplo e dados da conta', () => {
  const st = parseOfx(decodeOfxBytes(new Uint8Array(readFileSync(new URL('../../../public/extrato-demo.ofx', import.meta.url)))))[0]
  test('o exemplo é reconhecido como a conta Nubank da demo', () => {
    expect(identifyAccount(st, [{ id: 'nu', bank_code: '260', agency: '0001', account_number: '12345678-9' }])).toEqual({ status: 'found', accountId: 'nu' })
    expect(periodoDoExtrato(st)).toEqual({ inicio: '2026-11-01', fim: '2026-12-05' })
    const ls = linhasDoExtrato(st)
    expect([ls.length, new Set(ls.map((l) => l.chave)).size]).toEqual([10, 10])
  })
  test('banco escolhido preenche o código; conta antiga sem os campos continua valendo', () => {
    expect([codigoDoBanco('Nubank'), codigoDoBanco('Banco do Brasil'), codigoDoBanco('Outro')]).toEqual(['260', '001', ''])
    const antiga = JSON.stringify([{ id: 'a', tipo: 'conta', nome: '', banco: 'Nubank', dono: '', bandeira: '', final: '', fechamento: 0, vencimento: 0, saldoInicialCents: 0, saldoDesde: '2026-12-01', ativa: true }])
    expect(parseContasFin(antiga)[0]).toMatchObject({ bancoCodigo: '', agencia: '', numero: '' })
    expect(() => addContaFin([], { ...contaFinVazia('conta'), banco: 'Nubank', saldoDesde: '2026-12-01', bancoCodigo: '26a' }, 'x')).toThrow(/Código do banco/)
    const cartao = addContaFin([], { ...contaFinVazia('cartao'), banco: 'Inter', final: '1234', agencia: '1', numero: '2' }, 'y')[0]
    expect([cartao.agencia, cartao.numero]).toEqual(['', ''])
  })
})

describe('resumo da descrição do banco (07/12/2026)', () => {
  test('Pix do Nubank vira tipo · nome', async () => {
    const { resumoDescricao } = await import('./analise')
    expect(resumoDescricao('Transferência enviada pelo Pix - 60.453.369 ZENAIDE NUNES DA ROSA - 60.453.369/0001-81 - COOP SICREDI NORTE SUL Agência: 720 Conta: 61548-1'))
      .toBe('Transferência enviada pelo Pix · ZENAIDE NUNES DA ROSA')
    expect(resumoDescricao('Pagamento de fatura')).toBe('Pagamento de fatura')
  })
})
