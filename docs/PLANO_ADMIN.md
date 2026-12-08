# Plano: Área administrativa (07/12/2026)

Pedido do dono: um lugar só dele para mudar configurações sem pedir ao Claude, receber pedidos de ajuda e ver como o app está sendo usado, para decidir melhorias.
Status: **aprovado em 07/12/2026. Fases 1 e 2 e a planilha de usuários feitas em 07/12** (migração `20261208000000_admin.sql`, tela `AreaAdmin.tsx`). Falta da fase 3: mensagem dentro do app para um grupo.

## Princípios
- Um lugar só: a atual "Área do dono (tarefas e QA)" vira uma aba da Área administrativa. Nada duplicado.
- Poucos números, olhados toda semana. Número que não muda uma decisão nos próximos 30 a 60 dias fica de fora.
- Plano gratuito: tudo no Supabase que já existe, sem ferramenta de analytics paga.
- Privacidade: guardar só o que o app precisa (quem, o quê, quando, em qual tela). Nada de conteúdo dos cálculos, clientes ou pedidos dos usuários.

## Abas
1. **Resumo**: os números da semana (ver "Painel de decisão").
2. **Usuários**: lista com último acesso, plano, áreas que usa e um sinal "sumiu" (não volta há 14 dias).
3. **Ajuda (tickets)**: pedidos de ajuda que chegam pelo app.
4. **Configurações**: valores que o dono muda na hora.
5. **Tarefas e QA**: a área de hoje, sem mudança.

## Fase 1: Configurações e tickets (primeiro lote)
- **Configurações** (tabela `config_sistema`, chave e valor, só o dono altera):
  - WhatsApp do suporte (hoje fica no código; passa a ser editável).
  - Aviso para todos: uma faixa no topo do app com texto e data de fim (ex.: "Manutenção hoje às 22h").
  - Liga/desliga de recursos novos: **depois** (ainda não feito).
- **Tickets** (tabela `tickets`):
  - Tocar na versão abre "Pedir ajuda": a pessoa escreve o problema. Versão, tela e aparelho vão junto, sozinhos.
  - O dono vê a lista (aberto, respondendo, resolvido), responde pelo WhatsApp ou e-mail com um toque e marca como resolvido.
  - O WhatsApp direto continua como opção.

## Fase 2: Registro de uso e Painel de decisão
- **Registro de uso** (tabela `eventos`: usuário, evento, tela, versão, data). Só uns 12 eventos-chave, por exemplo: entrou, calculou, salvou produto, criou pedido, registrou produção, importou extrato, lançou movimento, abriu dica, pediu ajuda.
- **Painel de decisão** (8 a 10 números, por semana):
  1. **Cadastros**: quantos entraram e quantos vieram da calculadora sem conta (conversão).
  2. **Ativação**: % dos novos que chegam ao "momento de valor" em até 7 dias. Hipótese: salvar o primeiro produto com custo. Uma referência de mercado é mirar acima de 40% na primeira semana.
  3. **Ativos na semana** e quantos voltaram na 2ª e na 4ª semana (retenção simples).
  4. **Uso por área**: % dos ativos que usam Calculadora, Produto, Pedidos, Produção, Financeiro, Extrato e Dicas. Área pouco usada pede explicação melhor ou corte.
  5. **Onde travam**: telas abertas sem salvar e erros ao salvar (o painel de salvamento já registra).
  6. **Versão**: quantos estão em versão antiga.
  7. **Pagantes** (quando a cobrança existir): quantos, receita do mês e cancelamentos.
- Cada número com uma frase do tipo "o que fazer se cair".

## Fase 3: Ações a partir dos números
- Mensagem dentro do app para um grupo (ex.: quem não voltou há 14 dias, ou quem não salvou nenhum produto).
- Exportar a lista de usuários em planilha.

## Decisões do dono antes de começar
- [x] Aprovar as abas e a ordem das fases (07/12).
- [ ] Momento de valor da ativação: começou como "Salvou produto"; o dono troca em Configurações.
- [ ] Texto curto na política de privacidade sobre o registro de uso.
- [x] Número do WhatsApp do suporte: (43) 99865-0196, editável em Configurações.

## Referências
- Lenny Rachitsky, "The most important bottom-up SaaS metrics to track" (ativação e retenção).
- Under30CEO, "The Essential Metrics Dashboard for Early-Stage SaaS" (8 a 12 números, semanal, só o que muda decisão).
- Statsig, "5 Key Activation Metrics for SaaS" (ativação e adoção de recursos).
