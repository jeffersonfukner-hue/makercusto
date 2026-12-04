// Calculadora rápida do topo: conta simples digitada como na calculadora do celular.
// Aceita vírgula ou ponto, + - × ÷ (ou * /), parênteses e %. "100 + 10%" = 110 (como no celular); "50%" sozinho = 0,5.

type Fator = { v: number; pct: boolean }
const OPS: Record<string, string> = { '*': '×', x: '×', X: '×', '/': '÷', ':': '÷', '−': '-' }

export function calcular(conta: string): number | null {
  const s = conta.replace(/\s+/g, '').replace(/[*xX/:−]/g, (c) => OPS[c] ?? c)
  if (!s) return null
  let i = 0
  const ver = () => s[i]
  function numero(): number | null {
    const m = /^(\d+(?:[.,]\d+)*(?:[.,]\d*)?|[.,]\d+)/.exec(s.slice(i))
    if (!m) return null
    i += m[0].length
    let t = m[0]
    // "1.234,56" (milhar com ponto) ou "1234.56": a última vírgula/ponto com até 2 dígitos depois é decimal.
    if (t.includes(',') && t.includes('.')) t = t.replace(/\./g, '').replace(',', '.')
    else t = t.replace(',', '.')
    const n = Number(t)
    return Number.isFinite(n) ? n : null
  }
  function fator(): Fator | null {
    if (ver() === '-') { i++; const f = fator(); return f && { v: -f.v, pct: f.pct } }
    if (ver() === '+') { i++; return fator() }
    let v: number | null
    if (ver() === '(') { i++; v = expr(); if (ver() === ')') i++ }
    else v = numero()
    if (v === null) return null
    if (ver() === '%') { i++; return { v: v / 100, pct: true } }
    return { v, pct: false }
  }
  function termo(): Fator | null {
    let a = fator()
    if (!a) return null
    while (ver() === '×' || ver() === '÷') {
      const op = s[i++]
      const b = fator()
      if (!b) return null
      a = { v: op === '×' ? a.v * b.v : b.v === 0 ? NaN : a.v / b.v, pct: false }
    }
    return a
  }
  function expr(): number | null {
    const a = termo()
    if (!a) return null
    let v = a.v
    while (ver() === '+' || ver() === '-') {
      const op = s[i++]
      const b = termo()
      if (!b) return null
      const d = b.pct ? v * b.v : b.v // "100 + 10%": 10% de 100
      v = op === '+' ? v + d : v - d
    }
    return v
  }
  const r = expr()
  if (r === null || i !== s.length || !Number.isFinite(r)) return null
  return Math.round(r * 1e10) / 1e10
}

/** Resultado no jeito brasileiro: 1.234,5 (até 10 casas, sem zeros sobrando). */
export const formatarConta = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 10 })
