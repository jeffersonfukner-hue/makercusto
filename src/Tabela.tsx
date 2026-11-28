import type { ReactNode } from 'react'

export interface Coluna<T> { titulo: string; cel: (x: T) => ReactNode; cls?: (x: T) => string | undefined }

/** Tabela única do app. No celular cada linha vira um cartão (o rótulo de cada célula vem do título da coluna).
 *  `acoes` é a última coluna, sem título, para botões da linha. */
export function Tabela<T>({ colunas, linhas, chave, acoes }: {
  colunas: Coluna<T>[]; linhas: T[]; chave: (x: T, i: number) => string; acoes?: (x: T) => ReactNode
}) {
  return (
    <div className="scroll stack"><table>
      <thead><tr>{colunas.map((c) => <th key={c.titulo}>{c.titulo}</th>)}{acoes && <th />}</tr></thead>
      <tbody>{linhas.map((x, i) => (
        <tr key={chave(x, i)}>
          {colunas.map((c) => <td key={c.titulo} data-label={c.titulo} className={c.cls?.(x)}>{c.cel(x)}</td>)}
          {acoes && <td><div className="rowacts">{acoes(x)}</div></td>}
        </tr>))}</tbody>
    </table></div>
  )
}
