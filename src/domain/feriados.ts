// Dias sem expediente bancário no Brasil, para empurrar vencimentos (ex.: DAS do MEI vence dia 20 ou no dia útil seguinte).
// Feriados nacionais fixos, Carnaval (segunda e terça), Sexta-feira Santa e Corpus Christi (bancos fechados, calendário Febraban).
// Feriados estaduais e municipais não entram: a data pode variar na sua cidade.
const FIXOS = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25']

/** Domingo de Páscoa (algoritmo de Meeus/Jones/Butcher). */
function pascoa(ano: number): Date {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451)
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1
  return new Date(Date.UTC(ano, mes - 1, dia))
}
const iso = (d: Date) => d.toISOString().slice(0, 10)
const mais = (d: Date, n: number) => new Date(d.getTime() + n * 86400000)

const cache = new Map<number, Set<string>>()
export function feriadosBancarios(ano: number): Set<string> {
  let s = cache.get(ano)
  if (!s) {
    const p = pascoa(ano)
    s = new Set([...FIXOS.map((x) => `${ano}-${x}`), iso(mais(p, -48)), iso(mais(p, -47)), iso(mais(p, -2)), iso(mais(p, 60))])
    cache.set(ano, s)
  }
  return s
}
/** Dia útil bancário: nem sábado, nem domingo, nem feriado nacional. */
export function ehDiaUtil(data: string): boolean {
  const d = new Date(`${data}T12:00:00Z`)
  const sem = d.getUTCDay()
  return sem !== 0 && sem !== 6 && !feriadosBancarios(d.getUTCFullYear()).has(data)
}
/** A própria data, se for dia útil; senão o próximo dia útil. */
export function proximoDiaUtil(data: string): string {
  let d = data
  for (let i = 0; i < 10 && !ehDiaUtil(d); i++) d = iso(mais(new Date(`${d}T12:00:00Z`), 1))
  return d
}
