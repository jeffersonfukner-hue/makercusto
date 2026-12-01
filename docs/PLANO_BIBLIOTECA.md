# Plano: biblioteca de fichas técnicas

Status: proposta de 30/11/2026, aguardando o dono. Base: decisões de 29/11/2026 em `docs/PLANO_COBRANCA.md` (seção 4) e `docs/DECISOES.md`.

## O que é
Uma lista de produtos que outros makers já calcularam (caneca, chaveiro, suporte...). Você abre a ficha de um, toca em **Usar como base** e ele vira um produto seu, já com partes, cores, gramas e tempos, faltando só os **seus** preços (filamento, energia, sua hora, margem).

## O que entra na ficha (sempre sem preço)
- Nome do produto e uma foto (opcional) para reconhecer a peça.
- Partes: nome, tempo de impressão, peças por placa, quantas cada produto usa.
- Cores de cada parte: nome da cor e gramas (peça, purga e torre).
- Itens comprados: só nome e quantidade (ex.: 1 argola, 2 ímãs).
- Apelido do autor (nunca nome nem e-mail) e a data.

Fica **sempre privado**: preço do filamento e do kg, energia, preço e vida da impressora, sua hora, falhas, margem, preço de venda, fornecedores, clientes e pedidos.

## Quem publica e quem usa
| | Grátis | Comunidade | Pro |
|---|---|---|---|
| Ver a biblioteca | sim | sim | sim |
| Usar como base | não (ver só) | sim | sim |
| Seus produtos na biblioteca | não | sim, automático, com 3 vagas privadas | só os que você publicar |

- **Comunidade:** ao salvar um produto, a ficha entra na biblioteca. Aviso claro antes ("neste plano, a ficha técnica entra na biblioteca, sem preços"), selo "Público" no produto e 3 vagas para deixar produtos privados.
- **Pro:** tudo privado; um botão "Publicar na biblioteca" por produto.
- Sair do plano ou apagar o produto: a ficha sai da biblioteca.

## Telas
1. **Biblioteca** (menu): busca por nome (sem acento), lista em cartões com foto, nome, nº de partes e cores, tempo total e gramas. Filtro por "com foto".
2. **Ficha**: foto grande, partes e cores, itens comprados, autor e data. Botões: Usar como base e Denunciar.
3. **No Produto**: selo Público ou Privado, interruptor "Manter privado" (com o contador de vagas) e o campo da foto.
4. **Conta**: apelido para a biblioteca (pedido na primeira publicação).

## Foto
- Guardada no Supabase Storage (plano grátis: 1 GB). O app reduz a foto no aparelho antes de enviar (lado maior 1200 px, ~150 KB), então cabem milhares.
- Uma foto por ficha. Só imagens (JPG, PNG, WebP).
- Hipótese de custo: zero no plano grátis até alguns milhares de fichas; conferir o uso no painel do Supabase quando passar de 500 fichas.

## Cuidados
- **Denúncia:** botão Denunciar com motivo (não é impressão 3D, foto imprópria, cópia de outro autor). Com 3 denúncias a ficha sai do ar até o dono revisar (tela do dono, junto do QA).
- **Nada de preço vazando:** a ficha é montada a partir do produto por uma função única que copia só os campos técnicos; teste automático garante que nenhum campo de preço passe.
- **Licença:** a ficha é informação técnica (gramas e tempos), não o modelo 3D. STL e catálogo ficam para a fase do catálogo (fim da lista).

## Fases
1. Ficha e biblioteca sem foto: publicar (automático no Comunidade, botão no Pro), vagas privadas, busca, ficha, Usar como base, apelido.
2. Foto.
3. Denúncia e tela do dono.

## Decisões para o dono
1. Comunidade publica **automático** (com as 3 vagas privadas) ou pergunta a cada produto salvo? Recomendo automático com aviso, como aprovado em 29/11.
2. Grátis pode **ver** a biblioteca (sem usar como base)? Recomendo sim: é a vitrine que mostra o valor do Comunidade.
3. Apelido: livre (com filtro de palavrão) ou sugerido a partir do nome (ex.: "Jefferson F.")? Recomendo sugerido, editável.
4. Foto na fase 2 com Supabase Storage (grátis até 1 GB)? Recomendo sim.
