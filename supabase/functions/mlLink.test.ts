import { describe, expect, it } from 'vitest'
import { codigos, tituloDoLink } from './_shared/mlLink'

const UP = 'https://www.mercadolivre.com.br/escultura-abraco-eterno-design-minimalista-decoracao-sala/up/MLBU3900118464?pdp_filters=seller_id%3A2922335474#polycard_client=search-desktop&type=product&wid=MLB4598138593&sid=search'

describe('links do Mercado Livre', () => {
  it('acha anúncio, catálogo e produto do vendedor', () => {
    expect(codigos(UP)).toEqual({ item: 'MLB4598138593', produto: '', up: 'MLBU3900118464' })
    expect(codigos('https://www.mercadolivre.com.br/caneca/p/MLB12345678')).toEqual({ item: '', produto: 'MLB12345678', up: '' })
    expect(codigos('https://produto.mercadolivre.com.br/MLB-5457623973-suporte-alexa-_JM')).toEqual({ item: 'MLB5457623973', produto: '', up: '' })
  })
  it('tira o nome do endereço', () => {
    expect(tituloDoLink(UP)).toBe('Escultura abraco eterno design minimalista decoracao sala')
    expect(tituloDoLink('https://produto.mercadolivre.com.br/MLB-5457623973-suporte-alexa-echo-dot-_JM')).toBe('Suporte alexa echo dot')
    expect(tituloDoLink('https://www.mercadolivre.com.br/caneca-flamengo/p/MLB12345678')).toBe('Caneca flamengo')
    expect(tituloDoLink('https://meli.la/abc123')).toBe('')
  })
})
