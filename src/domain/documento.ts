// CPF e CNPJ: conferência dos dígitos verificadores e máscara. Usado nos cadastros completos (clientes, lojas, fornecedores).
export const soDigitos = (s: string) => s.replace(/\D/g, '')

function digitoCpf(d: string, n: number) {
  let s = 0
  for (let i = 0; i < n; i++) s += Number(d[i]) * (n + 1 - i)
  const r = (s * 10) % 11
  return r === 10 ? 0 : r
}
export function cpfValido(v: string): boolean {
  const d = soDigitos(v)
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false
  return digitoCpf(d, 9) === Number(d[9]) && digitoCpf(d, 10) === Number(d[10])
}

function digitoCnpj(d: string, n: number) {
  const pesos = n === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
  const s = pesos.reduce((t, p, i) => t + Number(d[i]) * p, 0)
  const r = s % 11
  return r < 2 ? 0 : 11 - r
}
export function cnpjValido(v: string): boolean {
  const d = soDigitos(v)
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false
  return digitoCnpj(d, 12) === Number(d[12]) && digitoCnpj(d, 13) === Number(d[13])
}

/** Máscara: 000.000.000-00 (CPF) ou 00.000.000/0000-00 (CNPJ), conforme a quantidade de números. */
export function formatarDocumento(v: string): string {
  const d = soDigitos(v).slice(0, 14)
  if (d.length <= 11) return d.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2')
  return d.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d{1,2})$/, '$1-$2')
}

/** Mensagem de erro do documento (vazio é aceito, é opcional). `aceita`: só CNPJ (empresas) ou CPF e CNPJ (clientes). */
export function erroDocumento(v: string, aceita: 'cnpj' | 'cpf-cnpj'): string | null {
  const d = soDigitos(v)
  if (!d) return null
  if (aceita === 'cnpj') return cnpjValido(d) ? null : 'CNPJ inválido: confira os números.'
  if (d.length === 11) return cpfValido(d) ? null : 'CPF inválido: confira os números.'
  if (d.length === 14) return cnpjValido(d) ? null : 'CNPJ inválido: confira os números.'
  return 'CPF tem 11 números e CNPJ tem 14.'
}

/** "Pessoa física" (CPF), "Pessoa jurídica" (CNPJ) ou vazio. */
export function tipoPessoa(v: string): string {
  const n = soDigitos(v).length
  return n === 11 ? 'Pessoa física' : n === 14 ? 'Pessoa jurídica' : ''
}
