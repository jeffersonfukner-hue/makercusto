// Demonstração (pedido do dono em 01/12/2026): uma oficina de exemplo para quem quer ver o app funcionando antes de criar conta.
// Roda só no navegador, sem nuvem e sem login, com todos os recursos do Pro. Nada é salvo: ao recarregar, volta ao exemplo.
// Datas relativas a hoje, para o exemplo parecer sempre atual. Conferido por parse em demo.test.ts.
import { CANAIS_SUGERIDOS } from './domain/canais'
import { dadosVazios } from './domain/cadastro'
import { enderecoVazio } from './domain/endereco'

const ISO = (d: Date) => d.toISOString().slice(0, 10)
const R = (reais: number) => Math.round(reais * 100)

/** Chaves e valores (JSON) que o app lê do armazenamento local. */
export function dadosDemo(agora = new Date()): Record<string, string> {
  const dia = (n: number) => { const d = new Date(agora); d.setDate(d.getDate() - n); return ISO(d) }
  // A história do mês (vendas, produções, despesas) fica sempre dentro do mês atual, mesmo no dia 1º: senão o Painel e o Financeiro abrem zerados.
  const inicioMes = ISO(new Date(agora.getFullYear(), agora.getMonth(), 1))
  const noMes = (n: number) => { const d = dia(n); return d < inicioMes ? inicioMes : d }
  const quando = (n: number, h = 10) => `${dia(n)}T${String(h).padStart(2, '0')}:00:00.000Z`
  const quandoNoMes = (n: number, h = 10) => `${noMes(n)}T${String(h).padStart(2, '0')}:00:00.000Z`
  const canais = CANAIS_SUGERIDOS.map((c, i) => ({ id: `demo-canal-${i}`, ...c }))
  const canal = (nome: string) => canais.find((c) => c.nome === nome) ?? canais[0]

  const impressoras = [
    { id: 'demo-imp-1', name: 'Bambu Lab A1', watts: 95, priceCents: R(3500), lifetimeHours: 5000 },
    { id: 'demo-imp-2', name: 'Bambu Lab A1 Mini', watts: 80, priceCents: R(2300), lifetimeHours: 5000 },
  ]
  const rolo = (id: string, name: string, color: string, material: string, preco: number, compra: number, usedG: number, status: string) =>
    ({ id, name, supplier: 'Loja do Filamento', brand: 'Voolt3D', material, color, priceCents: R(preco), weightG: 1000, boughtAt: dia(compra), usedG, status })
  const filamentos = [
    rolo('demo-fil-1', 'PLA Preto', 'Preto', 'PLA', 99.9, 40, 780, 'em_uso'),
    rolo('demo-fil-2', 'PLA Branco', 'Branco', 'PLA', 99.9, 35, 420, 'em_uso'),
    rolo('demo-fil-3', 'PLA Vermelho', 'Vermelho', 'PLA', 109.9, 20, 910, 'em_uso'),
    rolo('demo-fil-4', 'PETG Azul', 'Azul', 'PETG', 119.9, 12, 150, 'em_uso'),
    rolo('demo-fil-5', 'PLA Preto', 'Preto', 'PLA', 99.9, 6, 0, 'reserva'),
    rolo('demo-fil-6', 'PLA Silk Dourado', 'Dourado', 'PLA', 139.9, 3, 0, 'novo'),
  ]
  const fornecedores = [
    { id: 'demo-forn-1', name: 'Loja Do Filamento', site: 'lojadofilamento.com.br', notes: 'Frete grátis acima de R$ 300.', dados: dadosVazios() },
    { id: 'demo-forn-2', name: 'Embalagens Centro', site: '', notes: 'Caixas e sacos kraft.', dados: dadosVazios() },
  ]
  const insumos = [
    { id: 'demo-ins-1', name: 'Argola de chaveiro', category: 'Ferragem', qty: 180, min: 50, costCents: 25, supplier: 'Embalagens Centro' },
    { id: 'demo-ins-2', name: 'Caixa kraft P', category: 'Embalagem', qty: 12, min: 20, costCents: 180, supplier: 'Embalagens Centro' },
    { id: 'demo-ins-3', name: 'Caneca de alumínio', category: 'Base', qty: 8, min: 5, costCents: 1890, supplier: 'Embalagens Centro' },
    { id: 'demo-ins-4', name: 'Ímã de neodímio', category: 'Ferragem', qty: 60, min: 30, costCents: 45, supplier: 'Loja Do Filamento' },
  ]
  const calc = (id: string, name: string, dias: number, grams: number, hours: number, quantity: number, soldPrice: number, kind: 'produto' | 'parte' = 'produto', bought?: { name: string; price: number; qty: number }[]) =>
    ({ id, name, savedAt: quando(dias), kind, input: { grams, pricePerKg: 99.9, hours, watts: 95, tariff: 1.03, printerPrice: 3500, lifetimeHours: 5000, laborMinutes: 10, laborRate: 25, failurePct: 8, quantity, marginPct: 55, ...(soldPrice ? { soldPrice } : {}), ...(bought ? { bought } : {}) } })
  const calculos = [
    calc('demo-calc-1', 'Chaveiro Brasão', 20, 60, 2.5, 10, 12, 'produto', [{ name: 'Argola de chaveiro', price: 0.25, qty: 1 }]),
    calc('demo-calc-2', 'Vaso Geométrico', 18, 140, 5, 1, 59.9),
    calc('demo-calc-3', 'Suporte De Celular', 15, 45, 1.8, 1, 24.9),
    calc('demo-calc-4', 'Ímã De Geladeira Personalizado', 9, 40, 1.5, 8, 9.9, 'produto', [{ name: 'Ímã de neodímio', price: 0.45, qty: 1 }]),
    calc('demo-calc-5', 'Base De Porta-Copo', 5, 30, 1.2, 1, 0, 'parte'),
  ]
  const linha = (color: string, pricePerKg: number, modelG: number, flushedG = 0, towerG = 0) => ({ color, pricePerKg, modelG, flushedG, towerG })
  const produtos = [{
    id: 'demo-prod-1', name: 'Caneca Personalizada Time', savedAt: quando(7), kind: 'produto',
    input: {
      parts: [
        { name: 'Brasão', hours: 3, piecesPerPrint: 4, perProduct: 1, lines: [linha('Vermelho', 109.9, 48, 12, 6), linha('Preto', 99.9, 20, 8, 4), linha('Branco', 99.9, 12, 6, 3)] },
        { name: 'Alça', hours: 1.5, piecesPerPrint: 2, perProduct: 1, lines: [linha('Preto', 99.9, 36)] },
      ],
      bought: [{ name: 'Caneca de alumínio', price: 18.9, qty: 1 }],
      watts: 95, tariff: 1.03, printerPrice: 3500, lifetimeHours: 5000, laborMinutes: 20, laborRate: 25, failurePct: 8, marginPct: 50, soldPrice: 79.9,
    },
  }]
  const end = (cidade: string, uf: string) => ({ ...enderecoVazio(), cidade, uf })
  const clientes = [
    { id: 'demo-cli-1', nome: 'Ana Souza', telefone: '(43) 99812-3344', email: '', documento: '', endereco: end('Londrina', 'PR'), obs: 'Prefere Pix.' },
    { id: 'demo-cli-2', nome: 'Bruno Lima', telefone: '(11) 98877-1122', email: 'bruno@exemplo.com', documento: '', endereco: end('São Paulo', 'SP'), obs: '' },
    { id: 'demo-cli-3', nome: 'Carla Mendes', telefone: '(43) 99655-7788', email: '', documento: '', endereco: end('Cornélio Procópio', 'PR'), obs: 'Retira na loja.' },
    { id: 'demo-cli-4', nome: 'Escola Arco-Íris', telefone: '(43) 3524-1010', email: 'contato@arcoiris.exemplo', documento: '', endereco: end('Bandeirantes', 'PR'), obs: 'Pedidos em quantidade para eventos.' },
  ]
  const ped = (numero: number, c: number, data: string, status: string, itens: { nome: string; qtd: number; precoCents: number; custoCents: number }[], recebido: number, nomeCanal = 'Venda Direta', entrega = '', taxa = 0) => {
    const k = canal(nomeCanal); const cli = clientes[c]
    return { id: `demo-ped-${numero}`, numero, clienteId: cli.id, clienteNome: cli.nome, data, entrega, status, itens, descontoCents: 0, freteCents: 0, freteGratis: false, moeda: '', valorMoedaCents: 0, cotacao: 0, valorFinalCents: 0, contaFinId: '',
      recebidoCents: recebido, obs: '', baixas: [], canalId: k.id, canalNome: k.nome, origem: nomeCanal === 'Venda Direta' ? 'Instagram' : '', taxaCents: taxa, impostoCents: 0 }
  }
  const it = (nome: string, qtd: number, preco: number, custo: number) => ({ nome, qtd, precoCents: R(preco), custoCents: R(custo) })
  const pedidos = [
    ped(1, 0, dia(24), 'entregue', [it('Vaso Geométrico', 2, 59.9, 21.4)], R(119.8)),
    ped(2, 3, noMes(16), 'entregue', [it('Chaveiro Brasão', 60, 9.5, 3.1)], R(570)),
    ped(3, 1, noMes(10), 'entregue', [it('Suporte De Celular', 3, 24.9, 8.6)], R(74.7), 'Mercado Livre', '', R(26.9)),
    ped(4, 2, noMes(6), 'pronto', [it('Caneca Personalizada Time', 2, 79.9, 34.8)], R(80), 'Venda Direta', dia(-2)),
    ped(5, 0, noMes(4), 'producao', [it('Ímã De Geladeira Personalizado', 24, 9.9, 2.9)], R(118.8), 'Venda Direta', dia(-5)),
    ped(6, 3, noMes(2), 'confirmado', [it('Chaveiro Brasão', 120, 9, 3.1)], R(540), 'Venda Direta', dia(-10)),
    ped(7, 1, noMes(1), 'orcamento', [it('Vaso Geométrico', 1, 59.9, 21.4), it('Suporte De Celular', 2, 24.9, 8.6)], 0),
    ped(8, 2, dia(33), 'entregue', [it('Caneca Personalizada Time', 1, 79.9, 34.8)], R(79.9)),
  ]
  for (const p of pedidos) if (p.recebidoCents > 0 && p.canalNome === 'Venda Direta') p.contaFinId = 'demo-fin-1' // caiu na conta da empresa
  const prontos = [
    { id: 'demo-pro-1', nome: 'Chaveiro Brasão', qtd: 35, minimo: 20, custoCents: R(3.1), precoCents: R(9.5) },
    { id: 'demo-pro-2', nome: 'Suporte De Celular', qtd: 4, minimo: 5, custoCents: R(8.6), precoCents: R(24.9) },
    { id: 'demo-pro-3', nome: 'Vaso Geométrico', qtd: 3, minimo: 2, custoCents: R(21.4), precoCents: R(59.9) },
  ]
  const desc = (id: string, nome: string, g: number) => ({ id, nome, g, restante: 0, acabou: false, antes: 'em_uso' })
  const producoes = [
    { id: 'demo-prd-1', quando: quandoNoMes(15), nome: 'Chaveiro Brasão', qtd: 60, descontos: [desc('demo-fil-1', 'PLA Preto', 240), desc('demo-fil-3', 'PLA Vermelho', 120)], insumos: [{ nome: 'Argola de chaveiro', qtd: 60 }] },
    { id: 'demo-prd-2', quando: quandoNoMes(9), nome: 'Suporte De Celular', qtd: 4, descontos: [desc('demo-fil-2', 'PLA Branco', 180)] },
    { id: 'demo-prd-3', quando: quandoNoMes(5), nome: 'Caneca Personalizada Time', qtd: 2, descontos: [desc('demo-fil-3', 'PLA Vermelho', 150), desc('demo-fil-1', 'PLA Preto', 140)], insumos: [{ nome: 'Caneca de alumínio', qtd: 2 }] },
    { id: 'demo-prd-4', quando: quandoNoMes(3), nome: 'Ímã De Geladeira Personalizado', qtd: 24, descontos: [desc('demo-fil-4', 'PETG Azul', 600)], insumos: [{ nome: 'Ímã de neodímio', qtd: 24 }] },
  ]
  // Fila de Produção: dois itens feitos (aparecem em Análises) e um esperando.
  const itemFila = (id: string, imp: number, diaFila: string, produto: string, parte: string, impressoes: number, pecas: number, horas: number, cor: string, g: number, status: string, rolo = '') => ({
    id, impressoraId: `demo-imp-${imp}`, impressora: impressoras[imp - 1].name, dia: diaFila, produto, parte, impressoes, pecasPorImpressao: pecas, horas, cores: [{ cor, g }], pedido: 0, status,
    descontos: status === 'feito' ? [desc(rolo, cor, g * impressoes)] : [] })
  const fila = [
    itemFila('demo-fila-1', 1, dia(4), 'Chaveiro Brasão', 'Chaveiro', 3, 20, 2.5, 'Preto', 80, 'feito', 'demo-fil-1'),
    itemFila('demo-fila-2', 2, dia(2), 'Ímã De Geladeira Personalizado', 'Ímã', 2, 12, 1.5, 'Azul', 60, 'feito', 'demo-fil-4'),
    itemFila('demo-fila-3', 1, dia(-1), 'Caneca Personalizada Time', 'Escudo', 1, 2, 3, 'Vermelho', 45, 'fila'),
  ]
  const socios = [
    { id: 'demo-soc-1', nome: 'Você', participacao: 50, ativo: true },
    { id: 'demo-soc-2', nome: 'Sócio Investidor', participacao: 50, ativo: true },
  ]
  const lanc = (id: string, dias: number, tipo: string, categoria: string, valor: number, descricao = '', extra: Record<string, unknown> = {}) =>
    ({ id, data: noMes(dias), tipo, categoria, valorCents: R(valor), descricao, contaId: '', referente: '', socioId: '', devolver: false, vence: '', aPagar: false, compraId: '', contaFinId: '', pagoComId: '', ...extra })
  const contasFin = [
    { id: 'demo-fin-1', tipo: 'conta', nome: 'Conta PJ', banco: 'Nubank', dono: '', bandeira: '', final: '', fechamento: 0, vencimento: 0, saldoInicialCents: R(1500), saldoDesde: dia(40), bancoCodigo: '260', agencia: '0001', numero: '12345678-9', ativa: true },
    { id: 'demo-fin-2', tipo: 'cartao', nome: '', banco: 'Inter', dono: '', bandeira: 'Mastercard', final: '4821', fechamento: 13, vencimento: 20, saldoInicialCents: 0, saldoDesde: '', bancoCodigo: '', agencia: '', numero: '', ativa: true },
    { id: 'demo-fin-3', tipo: 'cartao', nome: '', banco: 'Itaú', dono: 'demo-soc-2', bandeira: 'Visa', final: '2734', fechamento: 5, vencimento: 12, saldoInicialCents: 0, saldoDesde: '', bancoCodigo: '', agencia: '', numero: '', ativa: true },
  ]
  const contas = [
    { id: 'demo-cf-1', nome: 'Conta De Luz', categoria: 'Energia', valorCents: R(180), dia: 10, diaUtil: true, ativa: true, desde: dia(90).slice(0, 7) },
    { id: 'demo-cf-2', nome: 'Internet', categoria: 'Internet e telefone', valorCents: R(99.9), dia: 15, diaUtil: true, ativa: true, desde: dia(90).slice(0, 7) },
    { id: 'demo-cf-3', nome: 'DAS Do MEI', categoria: 'Impostos (DAS)', valorCents: R(76.9), dia: 20, diaUtil: true, ativa: true, desde: dia(90).slice(0, 7) },
  ]
  const mesAtual = dia(0).slice(0, 7)
  const lancamentos = [
    lanc('demo-l-1', 2, 'despesa', 'Embalagem', 64.5, 'Caixas kraft e fita', { contaFinId: 'demo-fin-1' }),
    lanc('demo-l-2', 8, 'despesa', 'Marketing', 50, 'Impulsionamento no Instagram', { contaFinId: 'demo-fin-1' }),
    { ...lanc('demo-l-3', 0, 'aporte', 'Equipamento', 3500, 'Impressora Bambu Lab A1', { socioId: 'demo-soc-2' }), data: dia(40) },
    lanc('demo-l-4', 12, 'aporte', 'Material', 520, 'Filamentos no cartão', { socioId: 'demo-soc-2', devolver: true, vence: dia(-18) }),
    lanc('demo-l-5', 5, 'despesa', 'Peças e ferramentas', 89.9, 'Bicos e espátula', { socioId: 'demo-soc-1' }),
    lanc('demo-l-7', 1, 'retirada', 'Pró-labore', 600, 'Pró-labore do mês', { socioId: 'demo-soc-1' }),
    { ...lanc('demo-l-6', 3, 'despesa', 'Internet e telefone', 99.9, '', { contaFinId: 'demo-fin-1' }), contaId: 'demo-cf-2', referente: mesAtual },
  ]
  const j = (v: unknown) => JSON.stringify(v)
  return {
    'makercusto:impressoras': j(impressoras), 'makercusto:filamentos': j(filamentos), 'makercusto:fornecedores': j(fornecedores), 'makercusto:insumos': j(insumos),
    'makercusto:calculos': j(calculos), 'makercusto:produtos': j(produtos), 'makercusto:clientes': j(clientes), 'makercusto:pedidos': j(pedidos),
    'makercusto:prontos': j(prontos), 'makercusto:canais': j(canais), 'makercusto:producoes': j(producoes), 'makercusto:fila': j(fila), 'makercusto:socios': j(socios),
    'makercusto:lancamentos': j(lancamentos), 'makercusto:contas-fixas': j(contas), 'makercusto:contas-fin': j(contasFin), 'makercusto:abrir': 'calculadora',
  }
}
