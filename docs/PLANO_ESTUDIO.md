# Plano: Estúdio de produto (da ideia ao anúncio em cada marketplace)

Pedido do dono em 10/12/2026, a partir de um guia com 7 prompts para criar e vender peças 3D com o Claude.
Situação: fase 1 **aprovada e feita** (10/12/2026): tela Anúncios (Mais > Anúncios), Mercado Livre e Shopee, recurso dos planos pagos com 1 produto no Grátis para testar. Fases 2 e 3 esperam o dono.

## 1. A ideia

Os 7 prompts são uma linha de produção feita numa conversa de IA:

| Passo | O que a IA faz | O que o MakerCusto já tem |
|---|---|---|
| 1. Achar produto | pesquisa o que vende e as reclamações | Achados (links do ML, Kanban, "Vale produzir?") |
| 2. Medidas | lê foto e link, lista medidas em mm | nada |
| 3. Gerar STL | escreve código, entrega STL e 4 vistas | link do STL no achado |
| 4. Sem suporte | confere a peça e sugere configurações | calculadora (tempo e gramas reais do fatiador) |
| 5. Ajuste e kit | corrige, faz P/M/G | produto com partes e variações; kit em Canais de venda |
| 6. Anúncio | título, descrição, 7 fotos, conta de quanto sobra | custo calculado; taxas por canal em Canais de venda |
| 7. Plano 30 dias | plano semanal e o que medir | Painel de canais (vendas por canal) |

O que falta no app é o **fio** que liga essas partes a um produto: a ficha técnica (medidas, versões) e o anúncio de cada canal.

## 2. Como fica (visão de quem usa)

Tela própria **Anúncios** (Mais > Anúncios; o plano previa uma aba dentro do produto, mas a tela própria segue o padrão de Canais de venda) (no padrão formulário + lista):

- **Ficha do produto** (preenchida uma vez): medidas em mm, material, cores, cuidados, link do STL, versão (v1, v2...), lista das 7 fotos.
- **Botões de canal com logo** (o mesmo padrão de Canais de venda). Ao tocar num canal, só o conteúdo muda: título, descrição e preço daquele canal, com quanto sobra (a conta que o app já faz).
- **"Gerar com IA"** em cada etapa: o app monta o prompt já preenchido com os dados do produto (custo, gramas, horas, taxas do canal, medidas) e mostra:
  - **Copiar prompt** e **Abrir no Claude** (link que abre uma conversa nova com o texto; hipótese a verificar se o link com texto pronto funciona no app do celular).
  - Um campo **"Cole aqui a resposta"**: o que a IA devolveu (título, descrição) vai para o anúncio do canal, editável.

Assim a IA segue as instruções certas, com números reais do app, e **sem custo de IA para o MakerCusto** (a pessoa usa a conta dela no Claude ou em outra IA).

## 3. Fases (uma seção por vez)

1. **Anúncio por canal** (maior valor, usa o que já existe): ficha do produto + título/descrição por canal + prompt do passo 6 preenchido com custo e taxas. Banco: uma tabela `anuncios` (produto, canal, título, descrição, atualizado_em) e colunas de ficha no produto.
2. **Do achado ao produto**: botão no achado (coluna "Testando") que cria o produto e já leva os prompts dos passos 2 a 5 com o link do anúncio e do STL.
3. **Kit P/M/G**: o prompt do passo 5 + criar as 3 variações do produto de uma vez.
4. **Depois (exige autorização de gasto)**: chamar a IA direto pelo app. Tem custo por uso; só faz sentido como recurso de plano pago, se o dono quiser.

## 3b. Prévia do anúncio (27/12/2026, desenho aprovado pelo dono)

- Feito: fotos do produto, prévia aberta no celular e na lista de busca, margem por canal, "Antes de publicar" e "Levar para o canal". Mercado Livre e Shopee.
- Depois: TikTok Shop na prévia; Venda direta com argumentos para convencer o cliente.
- Primeiro caso de teste: Ovo Porta-Cascas.

## 4. Decisões do dono (10/12/2026)

- Fase 1 aprovada. Nome: **Anúncios**. Canais: **Mercado Livre e Shopee**. Recurso dos **planos pagos**.
- Grátis: o dono sugeriu "1 por semana, por mês, ou 1 para testar e instigar". Feito: **1 produto para testar** (o mais simples de explicar e de travar no banco). Trocar para 1 por mês é só mudar o gatilho `limite_gratis_anuncios`.
- Limite do título: Mercado Livre 60 caracteres; Shopee aparece como 100 ou 120 conforme a fonte, o app usa 100 (cabe nos dois). Conferir no Seller Centre.
- A conferir no uso: se o link "Abrir no Claude" (claude.ai/new?q=) abre com o texto no app do celular.
