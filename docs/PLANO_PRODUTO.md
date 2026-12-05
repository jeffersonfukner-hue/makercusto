# Plano: produto com partes e variações (o coração da calculadora)

Pedido do dono em 03/12/2026, respostas fechadas em 04/12/2026.

Situação em 04/12/2026: aprovado (variação "Família · Variação", desperdício em gramas e em reais, abas viram lista de partes). Fases 1, 2, 5 e 3 feitas (04/12). Falta na fase 3: o suporte vindo do G-code.
Já feito em 04/12: acabamento por parte + montagem do produto, e parte reaproveitada que atualiza o produto com aviso de margem.

## 1. O pedido, organizado

Hoje o app já sabe calcular um produto com várias partes, mas o caminho até lá confunde:
- "Calcular custo" de um pedido sem custo abre a **Calculadora** (uma impressão só) e pergunta "parte ou produto final" na hora de salvar.
- O nome do produto só aparece no fim. As partes não têm destaque: são abas de um formulário longo.
- A impressora é uma só para o produto inteiro.
- Não existe jeito de comparar dois modos de fazer o mesmo produto.

O que o dono quer, nas palavras dele: **"Eu cliquei num produto, eu criei um produto. Agora eu vou registrar quais são as partes que eu vou produzir."** E comparar variações para ver qual dá mais lucro e qual joga menos filamento fora.

Exemplos que guiam o plano:
- **Troféu Microfone Antigo com Clave de Sol**: 4 partes (Microfone, Engate, Suporte, Clave de Sol), impressas separadas e montadas.
- **Caneca personalizada**: a caneca na Kobra X e as logos na A1 Mini, ao mesmo tempo.
- **Presépio**: inteiro (muito suporte) x em partes (menos suporte, mais montagem) x multicor.
- **Caneca do Flamengo** (caso real do dono, 04/12): uma família com 3 variações, Branca, Preta e Dourada, cada uma com cores diferentes na base, no corpo, na borda e nas logos (3 logos, 2 iguais). Duas impressoras (Kobra X A1 e Kobra X A2) e um rolo de cada cor (vermelho, preto, dourado, branco).

## 2. Como fica (visão de quem usa)

### Tela do produto, no padrão formulário + lista
- **Topo: o nome do produto** (já preenchido quando vem de um pedido). Abaixo, os números do produto: custo, preço, lucro, lucro por hora.
- **Lado esquerdo: a parte aberta** (o formulário da parte, ou a ficha dela em leitura).
- **Lado direito: a lista das partes**, cada uma com a situação: "falta calcular" ou o custo, a impressora e o tempo. No fim da lista: Itens comprados, Montagem e Venda, como linhas fixas que também abrem do lado esquerdo.
- **"+ Parte"** pede só o nome (Microfone). A parte entra na lista como "falta calcular" e abre para preencher.

### A parte
- Nome, **impressora** (cada parte escolhe a sua; a primeira vem como padrão), G-code ou tempo e peso por cor, peças por impressão, peças por produto, acabamento por peça.
- **Usar parte já salva**: a parte entra ligada à parte salva (Suporte usado em 3 troféus). Ela muda junto (opção A, já feita).
- **Duplicar parte**: para quem imprime a mesma peça em outra impressora (mesma parte, outra máquina).

### Variações
- Botão **"Criar variação"** na ficha do produto: copia tudo com outro nome de variação (Presépio · Inteiro, Presépio · Em partes, Presépio · Multicor). Cada variação tem as suas partes e o seu custo.
- **Comparar variações**: uma tabela lado a lado (uma coluna por variação) com custo, preço, lucro, lucro por hora de máquina, horas de máquina, tempo seu (acabamento + montagem) e **filamento jogado fora** (suporte, purga, torre, em gramas e em R$).
- **Resumo em frases no topo da comparação**, por exemplo:
  - "Em partes você gasta 38 g a menos de suporte e lucra R$ 4,20 a mais por peça."
  - "O Multicor leva 2 h a mais de máquina: dá R$ 3,10 a menos por hora."
- No pedido, ao escolher o produto, a pessoa escolhe a variação (o preço e o custo vêm dela).

### Vindo do pedido sem custo
"Calcular custo" abre o **Produto** (não a Calculadora) com o nome já preenchido e o "+ Parte" em destaque. A pergunta "parte ou produto final" some: dentro do produto, o contexto já diz o que é.

A Calculadora continua para o cálculo rápido de uma impressão (sem conta, sem produto). Ela ganha o botão "Transformar em produto", que leva o cálculo como a primeira parte.

## 3. O que muda por baixo (resumo técnico)

- **Parte com impressora própria**: cada parte guarda consumo, preço e vida útil da impressora dela (hoje isso está no produto). Produtos antigos: todas as partes herdam a impressora do produto, então o custo não muda.
- **Variação**: o produto ganha o campo "família" (o nome do produto) e "variação" (Inteiro, Em partes). Sem família, ele é um produto sozinho, como hoje. Nada muda nos produtos salvos.
- **Suporte separado no G-code**: o leitor de G-code já identifica o tipo de cada trecho (parede, preenchimento, suporte, torre). Ele passa a somar o suporte à parte, como já faz com a torre. Entra como desperdício no custo, igual purga e torre. Precisa ser conferido com G-codes reais de Bambu Studio, Orca e Cura, porque cada fatiador marca de um jeito.
- **Nada novo no banco**: tudo cabe no `input` do produto, que já é guardado como JSON.

## 4. O que é necessário e o que pode esperar

**Necessário (fase 1 e 2):**
- Tela do produto no padrão formulário + lista, com "+ Parte" e o nome no topo.
- Impressora por parte.
- "Calcular custo" do pedido abrindo o Produto.

**Diferencial forte (fase 3):**
- Variações e a comparação lado a lado com o resumo em frases.
- Suporte separado do G-code (depende dos G-codes do dono para conferir).

**Ideia nova do caso da caneca (04/12), a confirmar com o dono:**
- "Dá para fazer com o que eu tenho?": para cada variação, quantas peças o filamento restante de cada rolo permite e qual cor acaba primeiro (o app já guarda o restante de cada rolo).
- Com 2 impressoras e 1 rolo de cada cor, as duas não imprimem a mesma cor ao mesmo tempo: mostrar, por variação, que cores cada parte usa, para planejar o que vai em cada máquina. Uma fila de impressão por impressora fica para depois.

**Pode esperar:**
- Escolher a variação no pedido (dá para escolher pelo nome completo até lá).
- "Transformar em produto" na Calculadora.

## 5. Fases

1. **Produto em formulário + lista**: nome no topo, lista de partes com situação, "+ Parte" pedindo o nome, parte aberta do lado. Itens, Montagem e Venda como linhas da lista. "Calcular custo" do pedido abre aqui.
2. **Impressora por parte**: escolha na parte, custo de energia e desgaste por parte, "Duplicar parte". Produtos antigos sem mudança de custo.
3. **Variações**: "Criar variação", comparação lado a lado, resumo em frases. Suporte do G-code entra aqui, depois de conferir com os arquivos reais.
4. **Depois**: variação no pedido; "Transformar em produto" na Calculadora.
5. **Proposta, a confirmar: produção por impressora** (caso real do dono, 04/12). Hoje ele divide o trabalho à mão para não deixar máquina parada: base de 2 cores na A1 e base de 1 cor na A2 hoje; amanhã a mesma base preta vai para a A1 e a A2 fica com o troféu que vai para os Estados Unidos. Ideia:
   - Fila de cada impressora (hoje, amanhã), montada com as partes dos pedidos em aberto ("faltam 6 bases pretas para o pedido #12").
   - Aviso de cor: as duas impressoras não podem usar o mesmo rolo ao mesmo tempo; o app mostra o conflito e quanto resta no rolo.
   - Ao marcar "imprimi", o custo usa a impressora que de fato imprimiu (a impressora da parte é só a sugestão), e o rolo é descontado.
   - Liga com o que já existe: pedidos, "Registrar produção" do Painel, restante de cada rolo e produtos prontos.

Cada fase é entregue inteira, com testes, checagem visual e o roteiro do que testar.

## 6. Decisões do dono (04/12/2026)

- Cadastro do produto: nome + "Impressão única" ou "Por partes". Impressão única vai para a Calculadora. Por partes: as partes são nomeadas já no cadastro (nome e peças por produto), mesmo sem custo, e ficam "falta calcular". O dono quer criar o costume de cadastrar o produto primeiro: não há "adicionar partes depois" no cadastro.
- Exemplo dele: Caneca do Flamengo CRF, Padrão e Âncora; cada uma com base, corpo, aro, logo do time (2 por produto) e logo do patrocinador.

## 7. Perguntas respondidas

1. **Nome da variação**: o produto aparece como "Presépio · Em partes" (família · variação) nas listas e no pedido. Pode ser assim?
2. **Filamento jogado fora**: na comparação, mostrar em gramas e em reais, ou só em reais?
3. **Fase 1 muda bastante a tela do Produto**: as abas de hoje (Produtos, Partes, Filamentos, Impressora, Itens, Venda) somem e viram a lista de partes ao lado. Os produtos salvos vão para a lista da tela Produto, como nos outros cadastros. Aprovado?
