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

Recomendo **três níveis com conta** (mais o "sem conta"):

| | Sem conta | Grátis (conta Google) | Maker (o "compartilhado") | Pro (o "full") |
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
| Catálogo de STL (futuro) | público | público | público | público + premium |

- Por que "Maker" pega o G-code: é o recurso que mais economiza tempo de quem imprime todo dia, e o motivo mais forte para sair do grátis. Pedidos e canais ficam no Pro porque servem a quem já vende de verdade: é o degrau natural depois de um tempo de uso.
- Teste reverso: 14 dias de Pro ao criar a conta. Depois cai no Grátis **sem apagar nada**: o que passou do limite fica só para ler, até a pessoa assinar ou apagar.
- **Limite por mês ou limite guardado?** Recomendo limite de itens guardados (ex.: 10 produtos). É mais fácil de entender ("tenho 10 vagas") e não frustra quem volta no mês seguinte. Limite por mês serve melhor para ações (ex.: "3 importações de G-code por mês" no Grátis, se quiser dar um gostinho). Dá para usar os dois.

## 4. "Compartilhado" e "full": cuidado com a privacidade
- Recomendo que **todos os planos tenham os dados privados**. Preço de custo, margem e clientes são segredo do negócio de cada maker: se um plano mais barato expõe dados, ele perde confiança. E dado de cliente (nome, telefone) é dado pessoal de terceiros: compartilhar exige base legal pela LGPD, não dá para usar como moeda de desconto.
- A diferença entre os planos fica em **recursos** e no **acesso ao catálogo**: o mais barato só vê a parte pública; o Pro vê também o premium. Compartilhar alguma coisa (publicar um STL, aparecer no ranking) é sempre escolha da pessoa, peça por peça, em qualquer plano.
- Por isso sugiro os nomes **Maker** e **Pro**, em vez de "compartilhado" e "full": o nome diz o que a pessoa ganha, não o que ela perde.

## 5. Preço (hipótese para validar)
- Maker: R$ 14,90 por mês. Pro: R$ 29,90 por mês. Anual com 2 meses grátis (R$ 149 e R$ 299).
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

## 7. Como implementar (depois de aprovado)
1. Tabela `assinaturas` (pessoa, plano, válido até, origem). Só o servidor escreve, pelo aviso do provedor de pagamento (função no Supabase). A pessoa só lê a dela.
2. Regra única `pode(plano, recurso)` e `limite(plano, recurso)` em `domain/planos.ts`, com testes. O banco também confere os limites (gatilho por plano), não só a tela.
3. Telas travadas usam o mesmo componente da tela sem conta (`TelaBloqueada`), com o plano que libera.
4. Telas novas: Planos (comparação e assinar) e Minha assinatura (plano, próxima cobrança, cancelar).
5. Teste de 14 dias ao criar a conta. A conta do dono fica no Pro.

## 8. Depois (fim da lista)
- Catálogo de STL no estilo MakerWorld: parte pública para todos e parte premium para o Pro; ranking de quem publica.
- Créditos por publicar STLs, que viram desconto na mensalidade do Pro.
- Exige: armazenamento de arquivos (custo), moderação, regras de direito autoral (só modelos que a pessoa pode distribuir) e denúncia.

## 9. Decisões para o dono
1. Três níveis com conta (Grátis, Maker, Pro) e os nomes Maker e Pro?
2. A tabela de recursos por plano (seção 3) está boa? Algo para mudar de lugar?
3. Limite do Grátis: 10 produtos guardados? Mais algum limite por mês?
4. Teste de 14 dias com tudo liberado ao criar a conta?
5. Dados privados em todos os planos, e a diferença só em recursos e catálogo?
6. Preço e provedor: seguir com as hipóteses (R$ 14,90 e R$ 29,90; Asaas) ou validar antes com makers?

## Fontes
- Freemium e teste reverso: resources.rework.com/pt/libraries/saas-growth/free-to-paid-conversion, payproglobal.com/pt_br/respostas/o-que-e-o-preco-freemium-do-saas, amplitude.com/blog/reverse-trial, userpilot.com/blog/freemium-saas, techcrunch.com/2023/02/02/optimizing-freemium-products-challenges-and-opportunities
- Asaas: quasa.io/pt/media/asaas-ou-iugu-tarifa-publicada-vence-ate-o-volume-pedir-proposta (tabela consultada em 16/10/2026), blog.asaas.com/?p=281905 (Pix em 64% das transações), docs.asaas.com/reference/assinaturas-1.md
- Mercado Pago: mercadopago.com.br/ferramentas-para-vender/assinaturas, mercadopago.com.br/blog/pix-automatico-vender-pacotes-assinaturas
- Referências de mercado: apps.apple.com/br/app/id6504573310 (Custos 3D, R$ 7,90), hotmart.com/pt-br/marketplace/produtos/preco-certo-3d/W105803014S
