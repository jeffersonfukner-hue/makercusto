// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ConferirExtrato, type ApiExtrato } from './ConferirExtrato'
import type { LinhaExtrato, MovimentoSistema } from './domain/conciliacao/analise'
import { contaFinVazia, type ContaFin } from './domain/contasFin'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const nubank: ContaFin = { id: 'nu', ...contaFinVazia('conta'), banco: 'Nubank', saldoDesde: '2026-11-01', bancoCodigo: '260', agencia: '0001', numero: '12345678-9' }
const outra: ContaFin = { id: 'bb', ...contaFinVazia('conta'), banco: 'Banco do Brasil', saldoDesde: '2026-11-01' }

/** Nuvem de mentira: guarda as linhas e aplica a análise como o banco faria (alta = conferida). */
function nuvem(movs: MovimentoSistema[]) {
  const linhas: LinhaExtrato[] = []
  const payloads: unknown[][] = []
  const api = {
    importacoes: async () => [], linhas: async (c: string) => linhas.filter((l) => l.contaId === c), vinculos: async () => [], movimentos: async () => movs,
    importar: async (x: { contaId: string; linhas: { data: string; valorCents: number; descricao: string; chave: string }[] }) => {
      x.linhas.forEach((l, i) => linhas.push({ id: `l${i}`, importacaoId: 'i', contaId: x.contaId, data: l.data, valorCents: l.valorCents, descricao: l.descricao, status: 'pendente', vinculoTipo: null,
        confianca: null, sugestoes: [], nota: '', alertas: [], alertaStatus: 'nenhum', alertaNota: '' }))
      return { id: 'i', novas: x.linhas.length }
    },
    aplicarAnalise: async (p: unknown[]) => {
      payloads.push(p)
      for (const it of p as { linha_id: string; refs?: unknown[]; alertas?: string[] }[]) {
        const l = linhas.find((x) => x.id === it.linha_id)!
        if (it.refs) l.status = 'conferida'
        if (it.alertas) { l.alertas = it.alertas; l.alertaStatus = 'aberto' }
      }
      return { vinculadas: p.filter((x) => (x as { refs?: unknown }).refs).length, sugeridas: 0, alertas: p.filter((x) => (x as { alertas?: unknown }).alertas).length }
    },
    vincular: async (id: string) => { const l = linhas.find((x) => x.id === id); if (l) l.status = 'conferida' }, desvincular: async () => {}, justificar: async () => {}, alerta: async () => {}, excluirImportacao: async () => {},
  }
  return { api: api as unknown as ApiExtrato, linhas, payloads }
}
const espera = () => act(async () => { await new Promise((r) => setTimeout(r, 0)) })

describe('Conferir extrato', () => {
  it('sem nuvem ou sem conta, explica o que fazer', () => {
    expect(renderToString(<ConferirExtrato api={null} contas={[nubank]} hoje="2026-12-05" />)).toContain('entre na sua conta')
    expect(renderToString(<ConferirExtrato api={nuvem([]).api} contas={[]} hoje="2026-12-05" />)).toContain('Cadastre primeiro a conta')
  })
  it('importa o extrato de exemplo na conta reconhecida, confere o que bate e mostra alertas', async () => {
    const n = nuvem([{ origem: 'recebimento', origemId: 'p1', grupo: null, rotulo: 'Pedido #7 (Maria)', data: '2026-11-10', valorCents: 18000 }])
    const div = document.createElement('div'); document.body.append(div)
    const root = createRoot(div)
    await act(async () => { root.render(<ConferirExtrato api={n.api} contas={[outra, nubank]} hoje="2026-12-05" />) })
    await espera()
    const input = div.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File([readFileSync(resolve(process.cwd(), 'public/extrato-demo.ofx'))], 'extrato-demo.ofx')
    Object.defineProperty(input, 'files', { value: [file] })
    await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })) })
    for (let i = 0; i < 5; i++) await espera()
    expect(n.linhas.every((l) => l.contaId === 'nu')).toBe(true) // escolhida era a do BB, mas o arquivo é do Nubank
    expect(n.linhas.find((l) => l.valorCents === 18000)?.status).toBe('conferida')
    expect(div.textContent).toContain('10 linhas novas')
    expect(div.textContent).toContain('A conferir')
    expect(n.linhas.find((l) => l.valorCents === -199)?.alertas).toContain('valor_teste')
    await act(async () => { root.unmount() })
  })
  it('arquivo de outra conta: pergunta antes de gravar', async () => {
    const n = nuvem([])
    const div = document.createElement('div'); document.body.append(div)
    const root = createRoot(div)
    await act(async () => { root.render(<ConferirExtrato api={n.api} contas={[outra]} hoje="2026-12-05" />) })
    await espera()
    const input = div.querySelector('input[type="file"]') as HTMLInputElement
    Object.defineProperty(input, 'files', { value: [new File([readFileSync(resolve(process.cwd(), 'public/extrato-demo.ofx'))], 'extrato-demo.ofx')] })
    await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })) })
    for (let i = 0; i < 3; i++) await espera()
    expect(n.linhas).toHaveLength(0)
    expect(document.body.textContent).toContain('Este extrato é desta conta?')
    await act(async () => { root.unmount() })
  })
  it('Aprovar tudo: lança o que falta como "A classificar" e confere', async () => {
    const movs: MovimentoSistema[] = []
    const n = nuvem(movs)
    const lancados: { categoria: string; tipo: string; valorCents: number }[] = []
    const onAddLanc = async (d: { categoria: string; tipo: string; valorCents: number; data: string }) => {
      lancados.push(d); movs.push({ origem: 'lancamento', origemId: `x${movs.length}`, grupo: null, rotulo: d.categoria, data: d.data, valorCents: d.tipo === 'despesa' ? -d.valorCents : d.valorCents })
    }
    const div = document.createElement('div'); document.body.append(div)
    const root = createRoot(div)
    await act(async () => { root.render(<ConferirExtrato api={n.api} contas={[nubank]} hoje="2026-12-05" onAddLanc={onAddLanc as never} />) })
    await espera()
    const input = div.querySelector('input[type="file"]') as HTMLInputElement
    Object.defineProperty(input, 'files', { value: [new File([readFileSync(resolve(process.cwd(), 'public/extrato-demo.ofx'))], 'extrato-demo.ofx')] })
    await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })) })
    for (let i = 0; i < 5; i++) await espera()
    const botao = [...div.querySelectorAll('button')].find((b) => b.textContent?.startsWith('Aprovar tudo'))!
    await act(async () => { botao.click() })
    const ok = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Aprovar tudo')!
    await act(async () => { ok.click() })
    for (let i = 0; i < 8; i++) await espera()
    expect(lancados).toHaveLength(10)
    expect(lancados.every((l) => l.categoria === 'A classificar')).toBe(true)
    expect(n.linhas.every((l) => l.status === 'conferida')).toBe(true)
    await act(async () => { root.unmount() })
  })
})
