import { describe, expect, it } from 'vitest'
import { navegadorDoAparelho, passosInstalar, sistemaDoAparelho } from './instalar'

const UA = {
  iphoneSafari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  ipadChrome: 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1',
  ipadDesktop: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
  android: 'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',
  samsung: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0 Mobile Safari/537.36',
  winEdge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0',
  winFirefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
  macChrome: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
}

describe('instalar o app: aparelho e passo a passo', () => {
  it('reconhece o sistema (iPad que se diz Mac também)', () => {
    expect(sistemaDoAparelho(UA.iphoneSafari)).toBe('ios')
    expect(sistemaDoAparelho(UA.ipadChrome)).toBe('ios')
    expect(sistemaDoAparelho(UA.ipadDesktop, 5)).toBe('ios')
    expect(sistemaDoAparelho(UA.ipadDesktop, 0)).toBe('mac')
    expect(sistemaDoAparelho(UA.android)).toBe('android')
    expect(sistemaDoAparelho(UA.winEdge)).toBe('windows')
    expect(sistemaDoAparelho('Mozilla/5.0 (X11; Linux x86_64)')).toBe('outro')
  })
  it('reconhece o navegador', () => {
    expect(navegadorDoAparelho(UA.iphoneSafari)).toBe('safari')
    expect(navegadorDoAparelho(UA.ipadChrome)).toBe('chrome')
    expect(navegadorDoAparelho(UA.samsung)).toBe('samsung')
    expect(navegadorDoAparelho(UA.winEdge)).toBe('edge')
    expect(navegadorDoAparelho(UA.winFirefox)).toBe('firefox')
    expect(navegadorDoAparelho(UA.macChrome)).toBe('chrome')
  })
  it('dá o passo certo para cada caso', () => {
    expect(passosInstalar('ios', 'safari').passos[1]).toContain('Adicionar à Tela de Início')
    expect(passosInstalar('ios', 'chrome').passos[0]).toContain('ao lado do endereço')
    expect(passosInstalar('android', 'chrome').passos[1]).toContain('Instalar app')
    expect(passosInstalar('mac', 'safari').passos[1]).toContain('Adicionar ao Dock')
    expect(passosInstalar('windows', 'firefox')).toEqual({ passos: [], aviso: expect.stringContaining('Chrome ou no Edge') })
    expect(passosInstalar('windows', 'chrome').passos.at(-1)).toContain('menu Iniciar')
  })
})
