# Plano: planos e cobrança

Pedido do dono em 29/11/2026. A parte "sem conta" já está feita; os planos pagos e a cobrança esperam aprovação.
Preços, provedor e limites abaixo são propostas: a decisão é do dono.

## 1. Já aplicado: sem conta é só a calculadora
- Sem conta: calculadora no básico e no avançado (tempos, energia, falhas, itens comprados digitados). Nada é salvo, não importa G-code e não usa rolos ou impressoras cadastrados.
- No lugar do "Salvar" aparece o convite para entrar com Google. As outras telas (Produto, Pedidos, Painel, Canais, Consignação, Cadastros) mostram o que a área faz, um **exemplo fixo** e o botão de entrar. O exemplo nunca usa dados da pessoa: assim ninguém usa a demonstração para calcular os próprios preços sem conta.
- Dicas continuam abertas (atraem visita).
- Com conta, hoje, está tudo liberado, até os planos serem aprovados.

## 2. O que a pesquisa mostrou (boas práticas)
- **Freemium funciona quando o grátis é útil mas tem um limite ligado ao crescimento.** O plano gratuito deve ser útil a ponto de a pessoa escolher o produto, e limitado a ponto de o crescimento de uso pedir o upgrade. O limite deve frear quem cresce, sem frustrar quem está começando, e o caminho para pagar deve ser simples.
- **Teste reverso (reverse trial):** quem cria a conta ganha uns dias com tudo liberado e depois cai no grátis. Encurta o tempo até a pessoa ver o valor das partes pagas e costuma converter mais do que freemium puro (Toggl e Canva usam). Indicado para o MakerCusto: a pessoa importa um G-code, monta um pedido, vê o lucro por canal, e depois sente falta.
- **Métrica de limite:** o limite deve acompanhar o jeito natural de crescer. No MakerCusto, isso é o número de produtos guardados e o uso de recursos que dão trabalho (G-code, pedidos).
- **Cobrança no Brasil:** Pix já é a forma mais usada. A recorrência existe em cartão, boleto e agora Pix Automático, que exige CNPJ ativo há mais de 6 meses (MEI serve) e valor fixo por plano.
- **Mercado de referência:** há um app de cálculo de custo de impressão 3D vendido por R$ 7,90 (compra única) e planilhas de precificação na Hotmart. O valor do MakerCusto está no que eles não fazem: G-code com várias cores e objetos, pedidos, canais e estoque.

## 3. Proposta de planos

Recomendo **três níveis com conta** (mais o "sem conta"). A biblioteca de receitas nasce junto com o Comunidade; o catálogo de STL e o ranking crescem a partir dela.

| | Sem conta | Grátis (conta Google) | Comunidade (o "compartilhado") | Pro (o "full") |
|---|---|---|---|---|
| Calculadora básica e avançada | sim | sim | sim | sim |
| Salvar cálculos e produtos | não | até 10 produtos | ilimitado | ilimitado |
| Rolos, impressoras, marcas, cores | não | até 5 rolos e 1 impressora | sim | sim |
| Importar G-code (placas, cores, objetos) | não | não (só no teste de 14 dias) | sim | sim |
| Produto com várias partes | não | 1 produto | sim | sim |
| Painel e respostas de produção | não | resumo | sim | sim |
| Estoque de insumos e produtos prontos | não | não | sim | sim |
| Onde vender (preço por canal, zona morta) | exemplo | exemplo | sim | sim |
| Pedidos, clientes, consignação | não | não | não | sim |
| Taxas por canal no lucro dos pedidos | não | não | não | sim |
| Seus produtos na biblioteca | - | - | sim, só a parte técnica (com poucas vagas privadas) | só os que você publicar |
| Usar receitas da biblioteca | não | ver | usar | usar, mais o premium |

- Por que o Comunidade pega o G-code: é o recurso que mais economiza tempo de quem imprime todo dia, e o motivo mais forte para sair do grátis. Pedidos e canais ficam no Pro porque servem a quem já vende de verdade: é o degrau natural depois de um tempo de uso.
- Teste reverso: 14 dias de Pro ao criar a conta. Depois cai no Grátis **sem apagar nada**: o que passou do limite fica só para ler, até a pessoa assinar ou apagar.
- **Limite por mês ou limite guardado?** Recomendo limite de itens guardados (ex.: 10 produtos). É mais fácil de entender ("tenho 10 vagas") e não frustra quem volta no mês seguinte. Limite por mês serve melhor para ações (ex.: "3 importações de G-code por mês" no Grátis, se quiser dar um gostinho). Dá para usar os dois.

## 4. "Compartilhado" e "full" (esclarecido pelo dono em 29/11/2026)
O compartilhado não envolve dado pessoal, cliente nem pedido. Envolve **os produtos que a pessoa salva**: o cálculo e o STL. No plano mais barato, esses produtos entram numa biblioteca da comunidade, e outra pessoa pode usar aquele cálculo como base para calcular o custo dela. No Full, tudo fica privado, a não ser que a pessoa escolha publicar um produto.

**Avaliação: a ideia é boa e dá ao app um diferencial que as calculadoras não têm.** A biblioteca cresce sozinha com o uso, e cada produto publicado economiza o trabalho de outra pessoa (gramas por cor, tempo, partes, purga). Cuidados para funcionar:
- **Compartilhar a receita técnica, não os preços.** Vai para a biblioteca: material, gramas por cor (peça, purga e torre), tempo por parte, peças por placa, impressora, camada, itens comprados (só o nome e a quantidade) e o STL. Fica privado sempre: preço do filamento, valor da sua hora, margem, preço de venda e fornecedores. Quem usa a receita recalcula com os próprios custos, o que é mais útil, porque cada um paga um preço diferente no rolo e na energia.
- **Avisar antes, sem surpresa.** Ao assinar o plano e na hora de salvar: "neste plano, seus produtos entram na biblioteca da comunidade (só a parte técnica)". Mostrar um selo "Público" em cada produto.
- **Autor com apelido.** Na biblioteca aparece um apelido escolhido pela pessoa, não o nome nem o e-mail.
- **STL só de quem pode distribuir.** A pessoa confirma que o modelo é dela ou que a licença permite (ex.: Creative Commons), escolhe a licença e existe um botão de denúncia. Modelo de terceiros sem licença não entra.
- **Válvula de escape.** O compartilhado pode ter poucas vagas privadas (ex.: 3 produtos) para um trabalho sob encomenda que o cliente não quer exposto. Quem precisa de tudo privado vai para o Full.
- **Sair do plano.** Ao subir para o Full, a pessoa escolhe se tira os produtos dela da biblioteca. Ao cancelar, o que já foi publicado continua com a licença escolhida, e ela pode despublicar.

**Aprovado pelo dono (29/11/2026): o que se compartilha é a ficha técnica do produto.** Quem acha um produto igual ao seu (ex.: a caneca que muita gente vende) não precisa refazer nem reconfigurar: abre a ficha, troca os valores de filamento e de custo pelos seus e ajusta só o que for diferente.
- **Foto do produto:** cada ficha pode ter uma ou mais fotos da peça impressa, para a pessoa reconhecer que é exatamente o mesmo produto. A foto é reduzida no próprio aparelho antes de enviar (ex.: até 1200 px, formato WebP, uns 150 KB), para caber no plano gratuito do Supabase Storage (1 GB). Só foto da peça, com denúncia como no STL.
- **Busca por nome e foto:** a biblioteca procura pelo nome do produto (sem acento) e mostra a foto na lista.

Nomes sugeridos: **Comunidade** (o compartilhado) e **Pro** (o full). "Comunidade" diz o que a pessoa ganha (a biblioteca dos outros) e o que dá em troca.

## 5. Preço (hipótese para validar)
- Comunidade: R$ 14,90 por mês. Pro: R$ 29,90 por mês. Anual com 2 meses grátis (R$ 149 e R$ 299). O Comunidade pode ser mais barato justamente porque a pessoa contribui com a biblioteca..
- Conta de bolso: um único pedido salvo de prejuízo, ou uma zona morta evitada na Shopee (até R$ 6,69 por peça), já paga o mês.
- Validar antes de fixar: perguntar a 5 a 10 makers quanto pagariam, e testar com a lista de espera.

## 6. Provedor de cobrança (gasto e conta externa: decisão do dono)
| | Asaas | Mercado Pago (Assinaturas) |
|---|---|---|
| Mensalidade | não tem | não tem |
| Taxas | Pix ou boleto R$ 1,99 (R$ 0,99 nos 3 primeiros meses); cartão 2,99% + R$ 0,49 | conferir no painel; tem promoção de taxa para assinaturas |
| Recorrência | assinatura no cartão, boleto e Pix Automático | link de assinatura, cobrança automática e nova tentativa se recusar |
| Integração | API de assinaturas e aviso (webhook) | API e link pronto |

Recomendo o **Asaas** pela tabela publicada simples e pelo Pix Automático. Os dois funcionam com MEI.

## 7. Implementado em 29/11/2026 (itens 1 a 3 e 5; falta a cobrança)
1. Tabela `assinaturas` (pessoa, plano, válido até, origem). Só o servidor escreve, pelo aviso do provedor de pagamento (função no Supabase). A pessoa só lê a dela.
2. Regra única `pode(plano, recurso)` e `limite(plano, recurso)` em `domain/planos.ts`, com testes. O banco também confere os limites (gatilho por plano), não só a tela.
3. Telas travadas usam o mesmo componente da tela sem conta (`TelaBloqueada`), com o plano que libera.
4. Telas novas: Planos (comparação e assinar) e Minha assinatura (plano, próxima cobrança, cancelar).
5. Teste de 14 dias ao criar a conta. A conta do dono fica no Pro.

### Base da cobrança pronta, sem provedor (29/11/2026)
- Banco (`20261130110000_cobranca.sql`): situação (em dia, pendente, cancelada), forma de pagamento, 5 dias de tolerância depois do vencimento (cancelada não tem), registro dos avisos do provedor (cada aviso vale uma vez) e `aplicar_evento_cobranca`, que só o servidor chama. Conta do dono nunca é mexida. Teste em `supabase/rls10.test.ts`.
- Função `supabase/functions/asaas-webhook` (não publicada): confere o token do Asaas, entende o aviso (`_shared/asaas.ts`, com testes) e aplica. Pago libera até o vencimento mais um ciclo (mensal ou anual).
- App: aviso no topo (teste acabando, vence em até 3 dias no Pix comum, pagamento pendente, cartão recusado, cancelada) e "Minha assinatura" na tela Planos. Regra em `avisoAssinatura` (`domain/planos.ts`).

### Para ligar (quando o dono criar a conta no Asaas)
1. Criar a conta de testes (sandbox) do Asaas e um token para o aviso (webhook).
2. Guardar o segredo `ASAAS_WEBHOOK_TOKEN` no Supabase e publicar `asaas-webhook` sem exigir login (`verify_jwt = false`).
3. No painel do Asaas, cadastrar o endereço da função e os eventos de pagamento e assinatura.
4. Fazer o botão Assinar: uma função cria o cliente e a assinatura no Asaas com a referência `<id da pessoa>:<plano>:<ciclo>` e devolve o link de pagamento. Depois: pagar, trocar cartão e cancelar.
5. Conferir no sandbox: nomes dos eventos e como o Pix Automático aparece. Só depois, a conta de verdade.

## 8. Depois (fim da lista)
- Catálogo de STL no estilo MakerWorld, a partir da biblioteca de receitas: parte pública para todos e parte premium para o Pro; ranking de quem publica.
- Créditos por publicar STLs, que viram desconto na mensalidade do Pro.
- Exige: armazenamento de arquivos (custo), moderação, regras de direito autoral (só modelos que a pessoa pode distribuir) e denúncia.

## 9. Decisões para o dono
Aprovados pelo dono em 29/11/2026: nomes Grátis, Comunidade e Pro; tabela da seção 3; Grátis com 10 produtos; teste de 14 dias do Pro; ficha técnica com foto e 3 vagas privadas no Comunidade (as vagas entram junto com a biblioteca).

Decididos pelo dono em 29/11/2026 (noite):
- Formas de pagamento: cartão, Pix Automático e Pix comum. Sem boleto (leva dias para compensar; Pix libera na hora).
- Plano anual com desconto: 12 meses pelo preço de 10 (`ANUAL_PAGA_MESES`).
- Tolerância de 5 dias depois do vencimento: aprovada.
- Nota fiscal automática pelo Asaas: aprovada (confirmar no Asaas se vale para MEI e o custo, ao criar a conta).

Decididos em 30/11/2026:
- Teste da conta nova: 7 dias do plano Comunidade (não mais 14 dias de Pro). Pro só com pagamento: evita que alguém use tudo de graça para copiar o sistema.
- Preço: Comunidade R$ 14,90 por mês (R$ 149,00 por ano); Pro R$ 29,90 por mês (R$ 299,00 por ano). Em `PRECO_MENSAL` (`domain/planos.ts`).

Fundadores do Pro: aprovados e implementados (ver `docs/DECISOES.md`). Ao fazer o botão Assinar, cobrar R$ 19,90/R$ 199,00 de quem `pode_ser_fundador`.

Em aberto: conta no Asaas (quando o dono puder) e a data de lançamento (para `reabrir_ate` = lançamento + 1 ano).

## 10. Período de lançamento e limites por dia (13/12/2026, aprovado pelo dono)
- **Lançamento:** até 31/01/2027 (o dono muda em Área do dono > Configurações), toda conta usa como **Pro**, sem limites. Plano pago em dia vale primeiro. Depois, cada conta volta à regra de sempre (teste de 7 dias do Comunidade, depois Grátis), sem perder dados. Faixa no app avisa a data.
- **Custo de cada recurso (levantado em 13/12):** Personalizador, importar G-code e ficha de impressão, atalho dos Achados rodam no aparelho da pessoa (custo zero). O resto é texto no banco: em 13/12 o banco inteiro tinha 15 MB, e os dados do app uns 2 MB com 5 contas. O Supabase grátis dá 500 MB, 50 mil usuários ativos e 500 mil chamadas de função por mês; o pago começa em US$ 25/mês (8 GB, 100 mil usuários). Com o Pro a R$ 29,90, uns 5 ou 6 assinantes pagam o Supabase pago. Conclusão: o limite do Grátis é para dar motivo de assinar, não para economizar servidor; o Pro pode ser ilimitado.
- **Limites por dia** (contados no banco, função `usar_recurso`; dia no fuso de São Paulo):

| Ação | Grátis | Comunidade | Pro |
|---|---|---|---|
| Personalizador (cada arquivo; lote conta um por nome; anel de teste não conta) | 3 | 10 | sem limite |
| Importar G-code (cada vez que escolhe arquivos) | 3 | sem limite | sem limite |
| Ler anúncio nos Achados (link ou atalho) | 5 | 20 | sem limite |

- Cadastros continuam com os limites de antes (Grátis: 10 produtos, 5 rolos, 1 impressora). Pedidos, clientes, consignação e financeiro: só Pro.
- **Comunidade (o dono quer manter; estudar mais limites que levem ao Pro):** ideias para decidir depois, sem nada aplicado:
  - Personalizador: 10 por dia (aplicado) e lote de até 20 nomes por vez.
  - Comparar versões do produto pela ficha de impressão: só no Pro.
  - Achados: 20 leituras por dia (aplicado); quadro Kanban completo no Pro, lista simples no Comunidade.
  - Notas rápidas: 5 notas no Comunidade, 20 no Pro.
  - Relatórios e exportação (CSV/planilha do período): Pro.

## Fontes
- Freemium e teste reverso: resources.rework.com/pt/libraries/saas-growth/free-to-paid-conversion, payproglobal.com/pt_br/respostas/o-que-e-o-preco-freemium-do-saas, amplitude.com/blog/reverse-trial, userpilot.com/blog/freemium-saas, techcrunch.com/2023/02/02/optimizing-freemium-products-challenges-and-opportunities
- Asaas: quasa.io/pt/media/asaas-ou-iugu-tarifa-publicada-vence-ate-o-volume-pedir-proposta (tabela consultada em 16/10/2026), blog.asaas.com/?p=281905 (Pix em 64% das transações), docs.asaas.com/reference/assinaturas-1.md
- Mercado Pago: mercadopago.com.br/ferramentas-para-vender/assinaturas, mercadopago.com.br/blog/pix-automatico-vender-pacotes-assinaturas
- Referências de mercado: apps.apple.com/br/app/id6504573310 (Custos 3D, R$ 7,90), hotmart.com/pt-br/marketplace/produtos/preco-certo-3d/W105803014S

## 11. Contador e fila dos Fundadores (14/12/2026, pedido do dono)
- **Contador público:** "37/100 vagas reservadas" com barra, na página inicial e em Planos. Conta e-mails diferentes somando a lista da página inicial, a lista de Fundadores com conta e quem já é fundador. Passou de 100: fica em 100/100 e mostra quantas pessoas estão na lista de espera.
- **Ordem de interesse:** a primeira vez que o e-mail entrou em qualquer lista. As primeiras 100 têm a vaga reservada; o resto é lista de espera.
- **Quando a venda abrir (a ligar com a cobrança):** cada vaga reservada recebe o aviso por e-mail e tem **7 dias** (confirmado pelo dono em 14/12/2026, `FUNDADOR_PRAZO_DIAS`) para assinar o Pro pelo preço de Fundador. Quem não assinar no prazo perde a vez, e a vaga vai para o próximo da fila, com o mesmo prazo, e assim por diante.
- **Falta fazer na abertura:** o envio dos avisos; quem reservou só com o e-mail precisa entrar com uma conta Google do mesmo e-mail para assinar; a posição mostrada em Planos (hoje só a lista com conta) passa a ser a mesma da fila única.
