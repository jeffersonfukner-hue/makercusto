// @vitest-environment jsdom
import { act, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it, vi } from 'vitest'
import { montarCaixa } from './caixa'
import { Fld } from './Campos'
import { mudarCaixa } from './domain/texto'

;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const escolher = (s: HTMLSelectElement, v: string) => { s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })) }

describe('maiúsculas e minúsculas', () => {
  it('faz as quatro escritas', () => {
    expect(mudarCaixa('aNA cLARA', 'inicial')).toBe('Ana clara')
    expect(mudarCaixa('MARIA DA SILVA E JOÃO', 'iniciais')).toBe('Maria da Silva e João')
    expect(mudarCaixa('joão', 'maiusculas')).toBe('JOÃO')
    expect(mudarCaixa('ÉRICA', 'minusculas')).toBe('érica')
  })
  it('nome curto, lista, frase, hífen, apóstrofo e espaços', () => {
    expect(mudarCaixa('ANA', 'iniciais')).toBe('Ana')
    expect(mudarCaixa('ana\nÉRICA\n\n joão', 'inicial')).toBe('Ana\nÉrica\n\n João')
    expect(mudarCaixa('ok. vai ser azul', 'inicial')).toBe('Ok. Vai ser azul')
    expect(mudarCaixa("ana-clara  d'ávila bob's", 'iniciais')).toBe("Ana-Clara  D'Ávila Bob's")
    expect(mudarCaixa('', 'iniciais')).toBe('')
  })
})

describe('botão Aa', () => {
  it('no Fld troca o valor da tela, volta como estava e só aparece onde vale', () => {
    const div = document.createElement('div'); document.body.append(div)
    const Tela = () => { const [v, setV] = useState('ana CLARA'); return <><Fld caixa label="Nome na peça" mode="text" value={v} onChange={setV} /><Fld label="Site" mode="text" value="x" /><Fld label="Obs"><textarea defaultValue="" /></Fld><b>{v}</b></> }
    const raiz = createRoot(div)
    act(() => raiz.render(<Tela />))
    const s = div.querySelectorAll<HTMLSelectElement>('.caixatexto'), texto = () => div.querySelector('b')!.textContent
    expect(s).toHaveLength(2)
    act(() => escolher(s[0], 'maiusculas')); expect(texto()).toBe('ANA CLARA')
    act(() => escolher(s[0], 'iniciais')); expect(texto()).toBe('Ana Clara'); expect(s[0].value).toBe('')
    act(() => escolher(s[0], 'voltar')); expect(texto()).toBe('ana CLARA')
    act(() => raiz.unmount())
  })
  it('fora do React avisa a página, guarda o passo antes e respeita o tamanho máximo', () => {
    const i = document.createElement('input'); i.value = 'strauß'; i.maxLength = 6; document.body.append(i)
    const passos: string[] = [], ouviu = vi.fn(); i.addEventListener('input', ouviu)
    const s = montarCaixa(i, 'Texto', () => passos.push(i.value))
    escolher(s, 'maiusculas')
    expect(i.value).toBe('STRAUS'); expect(passos).toEqual(['strauß']); expect(ouviu).toHaveBeenCalledTimes(1)
  })
})
