// Entrada do Laboratório. Recebe os dados do app (contratoLab.ts) e mostra a tela pedida em #/laboratorio/<tela>.
import './lab.css'
import type { PropsLab } from '../contratoLab'
import { TELAS } from './telas'

export default function Lab({ dados, tela }: PropsLab) {
  const Tela = TELAS.find((t) => t.id === tela)?.Tela
  return Tela ? <Tela dados={dados} tela={tela} /> : <Mapa dados={dados} tela={tela} />
}

/** Ponto de partida: o que já foi refeito e o que falta. Pode dar lugar ao novo Início quando ele existir. */
function Mapa({ dados }: PropsLab) {
  return (
    <main className="lab-mapa">
      <h1>Telas novas</h1>
      <p>Cada tela abre com os dados da oficina: {dados.linhas.length} {dados.linhas.length === 1 ? 'produto' : 'produtos'}, {dados.rolos.length} {dados.rolos.length === 1 ? 'rolo disponível' : 'rolos disponíveis'} e {dados.listas.pedidos.items.length} {dados.listas.pedidos.items.length === 1 ? 'pedido' : 'pedidos'}.</p>
      <ul>
        {TELAS.map((t) => (
          <li key={t.id}>
            <div><h2>{t.nome}</h2><p>{t.objetivo}</p></div>
            <span className="lab-situacao">{t.situacao}</span>
            <span className="lab-links">
              {t.Tela && <a href={`#/laboratorio/${t.id}`}>Abrir a nova</a>}
              <a href={t.hoje}>Ver a atual</a>
            </span>
          </li>
        ))}
      </ul>
    </main>
  )
}
