# Plano: dashboard de marketplaces (pedido do dono, 06/12/2026)

Estado: fases 1, 2 e 3 entregues em 07/12/2026 (aba Painel; tabela de todos os produtos em Onde vender; "Vale produzir?" nos Achados). Fase 4 (API do ML) pendente e talvez desnecessária: a função ler-anuncio já traz preço e vendidos do link de compartilhar.

## Ideia
Remodelar a tela Canais de venda (#/canais) como um dashboard. As contas já existem (`domain/canais.ts`: `taxaItem`, `recebeItem`, `precoParaMargem`, `zonasMortas`; `domain/analises.ts`: `lucroPorCanal`). Muda a tela, não as regras.

## Como fica
1. **Barra de ícones no topo:** um botão por canal cadastrado (Mercado Livre, Shopee, TikTok Shop, Venda direta, Loja...) e "Todos". Canal novo no cadastro vira botão sozinho.
2. **Ao clicar num canal, 4 abas:**
   - Resumo: números grandes do mês (vendido, lucro real, margem %, taxas pagas, pedidos, ticket médio), gráfico de 6 meses e os 5 produtos que mais dão lucro no canal.
   - Produtos: item por item (preço, taxa, recebe, custo, sobra, margem) com semáforo contra a meta (ex.: 30%). É a "Onde vender" de hoje, com gráfico.
   - Pesquisar anúncio: link do anúncio + preço (digitado na v1) + gramas e horas ou um produto parecido. Card: "cobra X, taxa Y, frete Z, sobra W". Parte dos Achados (`achados`): ganha preço, gramas e horas.
   - Taxas: o formulário de "Meus canais" de hoje.
3. **Todos:** canais lado a lado (barras de lucro e margem) e tabela de produtos com uma coluna por canal, destacando onde cada um rende mais.

## Fases
1. Barra de ícones + Resumo + Todos (só dados que já existem).
2. Produtos com comparação e gráfico.
3. Pesquisar anúncio sem API (colunas novas em `achados`).
4. Busca automática pela API do Mercado Livre (título, preço, foto como link, taxa pelo `listing_prices`), por uma Edge Function com o token do app do dono, cache de 24 h. Sem IA, sem custo. Só depois de um teste que confirme o que a API devolve (a API pede token; quantidade vendida pode não vir).

## Decisões para o dono
1. Logos: arquivos oficiais de cada marca em `public/marca/` (o agente não desenha logo de empresa). Até lá, botão com cor e nome.
2. Fase 4 contraria a decisão de 29/11 ("sem APIs dos marketplaces")? Ler um anúncio é bem mais simples que integrar pedidos. Confirmar.
3. Pesquisar anúncio no plano Comunidade (como Canais) ou só no Pro?
