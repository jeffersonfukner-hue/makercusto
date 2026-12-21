// Moldura do Laboratório (21/12/2026, decisão do dono): a versão nova das telas, em src/lab, dentro do mesmo app.
// Só o dono e quem ele liberar abrem. A faixa do topo e a proteção contra erro ficam aqui, fora de src/lab, para nunca sumirem numa mudança de layout.
import { Component, Suspense, lazy, type ReactNode } from 'react'
import { emDemo, entrarDemo, sairDemo } from './armazem'
import type { DadosLab } from './contratoLab'

const Lab = lazy(() => import('./lab'))
const FLAG = 'makercusto:lab-exemplo'
/** Laboratório aberto com a oficina de exemplo (a demonstração), nesta aba. */
export const labNoExemplo = (): boolean => { try { return emDemo() && sessionStorage.getItem(FLAG) === '1' } catch { return false } }
const abrirExemplo = () => { try { sessionStorage.setItem(FLAG, '1') } catch { return } entrarDemo('#/laboratorio') }
const sairExemplo = () => { try { sessionStorage.removeItem(FLAG) } catch { /* sem armazenamento */ } sairDemo() }

/** A tela depois de #/laboratorio/ (vazio: a inicial). */
export const telaDoLab = (hash: string) => hash.replace(/^#\/laboratorio\/?/, '').split('?')[0].replace(/\/+$/, '')

class Protecao extends Component<{ children: ReactNode }, { erro: string }> {
  state = { erro: '' }
  static getDerivedStateFromError(e: unknown) { return { erro: e instanceof Error ? e.message : String(e) } }
  render() {
    if (!this.state.erro) return this.props.children
    return (
      <div className="wrap" role="alert">
        <h1>Esta tela do Laboratório falhou</h1>
        <p className="lead">O sistema atual continua funcionando. Copie a mensagem abaixo para quem está mexendo na tela.</p>
        <p><code>{this.state.erro}</code></p>
        <button type="button" onClick={() => { this.setState({ erro: '' }); location.hash = '#/laboratorio' }}>Voltar ao início do Laboratório</button>
      </div>
    )
  }
}

export function Laboratorio({ dados }: { dados: DadosLab }) {
  const exemplo = emDemo()
  const tela = telaDoLab(location.hash)
  return (
    <>
      <div className={`labfaixa${exemplo || !dados.email ? '' : ' real'}`} role="note">
        <span><strong>Laboratório</strong> {exemplo ? 'Dados de exemplo: pode mexer à vontade.' : dados.email ? 'Dados reais: o que salvar ou excluir aqui vale no sistema.' : 'Dados só deste navegador.'}</span>
        {exemplo
          ? <button type="button" onClick={sairExemplo}>Sair do exemplo</button>
          : <><button type="button" onClick={abrirExemplo}>Usar dados de exemplo</button><a href="#/inicio">Voltar ao sistema</a></>}
      </div>
      <Protecao key={tela}>
        <Suspense fallback={<p className="wrap note">Carregando o Laboratório...</p>}>
          <div className="lab"><Lab dados={dados} tela={tela} /></div>
        </Suspense>
      </Protecao>
    </>
  )
}
