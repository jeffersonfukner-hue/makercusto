/** Aviso do app: erro (vermelho, role alert) ou informação (discreta, role status). Não renderiza nada se estiver vazio. */
export function Aviso({ erro, info }: { erro?: string; info?: string }) {
  if (erro) return <p className="errors" role="alert">{erro}</p>
  if (info) return <p className="okmsg" role="status">{info}</p>
  return null
}
