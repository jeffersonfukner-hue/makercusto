// Itens da Nova compra no jeito "caixa de loja" (padrão do app, docs/PADROES.md): formulário pequeno em cima,
// lista do que entrou embaixo, com editar, remover e total. Serve para lançar uma nota com vários itens.
import { useState } from 'react'
import { CampoLista } from './CampoLista'
import { Combo, Fld, Label, Segmentos } from './Campos'
import { Acao, ICONES } from './Icones'
import { AJUDA } from './ajuda'
import { faltasCompra, itemVazio, totalItem, ultimaCompra, type Compra, type CompraDraft, type ItemCompra, type TipoItem } from './domain/compras'
import { diaBR, money, paraCentavos } from './format'

export type FormItem = { tipo: TipoItem; qtd: string; preco: string; material: string; marca: string; cor: string; peso: string; nome: string; categoria: string; link: string; porEmbalagem: string }
export const novoItem = (tipo: TipoItem = 'filamento'): FormItem => {
  const i = itemVazio(tipo)
  return { tipo, qtd: '1', preco: '', material: i.material, marca: '', cor: '', peso: '1000', nome: '', categoria: '', link: '', porEmbalagem: '1' }
}
const num = (s: string) => (s.trim() === '' ? NaN : Number(s))
export const paraItem = (f: FormItem): ItemCompra => ({
  tipo: f.tipo, qtd: f.tipo === 'outro' ? 1 : num(f.qtd), precoCents: paraCentavos(f.preco), material: f.material, marca: f.marca, cor: f.cor, pesoG: num(f.peso),
  nome: f.nome, categoria: f.categoria, link: f.link, porEmbalagem: f.tipo === 'insumo' ? num(f.porEmbalagem) : 1,
})
const TIPOS: { value: TipoItem; label: string }[] = [{ value: 'filamento', label: 'Filamento' }, { value: 'insumo', label: 'Insumo' }, { value: 'outro', label: 'Outro' }]
/** Como o item aparece na lista: "PLA Preto Voolt3D · 1 kg", "Argola (caixa com 100)", "Espátula". */
export const descricaoItem = (i: Pick<FormItem, 'tipo' | 'material' | 'cor' | 'marca' | 'peso' | 'nome' | 'porEmbalagem' | 'categoria'>) =>
  i.tipo === 'filamento' ? `${[i.material, i.cor, i.marca].filter((x) => x.trim()).join(' ')} · ${Number(i.peso) >= 1000 ? `${Number(i.peso) / 1000} kg`.replace('.', ',') : `${i.peso} g`}`
    : i.tipo === 'insumo' ? `${i.nome}${Number(i.porEmbalagem) > 1 ? ` (com ${i.porEmbalagem} un.)` : ''}` : `${i.nome}${i.categoria ? ` · ${i.categoria}` : ''}`

/** Campos de um item. `pre` monta os ids (ex.: item-2-cor), para a lista do que falta levar até eles. */
function CamposItem({ it, set, id, falta, nomesInsumo, categorias, compras }: {
  it: FormItem; set: (p: Partial<FormItem>) => void; id: (k: string) => string; falta: (k: string) => boolean
  nomesInsumo: string[]; categorias: string[]; compras: Compra[]
}) {
  const ult = it.tipo === 'filamento' && it.cor.trim() ? ultimaCompra(compras, it) : null
  const digitos = (v: string, n: number) => v.replace(/\D/g, '').slice(0, n)
  return (
    <>
      {it.tipo === 'filamento' ? (
        <div className="caixa compra fil">
          <CampoLista tipo="material" id={id('material')} missing={falta('material')} label="Material" value={it.material} onChange={(v) => set({ material: v })} />
          <CampoLista tipo="cor" id={id('cor')} missing={falta('cor')} value={it.cor} onChange={(v) => set({ cor: v })} />
          <CampoLista tipo="marca" id={id('marca')} opcional info={AJUDA.marcaCompra} value={it.marca} onChange={(v) => set({ marca: v })} />
        </div>
      ) : it.tipo === 'insumo' ? (
        <div className="field"><Label htmlFor={id('nome')} info={AJUDA.insumoCompra}>Insumo</Label>
          <Combo id={id('nome')} missing={falta('nome')} value={it.nome} onChange={(v) => set({ nome: v })} options={nomesInsumo} placeholder="Buscar no estoque ou digitar" /></div>
      ) : (
        <div className="pair">
          <Fld id={id('nome')} missing={falta('nome')} label="O que foi" mode="text" value={it.nome} onChange={(v) => set({ nome: v })} placeholder="Ex.: espátula, bicos" maxLength={60} />
          <div className="field"><Label htmlFor={id('categoria')} info={AJUDA.categoriaDespesa}>Categoria</Label>
            <Combo id={id('categoria')} value={it.categoria} onChange={(v) => set({ categoria: v })} options={categorias} placeholder="Ex.: Peças e ferramentas" /></div>
        </div>
      )}
      <div className={`caixa compra num ${it.tipo}`}>
        {it.tipo !== 'outro' && <Fld id={id('qtd')} missing={falta('qtd')} label={it.tipo === 'filamento' ? 'Rolos' : 'Qtd'} mode="numeric" unit="un" value={it.qtd} onChange={(v) => set({ qtd: digitos(v, 4) })} />}
        {it.tipo === 'filamento' && <Fld id={id('peso')} missing={falta('peso')} label="Peso do rolo" unit="g" mode="numeric" value={it.peso} onChange={(v) => set({ peso: digitos(v, 5) })} />}
        {it.tipo === 'insumo' && <Fld id={id('porEmbalagem')} missing={falta('porEmbalagem')} label="Un. em cada" info={AJUDA.porEmbalagem} mode="numeric" value={it.porEmbalagem} onChange={(v) => set({ porEmbalagem: digitos(v, 5) })} />}
        <Fld id={id('preco')} missing={falta('preco')} label={it.tipo === 'outro' ? 'Valor' : 'Preço de cada'} unit="R$" value={it.preco} onChange={(v) => set({ preco: v })} />
        <Fld id={id('link')} missing={falta('link')} label="Link do anúncio (opcional)" info={AJUDA.linkCompra} mode="text" value={it.link} onChange={(v) => set({ link: v })} placeholder="Para comprar de novo" maxLength={300} />
      </div>
      {ult && <p className="note">Última compra deste filamento: {ult.loja}, {money(ult.precoCents)} o rolo, em {diaBR(ult.data)}{ult.link && <> · <a href={ult.link} target="_blank" rel="noopener noreferrer">abrir anúncio</a></>}.</p>}
    </>
  )
}

export function ItensCompra({ itens, onChange, base, id, falta, nomesInsumo, categorias, compras }: {
  itens: FormItem[]; onChange: (l: FormItem[]) => void
  base: CompraDraft // a compra em edição, para validar o item com as mesmas regras (faltasCompra)
  id: (k: string) => string; falta: (k: string) => boolean // da compra: item-N-campo e "itens"
  nomesInsumo: string[]; categorias: string[]; compras: Compra[]
}) {
  const [novo, setNovo] = useState<FormItem>(() => novoItem())
  const [erros, setErros] = useState<string[]>([])
  const [editando, setEditando] = useState<number | null>(null)
  // O item novo passa pelas mesmas regras da compra, como se fosse o único item.
  const faltasDo = (it: FormItem) => faltasCompra({ ...base, itens: [paraItem(it)] }).filter((x) => x.campo.startsWith('item-0-'))
  const adicionar = () => {
    const fs = faltasDo(novo)
    setErros(fs.map((x) => x.campo.replace('item-0-', '')))
    if (fs.length) { document.getElementById(id(`novo-${fs[0].campo.replace('item-0-', '')}`))?.focus(); return }
    onChange([...itens, novo]); setNovo({ ...novoItem(novo.tipo), material: novo.material, peso: novo.peso })
    window.setTimeout(() => document.getElementById(id(novo.tipo === 'filamento' ? 'novo-cor' : 'novo-nome'))?.focus(), 0)
  }
  const enter = (e: React.KeyboardEvent) => {
    const t = e.target as HTMLElement
    if (e.key === 'Enter' && t.tagName === 'INPUT' && !t.getAttribute('aria-activedescendant')) { e.preventDefault(); adicionar() }
  }
  const total = itens.reduce((s, i) => s + (Number.isFinite(totalItem(paraItem(i))) ? totalItem(paraItem(i)) : 0), 0)
  const m0 = erros.length ? faltasDo(novo)[0]?.msg.replace('Item 1: ', '') ?? '' : ''
  const msgErro = m0 ? m0[0].toUpperCase() + m0.slice(1) : ''
  return (
    <section className="itenscompra caixanota">
      <h3>Itens da compra <span className="note">({itens.length})</span></h3>
      <div className="caixa-entrada" onKeyDown={enter}>
        <Segmentos legend="Tipo do item" info={AJUDA.tipoItemCompra} value={novo.tipo} options={TIPOS}
          onChange={(t) => { setErros([]); setNovo({ ...novoItem(t), qtd: novo.qtd, preco: novo.preco, link: novo.link }) }} />
        <CamposItem it={novo} set={(p) => { setErros([]); setNovo({ ...novo, ...p }) }} id={(k) => id(`novo-${k}`)} falta={(k) => erros.includes(k)}
          nomesInsumo={nomesInsumo} categorias={categorias} compras={compras} />
        <button type="button" className="primary caixa-addlargo" onClick={adicionar}>{ICONES.mais}<span>Adicionar à compra</span></button>
        {msgErro && <p className="loss caixa-erro" role="alert">{msgErro}</p>}
      </div>
      {itens.length === 0 ? (
        <div className={falta('itens') ? 'caixa-vazia missing' : 'caixa-vazia'} id={id('itens')} tabIndex={-1}>{ICONES.caixa}<span>Nenhum item adicionado</span><small>Preencha o item acima e toque em "Adicionar à compra". Uma nota com vários itens entra toda aqui.</small></div>
      ) : (
        <ul className="caixa-lista">
          {itens.map((it, n) => {
            const pre = (k: string) => `item-${n}-${k}`
            const comFalta = ['qtd', 'preco', 'cor', 'material', 'peso', 'nome', 'porEmbalagem', 'link'].some((k) => falta(pre(k)))
            const aberto = editando === n || comFalta || faltasDo(it).length > 0 // item que veio incompleto (ex.: nota sem a cor) já abre para completar
            const nome = descricaoItem(it)
            const qtd = it.tipo === 'outro' ? 1 : Number(it.qtd)
            const tot = totalItem(paraItem(it))
            return (
              <li key={n} className={aberto ? 'aberto' : undefined}>
                {aberto ? (
                  <div className="caixa-edita">
                    <CamposItem it={it} set={(p) => onChange(itens.map((x, i) => (i === n ? { ...x, ...p } : x)))} id={(k) => id(pre(k))} falta={(k) => falta(pre(k))}
                      nomesInsumo={nomesInsumo} categorias={categorias} compras={compras} />
                    <p className="rowacts">
                      {faltasDo(it).length === 0 && <button type="button" onClick={() => setEditando(null)}>Pronto</button>}
                      <Acao icone="excluir" perigo label={`Remover ${nome}`} onClick={() => { setEditando(null); onChange(itens.filter((_, i) => i !== n)) }} />
                    </p>
                  </div>
                ) : (
                  <>
                    <span className="caixa-nome">{nome}<small>{it.tipo === 'filamento' ? 'Filamento: entra em Filamentos' : it.tipo === 'insumo' ? 'Insumo: entra no estoque' : 'Despesa'}</small></span>
                    <span className="caixa-qtd">{qtd} × {money(paraCentavos(it.preco))}</span>
                    <strong className="caixa-tot">{Number.isFinite(tot) ? money(tot) : '-'}</strong>
                    <span className="caixa-acts">
                      <Acao icone="editar" label={`Editar ${nome}`} onClick={() => setEditando(n)} />
                      <Acao icone="excluir" perigo label={`Remover ${nome}`} onClick={() => onChange(itens.filter((_, i) => i !== n))} />
                    </span>
                  </>
                )}
              </li>
            )
          })}
          <li className="caixa-soma"><span>Total dos itens</span><strong>{money(total)}</strong></li>
        </ul>
      )}
    </section>
  )
}
