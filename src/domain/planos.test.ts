import { describe, expect, it } from 'vitest'
import { avisoAssinatura, cabeProduto, contarProdutos, diasRestantes, emTeste, limite, pode, planoEfetivo, RECURSO_DA_ROTA, TOLERANCIA_DIAS, precoAnual, type Assinatura } from './planos'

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

describe('cobrança', () => {
  it('anual: 12 meses pelo preço de 10', () => { expect(precoAnual(1490)).toBe(14900) })
  const pago = (x: Partial<Assinatura>): Assinatura => ({ plano: 'comunidade', efetivo: 'comunidade', testeAte: null, validoAte: '2026-12-10T12:00:00Z', situacao: 'ativa', forma: 'pix', ...x })
  it('tolerância de 5 dias depois do vencimento; cancelada sem tolerância', () => {
    expect(TOLERANCIA_DIAS).toBe(5)
    expect(planoEfetivo(pago({ validoAte: '2026-11-27T12:00:00Z' }), agora)).toBe('comunidade') // venceu há 3 dias
    expect(planoEfetivo(pago({ validoAte: '2026-11-24T12:00:00Z' }), agora)).toBe('gratis') // há 6 dias
    expect(planoEfetivo(pago({ validoAte: '2026-11-29T12:00:00Z', situacao: 'cancelada' }), agora)).toBe('gratis')
  })
  it('avisos do teste', () => {
    const t = (d: number): Assinatura => ({ plano: 'gratis', efetivo: 'pro', testeAte: new Date(agora.getTime() + d * 86_400_000).toISOString(), validoAte: null })
    expect(avisoAssinatura(t(10), agora)?.nivel).toBe('info')
    expect(avisoAssinatura(t(5), agora)?.texto).toContain('faltam 5 dias')
    expect(avisoAssinatura(t(1), agora)?.texto).toContain('Último dia')
    expect(avisoAssinatura(null, agora)).toBeNull()
  })
  it('avisos do plano pago', () => {
    expect(avisoAssinatura(pago({}), agora)).toBeNull() // longe do vencimento
    expect(avisoAssinatura(pago({ validoAte: '2026-12-02T12:00:00Z' }), agora)).toMatchObject({ acao: 'pagar', texto: 'Sua assinatura vence em 2 dias.' })
    expect(avisoAssinatura(pago({ validoAte: '2026-12-02T12:00:00Z', forma: 'cartao' }), agora)).toBeNull() // renova sozinho
    expect(avisoAssinatura(pago({ validoAte: '2026-11-28T12:00:00Z', situacao: 'atrasada' }), agora)).toMatchObject({ acao: 'pagar', texto: 'Pagamento pendente. O plano continua até 03/12.' })
    expect(avisoAssinatura(pago({ validoAte: '2026-11-28T12:00:00Z', situacao: 'atrasada', forma: 'cartao' }), agora)?.acao).toBe('cartao')
    expect(avisoAssinatura(pago({ situacao: 'cancelada' }), agora)?.texto).toBe('Assinatura cancelada. O plano Comunidade segue até 10/12.')
    expect(avisoAssinatura(pago({ validoAte: '2026-11-01T12:00:00Z' }), agora)).toBeNull() // já no Grátis
    expect(avisoAssinatura({ plano: 'pro', efetivo: 'pro', testeAte: null, validoAte: null }, agora)).toBeNull() // conta do dono
  })
})
