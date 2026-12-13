import { describe, expect, it } from 'vitest'
import { avisoAtivo, configDe, emLancamento, esperaCsv, juntarEspera, normalizarWhats, ondeEntrou, sumiu, taxas, usuariosCsv, type UsuarioAdmin } from './admin'

const S = (ini: string, cadastros: number, ativaram: number, v2: number, v4 = 0) => ({ ini, cadastros, ativos: 0, ativaram, voltaram_s2: v2, voltaram_s4: v4, erros: 0 })
describe('área administrativa', () => {
  it('taxas só com semanas que já fecharam o prazo', () => {
    const t = taxas([S('2026-11-02', 10, 5, 3, 2), S('2026-11-30', 4, 1, 0), S('2026-12-07', 6, 6, 6)], new Date('2026-12-08T12:00:00'))
    expect(t).toEqual({ ativacao: 50, retencao2: 30, retencao4: 20 })
    expect(taxas([], new Date()).ativacao).toBeNull()
  })
  it('config: padrões, WhatsApp só números, ativação válida', () => {
    const c = configDe([{ chave: 'whatsapp_suporte', valor: '+55 (43) 99865-0196' }, { chave: 'aviso', valor: { texto: 'Oi', ate: '2026-12-10' } }, { chave: 'ativacao', valor: 'xxx' }])
    expect(c).toEqual({ whatsappSuporte: '5543998650196', aviso: { texto: 'Oi', ate: '2026-12-10' }, ativacao: 'produto_salvo', lancamentoAte: null })
    expect([avisoAtivo(c, '2026-12-10'), avisoAtivo(c, '2026-12-11')]).toEqual([true, false])
    expect([normalizarWhats('43 99865-0196'), normalizarWhats('5543998650196')]).toEqual(['5543998650196', '5543998650196'])
  })
  it('período de lançamento (13/12/2026): vale até o último dia, inclusive', () => {
    const c = configDe([{ chave: 'periodo_lancamento', valor: { ate: '2027-01-31' } }])
    expect(c.lancamentoAte).toBe('2027-01-31')
    expect([emLancamento(c, '2027-01-31'), emLancamento(c, '2027-02-01')]).toEqual([true, false])
    expect(configDe([{ chave: 'periodo_lancamento', valor: { ate: 'amanhã' } }]).lancamentoAte).toBeNull()
  })
  it('sumiu e planilha', () => {
    const u: UsuarioAdmin = { userId: 'u', email: 'a@b.com', criadoEm: '2026-11-01T10:00:00Z', ultimoUso: '2026-11-20T10:00:00Z', plano: 'pro', origem: '', areas: ['pedidos', 'calculadora'], acoes30d: 3 }
    const hoje = new Date('2026-12-07T10:00:00Z')
    expect(sumiu(u, hoje)).toBe(true)
    expect(sumiu({ ...u, ultimoUso: null }, hoje)).toBe(false)
    expect(usuariosCsv([u], hoje).split('\n')[1]).toBe('a@b.com;2026-11-01;2026-11-20;17;pro;Pedidos, Calculadora;3')
  })
  it('lista de espera: uma pessoa por e-mail, desde a entrada mais antiga, mais nova primeiro', () => {
    const p = juntarEspera([
      { origem: 'site', chave: 's1', email: 'Ana@Gmail.com ', criadoEm: '2026-12-05T10:00:00Z', ordem: null },
      { origem: 'fundador', chave: 'u1', email: 'ana@gmail.com', criadoEm: '2026-12-01T10:00:00Z', ordem: 3 },
      { origem: 'site', chave: 's2', email: 'bia@gmail.com', criadoEm: '2026-12-10T10:00:00Z', ordem: null },
    ])
    expect(p.map((x) => x.email)).toEqual(['bia@gmail.com', 'ana@gmail.com'])
    expect(p[1].desde).toBe('2026-12-01T10:00:00Z')
    expect(ondeEntrou(p[1])).toBe('Página inicial e Fundadores (nº 3)')
    expect(esperaCsv(p).split('\n')[2]).toBe('ana@gmail.com;2026-12-01;Página inicial e Fundadores (nº 3)')
  })
})
