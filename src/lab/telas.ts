// Lista das telas do Laboratório: um lugar só para o menu e para a situação de cada uma.
// Tela nova: criar o componente nesta pasta, importar aqui e trocar a situação.
import type { ComponentType } from 'react'
import type { PropsLab } from '../contratoLab'

export interface TelaLab {
  id: string // endereço: #/laboratorio/<id>
  nome: string
  objetivo: string // o que a pessoa consegue fazer ao sair desta tela
  hoje: string // a tela equivalente no sistema atual, para comparar
  situacao: 'a fazer' | 'em teste' | 'pronta'
  Tela?: ComponentType<PropsLab>
}

export const TELAS: TelaLab[] = [
  { id: 'inicio', nome: 'Início', objetivo: 'Entender em segundos o que fazer primeiro.', hoje: '#/inicio', situacao: 'a fazer' },
  { id: 'calculadora', nome: 'Calculadora', objetivo: 'Chegar ao preço da primeira peça sem ajuda.', hoje: '#/calculadora', situacao: 'a fazer' },
  { id: 'produto', nome: 'Produto', objetivo: 'Guardar a peça e ver custo, preço e lucro.', hoje: '#/produto', situacao: 'a fazer' },
]
