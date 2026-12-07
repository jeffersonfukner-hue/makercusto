# Conferir extrato (Financeiro, plano Pro)

Autorizado pelo dono em 05/12/2026. Motor trazido do Kit Casa Pré (`src/domain/conciliacao`), tela em `src/ConferirExtrato.tsx`, banco nas migrações `20261205030000_conciliacao_extrato.sql` e `20261205040000_conciliacao_ajustes.sql`.

## Como funciona
1. Em Bancos e cartões, a conta ganha código do banco, agência e conta com dígito (opcional; o código vem sozinho ao escolher o banco da lista).
2. Em Conferir extrato, a pessoa importa o OFX do banco. O arquivo é lido no aparelho; só as linhas vão para a nuvem.
3. O app reconhece a conta pelo banco, agência e conta do arquivo. Sem reconhecer, usa a conta escolhida na tela e avisa.
4. A mesma linha do banco nunca entra duas vezes (chave por FITID ou data+valor+texto).
5. Conferência automática: linha e lançamento com o mesmo valor, mesmo sinal e até 5 dias de diferença. Confiança alta vira conferida; média vira sugestão ("Confirmar"). Fatura de cartão paga pela conta casa com a soma das compras.
6. Saída sem lançamento recebe alerta: recorrente nunca lançada, duplicidade no dia, valor de teste (até R$ 5), exterior/IOF, tarifa, estabelecimento novo (só informativo).
7. A pessoa resolve o resto: escolher um ou mais lançamentos que somam o valor, justificar ("não precisa lançar", com motivo) ou revisar o alerta ("É nossa" ou "Contestar", com anotação).

## Regras travadas no banco
- Vínculo só pelas funções `vincular_linha_extrato` (confere conta, janela de 90 dias e soma exata) e `desvincular_linha_extrato`.
- Um lançamento confere uma linha só. Apagar ou mudar valor, data, conta ou tipo do lançamento solta o vínculo e a linha volta para "A conferir".
- Justificar e revisar alerta exigem anotação.
- Desfazer a importação apaga as linhas novas daquele arquivo (com vínculos e justificativas); os lançamentos do app não mudam.
- Recebimentos de pedido ganham data (`pedido_recebimentos`), gravada por gatilho quando o "Recebido" do pedido muda.

## Fica para depois
- Extrato de cartão de crédito (OFX de cartão é recusado com aviso).
- CSV e PDF do banco.

## Lançar a partir do extrato (07/12/2026)
- Na linha "A conferir" sem sugestão, "Lançar" cria despesa (saída) ou entrada (tipo receita) com data, valor e conta da linha, e já vincula.
- A categoria fica lembrada no aparelho pela descrição do banco (sem números).
- A tela fica em Bancos e cartões, embaixo das contas.
- Extrato de exemplo: `public/extrato-demo.ofx` (bate com a conta Nubank da demo: 260, 0001, 12345678-9).
- Aprovar tudo (07/12/2026, pedido do dono): botão flutuante em "A conferir". Linha com sugestão confere com ela; sem sugestão vira movimento com a categoria lembrada ou "A classificar", e confere. Alertas seguem abertos. Corrige-se depois em Movimentos.
