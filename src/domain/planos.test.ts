import { describe, expect, it } from 'vitest'
import { cabeProduto, contarProdutos, diasRestantes, emTeste, limite, pode, planoEfetivo, RECURSO_DA_ROTA } from './planos'

const agora = new Date('2026-11-30T12:00:00Z')
describe('planos', () => {
  it('recursos por plano (tabela aprovada)', () => {
    expect(pode('gratis', 'gcode')).toBe(false); expect(pode('comunidade', 'gcode')).toBe(true)
    expect(pode('comunidade', 'pedidos')).toBe(false); expect(pode('pro', 'pedidos')).toBe(true)
    expect(pode('gratis', 'painel')).toBe(false); expect(pode('comunidade', 'estoque')).toBe(true)
    expect(RECURSO_DA_ROTA.clientes).toBe('pedidos'); expect(RECURSO_DA_ROTA.calculadora).toBeUndefined()
    expect(limite('gratis', 'produtos')).toBe(10); expect(limite('gratis', 'rolos')).toBe(5); expect(limite('pro', 'rolos')).toBe(Infinity)
  })
  it('plano em vigor: pago na validade, teste de 14 dias, senão grátis', () => {
    expect(planoEfetivo({ plano: 'gratis', testeAte: '2026-12-10T00:00:00Z', validoAte: null }, agora)).toBe('pro')
    expect(planoEfetivo({ plano: 'gratis', testeAte: '2026-11-29T00:00:00Z', validoAte: null }, agora)).toBe('gratis')
    expect(planoEfetivo({ plano: 'comunidade', testeAte: null, validoAte: '2026-12-30T00:00:00Z' }, agora)).toBe('comunidade')
    expect(planoEfetivo({ plano: 'comunidade', testeAte: null, validoAte: '2026-11-01T00:00:00Z' }, agora)).toBe('gratis')
    expect(planoEfetivo({ plano: 'pro', testeAte: null, validoAte: null }, agora)).toBe('pro') // sem prazo (conta do dono)
  })
  it('teste: dias restantes e só conta como teste se não for pago', () => {
    const a = { plano: 'gratis' as const, efetivo: 'pro' as const, testeAte: '2026-12-10T12:00:00Z', validoAte: null }
    expect(emTeste(a, agora)).toBe(true); expect(diasRestantes(a.testeAte, agora)).toBe(10)
    expect(emTeste({ ...a, plano: 'pro' }, agora)).toBe(false)
  })
  it('limite de produtos conta nomes diferentes; versão nova sempre cabe', () => {
    const nomes = ['Caneca', 'caneca ', ...Array.from({ length: 9 }, (_, i) => `P${i}`)]
    expect(contarProdutos(nomes)).toBe(10)
    expect(cabeProduto('gratis', nomes, 'Novo')).toBe(false)
    expect(cabeProduto('gratis', nomes, 'CANECA')).toBe(true)
    expect(cabeProduto('comunidade', nomes, 'Novo')).toBe(true)
  })
})
