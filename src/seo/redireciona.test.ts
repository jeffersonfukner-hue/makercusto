import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { REDIRECIONA } from './redireciona'

const rodar = (hostname: string, pathname = '/', search = '', hash = '') => {
  let foi = ''
  new Function('location', REDIRECIONA)({ hostname, pathname, search, hash, replace: (u: string) => { foi = u } })
  return foi
}

describe('redirecionamento do endereço antigo', () => {
  it('leva o .pages.dev ao domínio na mesma página', () => {
    expect(rodar('makercusto-preview.pages.dev', '/', '', '#/achados')).toBe('https://makercusto.com.br/#/achados')
    expect(rodar('makercusto-preview.pages.dev', '/dicas/x/', '?a=1')).toBe('https://makercusto.com.br/dicas/x/?a=1')
  })
  it('não mexe no domínio, nos previews de branch nem no localhost', () => {
    expect(rodar('makercusto.com.br')).toBe('')
    expect(rodar('abc123.makercusto-preview.pages.dev')).toBe('')
    expect(rodar('localhost')).toBe('')
  })
  it('o index.html usa o mesmo código', () => {
    expect(readFileSync('index.html', 'utf8')).toContain(`<script>${REDIRECIONA}</script>`)
  })
})
