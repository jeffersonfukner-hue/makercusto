export const money = (c: number) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const pct = (x: number) => (x * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%'
// Valor em reais (não em centavos), como o preço por kg.
export const reais = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
// Número com no máximo `max` casas, no padrão brasileiro.
export const numero = (n: number, max = 2) => n.toLocaleString('pt-BR', { maximumFractionDigits: max })
// Data de um instante (ISO) e data com hora.
export const dataBR = (iso: string) => new Date(iso).toLocaleDateString('pt-BR')
export const dataHoraBR = (iso: string) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
// Data de compra guardada como AAAA-MM-DD (meio-dia evita virar o dia por fuso).
export const diaBR = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR')
export const diasBR = (n: number) => `${numero(n, 0)} ${n === 1 ? 'dia' : 'dias'}`
