# Plano: canais de venda (venda direta, marketplaces e loja física)

Situação em 29/11/2026: fases 1, 2 e 3 feitas (ver docs/DECISOES.md). Fase 4 fica para quando fizer falta no uso.

Pedido do dono em 29/11/2026. Plano para aprovar antes de implementar. Cobrança do app continua fora.
Taxas conferidas em fontes públicas em 29/11/2026. Elas mudam várias vezes por ano: no app, ficam editáveis e com a data em que foram conferidas.

## 1. O pedido, organizado

São 3 tipos de canal, não 4. O que muda de um para outro é **quem fica com quanto** e **como o produto sai do estoque**:

| Canal | Exemplos | O que tira do seu preço | Como sai do estoque |
|---|---|---|---|
| Venda direta | WhatsApp, Instagram, Facebook, YouTube, feira, indicação | Taxa do meio de pagamento (Pix zero; cartão e link cobram) e o frete, se você pagar | Pedido entregue |
| Marketplace | Mercado Livre, Shopee, TikTok Shop | Comissão em %, tarifa fixa por item, parte do frete grátis, afiliado (TikTok) | Pedido entregue |
| Loja física | Revenda (a loja compra) ou consignação (você deixa e recebe o que vender) | Revenda: desconto de atacado. Consignação: comissão da loja | Revenda: na entrega. Consignação: sai para a loja, mas continua seu até o acerto |

## 2. O que é necessário e o que não é

**Necessário (dá retorno logo):**
- Canal em cada pedido. Sem isso não existe "onde vendo mais e onde lucro mais".
- Taxas de cada canal descontadas no lucro do pedido. Hoje o lucro do pedido ignora a comissão do marketplace e mostra mais do que você ganha.
- Preço por canal. Boa prática de quem vende em vários lugares: o mesmo produto tem um preço em cada canal, porque a taxa de cada um é diferente.
- Alerta de degrau de preço (seção 3). É o ponto mais lucrativo do plano e quase ninguém faz direito.
- Consignação com acerto. Peça deixada em loja é dinheiro parado; sem controle, se perde.

**Importante, mas pode esperar:**
- Comparador "onde vender" para cada produto (depende das taxas por canal, então vem depois delas).
- Importar a planilha de vendas que cada marketplace exporta, para não digitar pedido de marketplace um por um.

**Não é necessário (ou não vale fazer agora):**
- Uma seção para cada rede social. WhatsApp, Instagram, Facebook e YouTube funcionam igual (você vende, recebe e entrega). Basta uma etiqueta "origem" no pedido, para saber de onde veio o cliente.
- Integração direta com as APIs do Mercado Livre, Shopee e TikTok (puxar pedidos, publicar anúncio, etiqueta, nota). Exige aprovação de app em cada plataforma, meses de trabalho e manutenção constante. ERPs prontos já fazem isso: o UpSeller tem plano gratuito vitalício e integra os três; o Bling é pago, com teste. O MakerCusto não deve virar ERP de marketplace: o diferencial dele é o custo real da peça impressa, que os ERPs não sabem calcular.
- Atualizar as taxas sozinho. Não há fonte oficial em formato que o app consiga ler com segurança. Fica uma tabela editável com a data em que foi conferida, e um aviso quando ela estiver velha.

## 3. O que a pesquisa mostrou (regras atuais)

**Mercado Livre**
- Comissão: 10% a 14% no Clássico, 15% a 19% no Premium, conforme a categoria.
- Abaixo de R$ 79: desde março de 2026, um custo por unidade que varia com peso e tamanho (substituiu o custo fixo de R$ 6,25 a R$ 6,75). Quem entrega por conta própria (Flex) ainda paga custo fixo.
- De R$ 19 a R$ 78,99 o frete grátis padrão é do Mercado Livre. A partir de R$ 79 o frete grátis é obrigatório e o vendedor paga parte, com desconto de até 70% conforme a reputação.
- Degrau: em R$ 79 o frete passa a ser seu. Exemplo de fonte: pacote de 0,3 a 0,5 kg vai de R$ 8,25 para R$ 13,85. O valor exato depende de peso e reputação: o app pede o seu número (do simulador oficial) em vez de inventar.

**Shopee** (tabela de 01/10/2026; comissão sobre o produto, sem o frete; por item)

| Preço do item | Comissão | Tarifa fixa | Você recebe (exemplo) |
|---|---|---|---|
| até R$ 79,99 | 20% | R$ 4,50 | R$ 79,99 → R$ 59,49 |
| R$ 80 a 99,99 | 14% | R$ 16 | R$ 80 → R$ 52,80 |
| R$ 100 a 199,99 | 14% | R$ 20 | R$ 129,90 → R$ 91,71 |
| R$ 200 ou mais | 14% | R$ 26 | |

- Vendedor CPF com mais de 450 pedidos em 90 dias paga R$ 3 a mais por item. Abaixo de uns R$ 9 a R$ 12 a tarifa fixa vira metade do preço.
- Subsídio Pix: o comprador paga menos e você recebe o mesmo.
- **Zonas mortas** (conta minha com a tabela): de **R$ 80 a R$ 87,77** você recebe menos do que vendendo a R$ 79,99. O mesmo de **R$ 100 a R$ 104,63** e de **R$ 200 a R$ 206,95**. Preço nessas faixas é dinheiro perdido.
- Sua intuição "quanto maior o preço, menor o desconto" vale em parte: o percentual cai de 20% para 14% a partir de R$ 80, mas a tarifa fixa sobe. O efeito é de degraus, não uma rampa.

**TikTok Shop** (tabela de 15/07/2026)
- Abaixo de R$ 50: 10% + R$ 4 por item. R$ 50 ou mais: 6% + R$ 6.
- Programa de Taxas de Envio (frete grátis ou mais barato para o comprador): mais 6% sobre o preço, até R$ 50 por produto.
- Afiliados: você define a comissão de quem divulga. É custo extra e opcional.
- Degrau: em R$ 50 as duas regras empatam (cerca de R$ 9 de taxa nos dois lados; você recebe R$ 40,99 em R$ 49,99 e R$ 41,00 em R$ 50). Não há zona morta. Acima de R$ 50 a taxa pesa menos que na Shopee e no Mercado Livre.

**Loja física**
- Consignação: o comum é a loja ficar com 30% a 50% do preço (60/40 é o mais citado; artesão consegue negociar 70/30).
- Boas práticas: combinar por escrito quantidade, prazo na loja, comissão, data do acerto, quem paga peça danificada e como devolve. Acerto típico em até 30 dias. Girar o estoque: tirar de onde não vende e levar para onde vende.
- Revenda (a loja compra): preço de atacado, normalmente com um desconto combinado sobre o preço de varejo.

## 4. Plano de implementação

**Fase 1: canais e lucro real (base de tudo)**
- Cadastro de canais com tipo (direta, marketplace, loja), nome e regra de taxa: % por faixa de preço, tarifa fixa por faixa, frete que você paga, taxa do pagamento, imposto % opcional e "conferido em". Já vem com Mercado Livre, Shopee, TikTok Shop e Venda direta (Pix, cartão).
- Pedido ganha canal e origem (WhatsApp, Instagram...). O lucro do pedido passa a descontar as taxas do canal.
- Pedidos e Painel: vendido, taxas e lucro por canal, no mês.
- Regras puras em `domain/canais.ts`, com testes que conferem os exemplos da seção 3.

**Fase 2: preço por canal e "onde vender"**
- No produto: tabela com cada canal (preço mínimo sem prejuízo, preço para a sua margem, quanto você recebe, lucro) e o canal que dá mais lucro por peça.
- Alerta de degrau: "a R$ 82 na Shopee você recebe menos que a R$ 79,99" e sugestão do preço certo.
- Preço por canal guardado no produto, para o pedido puxar o preço do canal escolhido.

**Fase 3: loja física e consignação**
- Lojas parceiras, cada uma com o modelo (revenda ou consignação), a comissão e o prazo de acerto.
- Remessa: produtos prontos saem para "em consignação na loja X" (continuam seus).
- Acerto: informa o que vendeu, o app calcula quanto a loja te paga, devolve o resto ao estoque ou deixa para o próximo ciclo. Aviso de acerto vencido e de peça parada há muito tempo.

**Fase 4: depois, se fizer falta no uso**
- Importar a planilha de vendas de cada marketplace.
- Tabela de atacado com desconto por quantidade.
- Afiliados do TikTok por produto.

## 5. Decisões para o dono
1. Concorda com 3 tipos de canal e a origem (WhatsApp, Instagram...) como etiqueta, sem seção por rede?
2. Concorda em não integrar com as APIs dos marketplaces agora (usar o UpSeller gratuito para a operação, se precisar)?
3. Ordem: Fase 1, depois 2, depois 3? Ou a consignação (Fase 3) antes, por causa da loja que você quer visitar?
4. Imposto: você paga um valor fixo por mês (MEI) ou um percentual sobre a venda? Muda se o campo de imposto por venda entra na conta.

## Fontes
- Mercado Livre: viniensina.com.br/?p=4617 (consulta 01/11/2026), yav.com.br/blog/quanto-custa-vender-mercado-livre-2026, gosmarter.com.br/?p=13866
- Shopee: viniensina.com.br/?p=4619 (tabela oficial de 01/10/2026), centraldovarejo.com.br/?p=46956
- TikTok Shop: viniensina.com.br/taxas-tiktok-shop (tabela oficial de 15/07/2026), economicnewsbrasil.com.br/2026/09/30/taxas-tiktok-shop-black-friday-lojistas
- Consignação: shopify.com/br/blog/o-que-e-consignacao, craftprofessional.com/what-is-a-fair-consignment-percentage.html, centraldovarejo.com.br/venda-consignada-como-funciona-e-quando-vale-a-pena-no-varejo
- ERPs: upseller.com/pt/help-doc-article-3356, blog.bling.com.br/erp-gratuito
