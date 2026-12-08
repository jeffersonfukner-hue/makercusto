import { describe, expect, it } from 'vitest'
import { configurarRegistro, registrar } from './registro'

describe('registro de uso', () => {
  it('tela uma vez por dia; ação no máximo uma por minuto; sem conta não envia', async () => {
    const enviados: string[] = []
    registrar('tela', 'x')
    configurarRegistro(async (e) => { enviados.push(`${e.evento}:${e.tela ?? ''}`) })
    const t = Date.parse('2026-12-07T10:00:00Z')
    registrar('tela', 'pedidos-reg', t); registrar('tela', 'pedidos-reg', t + 1000)
    registrar('produto_salvo', null, t); registrar('produto_salvo', null, t + 30_000); registrar('produto_salvo', null, t + 61_000)
    expect(enviados).toEqual(['tela:pedidos-reg', 'produto_salvo:', 'produto_salvo:'])
    configurarRegistro(null)
  })
})
