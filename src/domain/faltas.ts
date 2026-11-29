// O que falta em um formulário: cada problema sabe de qual campo veio, para a tela levar a pessoa até ele.
// `campo` é a chave do campo no formulário (ex.: 'price'); a tela monta o id do elemento com um prefixo.
export interface Falta { campo: string; msg: string }

export const mensagens = (l: Falta[]) => l.map((f) => f.msg)
export const faltaEm = (l: Falta[], campo: string) => l.some((f) => f.campo === campo)

/** Junta problemas: `checar(lista)(campo, condição de erro, mensagem)`. */
export const checar = (l: Falta[]) => (campo: string, erro: boolean, msg: string) => { if (erro) l.push({ campo, msg }) }
