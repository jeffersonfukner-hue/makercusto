# Controle financeiro

Status: fase 1 pronta em 01/12/2026 (plano Pro). Decisões do dono no onboarding de 01/12/2026.

## O que é
O dinheiro real do mês: o que entrou dos pedidos, o que saiu e quanto sobrou. Tela Financeiro (menu lateral no computador; Mais no celular), com o mês escolhido nas setas.

## Decisões do dono (01/12/2026)
- Entra: despesas avulsas, contas fixas do mês, compras automáticas e retirada (pró-labore).
- Visão: resultado do mês (não fluxo de caixa dia a dia). Sem saldo de banco ou caixa.
- Resultado em dinheiro real: recebido dos pedidos menos tudo o que foi pago. O lucro estimado dos pedidos aparece à parte, para comparar (evita contar o filamento duas vezes).
- Despesa conta no mês em que foi paga.
- Contas fixas: lista do mês com vencimento e "Paguei" (ajusta o valor do mês); atrasada em vermelho.
- Categorias sugeridas e editáveis (a pessoa digita novas).
- Plano Pro.

## Como a conta é feita
- **Entrou** = recebido dos pedidos do mês (pela data do pedido, sem cancelados) menos as taxas do canal na proporção do que foi recebido. O imposto não sai daqui: ele é pago no DAS (lance como conta fixa).
- **Saiu** = compras de filamento do mês (data da compra no cadastro de filamentos) + despesas pagas no mês (avulsas e contas fixas), por categoria.
- **Sobrou** = Entrou - Saiu. **Ficou no negócio** = Sobrou - Retiradas.
- À parte: lucro estimado dos pedidos entregues no mês (o mesmo do Painel), quanto falta receber e contas fixas do mês ainda sem pagamento.

## Hipóteses (conferir no uso)
- Recebido conta no mês da data do pedido. Sinal e restante pagos em meses diferentes caem no mesmo mês. Melhoria: guardar a data de cada recebimento (fase 2).
- Compras de insumos (estoque) ainda não entram sozinhas: lance como despesa. Melhoria: a entrada no estoque perguntar o valor pago (fase 2).

## Nuvem
Tabelas `lancamentos` e `contas_fixas` (migração 20261201110000), com RLS, limite por pessoa (5000 e 50) e plano Pro conferido no banco.

## Depois
- Datas de recebimento por pedido; compras de insumos automáticas; aviso no Painel de conta vencendo; gráfico dos últimos 12 meses; exportar para planilha.

## Sócios (01/12/2026, aprovado pelo dono)
- Cadastro de 1 a 10 sócios, com nome e participação (%). Sócio que sai é desmarcado e o histórico fica.
- Despesa tem "Pago por": caixa da empresa ou um sócio. Paga por sócio, entra no custo do mês igual e vira crédito dele.
- Novo lançamento "Sócio colocou" (aporte): dinheiro, material ou equipamento. Não é receita nem despesa e não muda o resultado.
- Cada crédito escolhe: volta para o sócio (a empresa deve, com data opcional, ex.: cartão dele) ou fica como investimento (capital, ex.: impressora).
- "Devolução a sócio" abate o que a empresa deve, do que vence antes para o que vence depois. Não é despesa (o custo já entrou).
- Retirada tem tipo: pró-labore (trabalho) ou divisão de lucro, e pode dizer qual sócio retirou.
- Aba Sócios: investido, a devolver (com atraso), retirado; lista do que devolver com "Devolvi"; divisão sugerida do lucro do mês (sobrou menos pró-labore, pela participação).
- Depois: aviso no Painel de devolução vencendo (junto do aviso de contas, na fase 2).

## Reinvestimento antes da divisão (01/12/2026, aprovado pelo dono: "parte 1")
- Ordem da divisão do lucro do mês: o que sobrou, menos o pró-labore já pago, menos repor o material usado nas produções registradas do mês (filamento pelo preço do rolo, insumos pelo custo cadastrado), menos a reserva para reinvestir (% do que resta; padrão 10%, editável e salvo na conta), e o resto divide pela participação.
- Hipóteses: repor pelo mesmo preço pago; a reposição usa só o que foi registrado em produções.
- Parte 2 feita em 04/12 (sugestão de compra pela fila e pedidos; consumo médio depois). Parte 3 começou em 05/12 (aba Análises no Painel: 12 meses, produto, canal). Depois: o resto da área de Análises com gráficos (12 meses, produto, canal, hora de máquina, consumo por cor, clientes).

## Vencimento em dia útil (01/12/2026, pedido do dono)
- Conta fixa tem a opção "se cair em fim de semana ou feriado, vence no próximo dia útil" (marcada por padrão nas contas novas). Ex.: DAS do MEI vence dia 20 ou no dia útil seguinte (fonte: manual do PGMEI, Receita Federal).
- Feriados considerados: nacionais fixos, Carnaval (seg e ter), Sexta-feira Santa e Corpus Christi (src/domain/feriados.ts). Estaduais e municipais não entram.

## Nova compra (02/12/2026, aprovado pelo dono)
- Financeiro > Compras é o lugar para lançar o que foi comprado: loja, data, forma de pagamento, quem pagou e itens (filamento, insumo, outro) e frete.
- Filamento vira rolos no cadastro (um por unidade, com loja, marca, material e cor). Insumo soma no estoque com o preço novo. Outro vira despesa com categoria.
- Pix, débito e dinheiro: pagos na data. Cartão de crédito e boleto: parcelas mensais (até 24x), a 1ª no vencimento da fatura; ficam em Contas > Compras a pagar e entram no resultado no "Paguei".
- Paga por sócio: despesa paga por ele, com devolução em cada vencimento (ou investimento).
- Rastreio: "última compra" do mesmo filamento (marca + material + cor) mostra loja, preço e link do anúncio.
- Excluir a compra tira os lançamentos, os rolos não usados e devolve o estoque. Para corrigir, exclui e lança de novo (editar fica para depois).
- Depois: editar compra; fechamento da fatura do cartão (a data de vencimento segue informada à mão); escolher o tom exato do filamento na produção.

## Contas e cartões (02/12/2026, aprovado pelo dono)
- Conta no banco com saldo inicial numa data; saldo = inicial + entradas − saídas registradas desde então. Lançamento "a pagar" não mexe no saldo.
- Cartão guarda só banco, bandeira e 4 últimos números. Fechamento e vencimento calculam a fatura de cada compra.
- Fatura = parcelas do mesmo cartão da empresa com o mesmo vencimento. "Paguei a fatura" grava a conta que pagou (pago_com_id).
- Cartão ou conta de sócio: a compra entra como paga pelo sócio (crédito dele), como já era.
