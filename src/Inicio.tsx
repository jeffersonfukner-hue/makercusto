// Tela Início (10/12/2026, quadro "MakerCusto: navegação simplificada", aprovado pelo dono).
// Saudação, quatro números do dia, botões grandes do que mais se faz, os mesmos alertas do Painel e os pedidos em andamento.
import { useState, type ReactNode } from 'react'
import { ICONES } from './Icones'
import { money } from './format'
import { ABRIR_ABA_FIN, ABRIR_PEDIDO } from './domain/avisos'
import { aberto, atrasado, rotuloStatus, type Pedido } from './domain/pedidos'
import type { ItemFila } from './domain/fila'
import { readStartPage, writeStartPage } from './storage'
import { GradeAtalhos, type Atalho } from './GradeAtalhos'

const guardar = (chave: string, valor: string) => () => { try { sessionStorage.setItem(chave, valor) } catch { /* sem armazenamento */ } }
const ATALHOS: Atalho[] = [
  { nome: 'Calcular um preço', sub: 'Peso, tempo e margem', icone: ICONES.calculadora, href: '#/calculadora', destaque: true },
  { nome: 'Novo pedido', sub: 'Cliente, itens e prazo', icone: ICONES.mais, href: '#/pedidos', antes: guardar('makercusto:novo-pedido', '1') },
  { nome: 'Ver um produto', sub: 'Custo, preço e lucro', icone: ICONES.produtos, href: '#/produto' },
  { nome: 'Importar G-code', sub: 'Direto do fatiador', icone: ICONES.baixar, href: '#/calculadora' },
  { nome: 'Fila de impressão', sub: 'O que imprimir agora', icone: ICONES.impressora, href: '#/producao' },
  { nome: 'Comprar material', sub: 'Filamento e insumos', icone: ICONES.rolo, href: '#/financeiro', antes: guardar(ABRIR_ABA_FIN, 'compras') },
  { nome: 'Conferir extrato', sub: 'Importar e ver alertas', icone: ICONES.banco, href: '#/financeiro', antes: guardar(ABRIR_ABA_FIN, 'bancos') },
  { nome: 'Lucro do mês', sub: 'Quanto sobrou de verdade', icone: ICONES.painel, href: '#/financeiro' },
  // Novidade (14/12/2026, pedido do dono): linha inteira no fim da grade, para aparecer sem tirar o lugar dos outros.
  { nome: 'Personalizador', sub: 'Nome em relevo em chaveiros, troféus e outras peças, um ou uma lista inteira, pronto para o fatiador', icone: ICONES.chaveiro, href: '#/personalizador', largo: true, selo: 'Novo' },
]

const saudacao = (h: number) => (h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite')
const dataLonga = (d: Date) => d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase())
const dataCurta = (iso: string) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : 'sem data')

export function Inicio({ nome, pedidos, fila, hoje, alertas, sobrouMes = null }: {
  sobrouMes?: number | null // o mesmo "sobrou" da barra do Financeiro; null sem o Financeiro no plano
  nome: string; pedidos: Pedido[] | null; fila: ItemFila[] | null; hoje: string; alertas: ReactNode
}) {
  const [start, setStart] = useState(readStartPage)
  const escolher = (v: 'calculadora' | 'inicio') => { setStart(v); writeStartPage(v) }
  const abertos = (pedidos ?? []).filter((p) => aberto(p.status) && p.status !== 'orcamento')
  const atrasados = abertos.filter((p) => atrasado(p, hoje))
  const naFila = (fila ?? []).filter((x) => x.status !== 'feito').length
  const mes = hoje.slice(0, 7)
  const entreguesMes = (pedidos ?? []).filter((p) => p.status === 'entregue' && (p.entrega || p.data).startsWith(mes)).length
  const andamento = [...abertos].sort((a, b) => (a.entrega || '9999').localeCompare(b.entrega || '9999')).slice(0, 5)
  const primeiro = nome.trim().split(/\s+/)[0]
  return (
    <div className="inicio">
      <header className="inicio-topo">
        <h1>{saudacao(new Date().getHours())}{primeiro ? `, ${primeiro}` : ''}</h1>
        <p>{dataLonga(new Date(`${hoje}T12:00:00`))}</p>
      </header>
      {pedidos && (
        <div className="inicio-numeros" aria-label="Hoje">
          <a href="#/pedidos" className="escuro"><strong>{abertos.length}</strong><span>para entregar</span></a>
          <a href="#/producao"><strong>{naFila}</strong><span>na fila de impressão</span></a>
          <a href="#/pedidos" className={atrasados.length ? 'ruim' : ''}><strong>{atrasados.length}</strong><span>{atrasados.length === 1 ? 'pedido atrasado' : 'pedidos atrasados'}</span></a>
          {sobrouMes !== null
            ? <a href="#/financeiro" className={sobrouMes < 0 ? 'ruim' : 'bom'}><strong>{sobrouMes < 0 ? `− ${money(-sobrouMes)}` : money(sobrouMes)}</strong><span>sobrou no mês</span></a>
            : <a href="#/pedidos" className="bom"><strong>{entreguesMes}</strong><span>entregues no mês</span></a>}
        </div>
      )}
      <section className="inicio-bloco" aria-labelledby="inicio-fazer">
        <h2 id="inicio-fazer">O que você quer fazer?</h2>
        <GradeAtalhos itens={ATALHOS} />
      </section>
      <div className="inicio-colunas">
        <section className="inicio-bloco" aria-labelledby="inicio-atencao">
          <h2 id="inicio-atencao">Precisa de atenção</h2>
          {alertas ?? <p className="note">Nada pendente agora.</p>}
        </section>
        {pedidos && (
          <section className="inicio-bloco" aria-labelledby="inicio-pedidos">
            <h2 id="inicio-pedidos">Pedidos em andamento</h2>
            {andamento.length ? (
              <ul className="inicio-lista">
                {andamento.map((p) => (
                  <li key={p.id}>
                    <a href="#/pedidos" onClick={guardar(ABRIR_PEDIDO, p.id)}>
                      <span><strong>#{p.numero} · {p.clienteNome || 'Sem cliente'}</strong><small>{rotuloStatus(p.status)}</small></span>
                      <em className={atrasado(p, hoje) ? 'ruim' : undefined}>{atrasado(p, hoje) ? 'atrasado' : p.entrega === hoje ? 'hoje' : dataCurta(p.entrega)}</em>
                    </a>
                  </li>
                ))}
              </ul>
            ) : <p className="note">Nenhum pedido em aberto.</p>}
          </section>
        )}
      </div>
      <fieldset className="startpref"><legend>Ao entrar na conta, abrir</legend>
        <label><input type="radio" name="start" checked={start === 'calculadora'} onChange={() => escolher('calculadora')} /> a calculadora</label>
        <label><input type="radio" name="start" checked={start === 'inicio'} onChange={() => escolher('inicio')} /> esta tela</label>
      </fieldset>
    </div>
  )
}
