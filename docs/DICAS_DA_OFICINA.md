# Dicas da oficina (entrada para a frente Dicas)

Fila de aprendizados que saem da oficina do dono (preparo de arquivos, fatiador, impressão na Kobra X). Desde 24/12/2026 a oficina fica no projeto MakerCusto; antes era o projeto "Vovô do 3D".
O chat da oficina só escreve aqui. A frente Dicas transforma cada entrada em dica no `src/dicas.ts` (nasce "A testar", o dono publica).

Como usar:
- Oficina: cada entrada nova no fim da fila, com data, situação, o que aconteceu, a pista, a causa, o que resolveu, valores reais do arquivo e as fotos ou prints que existem. Nunca mexe em `src/`.
- Dicas: ao virar dica (nova ou complemento de uma existente), apaga a entrada daqui e cita no commit ("Dicas: entrada da oficina ...").
- Situação: **aprovado** (impresso e aprovado pelo dono), **impresso** (saiu, falta validar algum ponto), **a testar** (ainda não impresso). Dica com situação "a testar" só vira dica depois de aprovada.

## Fila

### 2026-12-22 · Como ensinei a IA a preparar minhas impressões como especialista
- Situação: a testar (formato de conteúdo; a skill está em uso)
- Tipo sugerido: Criar e vender com IA (conversa com `ia-4-sem-suporte`)
- Caso real: troféu One Voice. O conector não encaixava no microfone e o arquivo veio "pronto" sem estar pronto para imprimir: conector com área suspensa, microfone fora da melhor posição.
- O que o dono fez: criou uma skill no Claude (`preparo-impressao-3d`) com o fluxo de um especialista: classificar a peça, testar a orientação, decidir o suporte, aplicar a configuração do tipo de peça, fatiar e conferir antes de entregar.
- Regras que valem como checklist:
  - Encaixe, pino e parte fina sempre deitados no comprimento (a peça quebra entre camadas).
  - Face de encaixe sai como parede (é a mais precisa), nunca como topo, fundo ou face com suporte.
  - Até 45° do vertical imprime sem suporte; acima disso, reorientar antes de pôr suporte.
  - Suporte só a partir da mesa, longe da face bonita, com interface de 2 a 3 camadas.
  - Economia com critério: cortar purga e suporte, nunca parede de peça funcional. "Peça descartável não é economia."
- Formatos: dica no app, post ou carrossel, roteiro de vídeo curto.
- Prompt para a dica (campo `prompt`): "Você é especialista em impressão 3D. Antes de me entregar o arquivo [nome], classifique a peça, escolha a orientação pela resistência e pelo encaixe, diga onde vai suporte e por quê, aplique a configuração do tipo de peça e só entregue depois de fatiar sem aviso."

### 2026-12-22 · Encaixe que não entra: mediu e era maior que o buraco
- Situação: a testar (arquivo `Clientes/one-voice/trofeu/trofeu-onevoice-microfone-v2.3mf`)
- Complementa: `folga-de-encaixe` (formato caso real)
- Caso real: lingueta do conector com 1,91 mm para um vão de 1,85 mm no garfo do microfone. Folga zero (na verdade, interferência). Não entrava e quebrava.
- Ajustes: folga de 0,15 mm por lado entre duas peças impressas; imprimir a lingueta deitada (camadas ao longo do comprimento); 100% de preenchimento e camada 0,12 na peça de encaixe.
- Encaixe sem cola: 4 nervuras de pressão (0,5 mm de largura, saindo 0,07 mm além da folga de cada lado), com rampa de entrada no topo. Prende sem cola e ainda desmonta.

### 2026-12-22 · Branco por cima: menos trocas de cor no emblema
- Situação: aprovado no visual (emblema padrão Flamengo, Kobra X); falta a dobra
- Complementa: `menos-purga` e `pontos-pretos-na-cor-clara`
- Caso real: emblema com 3 cores fazia 5 trocas por peça. Reorganizado em camadas (base vermelha 0 a 0,52 mm, listras pretas 0,52 a 0,84 mm, branco por cima 0,84 a 1,32 mm), caiu para 2 trocas e de 25 para cerca de 19 min.
- Ajuste que fechou o branco 100%: fluxo do branco 1,00 e passar ferro só no topo mais alto ("topmost"). Com "top" o tempo foi para 34 min.

### 2026-12-22 · Fio e sobra de filamento na mesa entre a torre e a peça
- Situação: a testar (corrigido em 24/12/2026: não há confirmação do dono de que a sobra sumiu; o fio fino sai com o maçarico)
- Complementa: `fios-stringing` ou `peca-como-torre-de-purga`
- Caso real: torre de purga longe da peça; na volta, o bico arrastava filamento pela mesa e deixava sobra em cima da base.
- Ajustes: torre colada na peça (ex.: X 165, Y 115 com a peça no centro) e "sem camadas vazias na torre" (`wipe_tower_no_sparse_layers`).

### 2026-12-22 · PETG lento à toa: fluxo máximo baixo
- Situação: a testar (`brinquedos/articulados/bailarina-rapida.3mf`)
- Tipo sugerido: Filamentos ou Ajustes e cuidados
- Caso real: bailarina em PETG Masterprint levando 4h52 com velocidades de 200 a 300 mm/s no perfil. O limite real era o fluxo máximo volumétrico em 5 mm³/s (uns 60 mm/s de verdade).
- Ajustes: fluxo máximo 10 mm³/s, bico 245 °C (dentro da faixa do rolo), topo 4 camadas. Estimativa: 3h a 3h20. Conferir fios e brilho na primeira impressão; se piorar, 8 mm³/s.

### 2026-12-22 · Teste só o encaixe antes de imprimir a peça inteira
- Situação: a testar (`Clientes/one-voice/trofeu/trofeu-onevoice-microfone-v3.3mf`, plate "teste-encaixe")
- Complementa: `folga-de-encaixe` (e conversa com `cortar-peca`)
- Caso real: o microfone do troféu leva 1h34 e o encaixe com o conector era a parte que dava problema. Em vez de imprimir tudo para descobrir, o arquivo ganhou uma plate só com os 10 mm de cima do microfone (o garfo) e um conector: 11 min e 1 g.
- Como fazer: cortar a peça na mesma posição em que ela vai ser impressa (o corte vira a base plana na mesa), manter só a região do encaixe e imprimir junto com a outra peça. Assim o teste sai com a mesma orientação, camada e folga da peça final.
- Ajustes da peça final que o teste valida: microfone com o garfo para cima e 15° de inclinação (faces do encaixe quase verticais, saem como parede), camada 0,12, suporte em árvore só a partir da mesa embaixo da ponta, interface de 3 camadas e distância de 0,24 mm; conector em pé, sem suporte, 4 paredes, 100%.

## Claude 3D Builds: criar a peça na conversa e baixar o 3MF (sugestão de 24/12/2026, a testar)
- Título sugerido: "Claude no 3D: crie a peça na conversa e baixe pronta para o fatiador". Tipo: Criar e vender com IA. Complementa o passo 3 (STL com código), não substitui.
- Quando: peça funcional simples (gancho, suporte, caixa) e você não sabe usar CAD.
- Passos: 1) pedir "use o 3D Builds" e dizer para que serve, as medidas e o material; 2) "Change" para mudar um ponto, "Parts" para digitar uma medida exata, "Measure" para conferir; 3) "Build it", escolher a impressora e "Download 3MF"; 4) abrir no fatiador e conferir configurações e suportes.
- Avisos: beta, só nos planos Pro, Max e Ultra; gasta mais do limite que uma conversa comum; botões em inglês; no iPad precisa do iOS 26.2 ou mais novo; os testes de força são estimativa.
- Fonte: https://support.claude.com/en/articles/19151300 (lida em 24/12/2026). O dono ainda não testou: não publicar antes.

### 2026-12-24 · Nome em relevo soltando fio: a letra estava imprimindo no ar
- Situação: a testar (ajuste feito em 08/12/2026; falta o dono confirmar como a peça saiu)
- Tipo sugerido: Acabamento (formato caso real). Não há dica desse assunto em `src/dicas.ts`.
- Caso real: aro de caneca com textura e nome em alto relevo. Para a letra sair lisa, o texto foi criado num cilindro liso usado como molde, depois apagado. As letras saíram com fios e escorridas.
- Pista: o cilindro tinha a mesma medida do aro, 94,5 mm. Essa medida é tomada na ponta da textura; nos vales sobra espaço embaixo da letra.
- Causa: a letra só encostava nas pontas da textura e começava no ar.
- Ajustes: cilindro 2 mm menor no diâmetro (92,5 mm, com "Uniform scale" desmarcado) e texto com 2 mm de altura em vez de 1 mm. Entra 1 mm no aro e sobra 1 mm para fora.
- Erros no caminho: mudar o tamanho com o conjunto inteiro selecionado distorceu a peça (selecionar só o cilindro); depois de mudar o cilindro, desligar e ligar "Use Surface" para a letra colar de novo; centralizar antes de criar o texto.
- Conferir: na prévia, a primeira camada das letras tem que sair grudada no aro, sem contorno solto.
- Falta: foto do antes e do depois.

### 2026-12-24 · Troféu que quebrava na queda: o suporte virou uma peça só, impressa deitada
- Situação: a testar (`4 Clientes e pedidos/One Voice/Troféu/trofeu-one-voice.3mf`)
- Tipo sugerido: Peças funcionais (formato caso real). Complementa `peca-mais-resistente` e `folga-de-encaixe`.
- Caso real: o microfone do troféu se apoiava numa lingueta de 1,5 mm impressa em pé. O encaixe funcionou, mas quebrava com qualquer batida.
- Causa: seção de uns 4,5 mm² com as camadas atravessadas no sentido da força.
- Ajustes: suporte único de 7,5 × 6,5 mm, da base até dentro do microfone, impresso deitado e com 100%; travas de 0,07 mm além da folga de 0,15 mm por lado; orelhas e parafusos só de acabamento.
- Microfone: de 0,12 para 0,16 mm de camada, 4 para 2 paredes, 20% para 10%, reforço só em volta do encaixe, suporte só embaixo da ponta. Estimativa: de 2h25 para cerca de 1h. A confirmar.
- Falta: foto da peça quebrada e da nova.

### 2026-12-27 · Reforcei só a alça e o reforço cortou a peça
- Situação: a testar (o corte saiu numa peça impressa; a correção foi conferida na prévia do fatiador e ainda não foi impressa)
- Tipo sugerido: Peças funcionais (formato caso real). Complementa `peca-mais-resistente`.
- Caso real: caneca com alça. Para a alça aguentar mais, foi colocada uma caixa modificadora só nela, com 4 paredes e 25% de preenchimento. O resto do corpo tinha 2 paredes e 5%. A peça saiu com uma linha funda, em volta da alça, bem na divisa da caixa.
- Pista: durante a impressão o bico fazia um desenho diferente do normal perto da alça. Na prévia, vista de cima, as paredes atravessavam a alça de um lado ao outro.
- Causa: onde a configuração muda, o fatiador trata como duas áreas e fecha as paredes de cada lado. A alça fica encostada no corpo, sem nenhuma parede contínua passando de um para o outro. Além da marca, o esperado é ficar mais fraca justo ali.
- O que não resolveu: deixar as paredes iguais (2 e 2) e mudar só o preenchimento da caixa para 50%. No Anycubic Slicer Next o corte continuou na prévia.
- O que resolveu na prévia: apagar a caixa e usar 3 paredes na peça inteira. As paredes passam direto do corpo para a alça.
- Custo (corpo, camada 0,24, estimativa do Anycubic Slicer Next): 2 paredes 2h56 e 73 g; 3 paredes 3h35 e 102 g.
- Como conferir antes de imprimir: fatiar, abrir a prévia, ver de cima e descer até o meio da peça. Linha de parede atravessando a peça onde deveria ser contínuo é corte.
- Arquivo: `1 À venda/🍺 Canecas e porta-latas/Canecas Brasil/<Time>/caneca-<time>.3mf`.
- Fotos: duas da peça com a marca, enviadas pelo dono no chat da frente 1 em 27/12/2026. Falta a foto da peça corrigida.

### 2026-12-29 · A saga da A1: a primeira camada que não acertava
- Situação: em andamento. **Não publicar ainda:** a causa não está confirmada. Falta trocar o bico, limpar o encaixe e repetir o teste.
- Tipo sugerido: artigo completo, formato caso real. Complementa `bico-entupido`.
- Ideia central: em vez de mexer em tudo, trocar uma coisa por vez e usar um teste que mostra a mesa inteira.
- Linha do tempo:
  1. O bico original deu problema de sujeira e estragou até desmontar. Entrou um bico que não é do fabricante da impressora.
  2. As travas da cabeça ficaram duras e não fechavam direito, nem sem o bico. A primeira camada já falhava antes disso.
  3. O bico entupiu em 27/12. Cabeça desmontada, limpa e montada de novo.
  4. Teste de 5 quadrados (cantos e centro): falhas em lugares diferentes a cada rodada.
  5. O arquivo do teste estava com 50 e 100 mm/s na primeira camada e Z 0,05. O Z 0,08 não tinha virado perfil, e trocar de perfil apagava os ajustes.
  6. Achado no G-code: com Z diferente de zero, o Anycubic Slicer Next fez o primeiro contorno na altura sem o ajuste (0,20) e o resto da camada em 0,28. Contorno: saia de 2 voltas, para a linha errada ficar nela.
  7. Peça real (suporte de headset em PETG): a perna fina soltou; com borda de 6 mm a frente grudou e o fundo não.
  8. Em 28/12, com placa PEI nova, 20 mm/s, Z 0,08 e saia: os 5 quadrados saíram inteiros. O centro foi o pior, com a borda rasgada.
  9. Uma loja de manutenção levantou a hipótese do bico não original: sem a trava fechar, o bico fica fora de posição e o nivelamento não acerta. Bico do fabricante encomendado.
- Hipóteses ainda abertas: bico fora de medida; sujeira ou plástico queimado no encaixe; trava gasta ou torta.
- O que melhorou de verdade, mas em conjunto, sem saber quanto foi de cada um: placa nova e limpa, primeira camada a 20 mm/s, saia.
- Falta para fechar: a trava fecha sem bico depois da limpeza? E com o bico novo? Espessura dos 5 quadrados, repetição do mesmo teste e uma peça real inteira.
- Fotos: 5 quadrados (três rodadas), cabeça desmontada e suporte de headset, no chat da frente 1. Faltam: encaixe antes e depois da limpeza, trava aberta e fechada, os dois bicos lado a lado, quadrados finais.

### 2026-12-29 · Nome em outra cor dobrou o tempo do aro
- Situação: a testar (tempos medidos no fatiador; falta a foto da peça)
- Tipo sugerido: Multicor e economia. Complementa a dica de menos trocas de cor.
- Caso real: aro de caneca com nome de 10 mm de altura em outra cor. Cada camada do nome é uma troca de filamento.
- Medido no Anycubic Slicer Next: camada 0,18 = 56 trocas, 2h20, 37 g; 0,24 = 42 trocas, 1h49, 33 g; 0,28 = 36 trocas, 1h36, 32 g.
- Lição: a troca é por camada, não por peça. Camada maior, nome mais baixo e dois aros das mesmas cores na mesma mesa diminuem o custo de cada um. Cobrar a segunda cor à parte.
- Arquivo: `4 Clientes e pedidos/Canecas com nome/aro-reto-d84-5-fora93-4-jorge-negroni.3mf`.

### 2027-01-01 · Chaveiro com verso chapado e frente em 3D leve: a configuração completa
- Situação: aprovado pelo dono ("ficou perfeito", "com ironing ficou melhor"). **Pedido do dono (01/01/2027): artigo completo, com todos os ajustes e o porquê de cada um, do verso e da frente.** Falta a foto da frente e do verso antes de publicar.
- Formato: artigo (`intro`, `abas`, `caso`, `explica` em cada ajuste). Não citar o cliente nem mostrar a marca dele sem o dono liberar.
- Não repetir, só ligar: `topo-liso-ironing`, `superficie-lisa-relevo`, `logo-com-detalhe-fino`, `fios-em-logo-sem-secadora`, `menos-purga`, `sol3d-pla`. A camada aqui é 0,2; em `logo-com-detalhe-fino` é 0,12: dizer quando usar cada uma (0,2 com traço de 1 mm ou mais).
- Testado em: Anycubic Kobra X, bico 0,4 de aço endurecido, PEI texturizada, Sol3D PLA Basic preto e PLA Silk prata. Em outra impressora é ponto de partida.
- **Caso real:** a primeira versão tinha o nome gravado 0,6 mm no verso, a face que encosta na mesa. O preto passava no ar por cima do vazio das letras, cedia e entortava, principalmente o "O". E o prata silk enchia a peça de fios.

**O desenho (vem antes do fatiador)**
| Parte | Medida | Por quê |
|---|---|---|
| Chaveiro | 50 mm, cerca de 3 mm no total | |
| Base preta | 2 mm | Corpo firme; o resto é só cor |
| Verso | texto rente, na outra cor, 0,4 mm (2 camadas), espelhado | A letra preenchida vira apoio: nada imprime no ar e nada deforma. Espelhado porque é lido por baixo |
| Traço do nome no verso | de 1 para 2 mm | Cabe mais de uma linha do bico e lê de longe. Buraco pequeno de letra fecha: aumentar a letra |
| Frente | relevo de 0,6 mm (3 camadas), detalhe principal até 0,96 mm (5 camadas) | Dá o efeito 3D sem exagero. Menos camadas com duas cores: menos fios, purga e tempo |
| Trocas de cor | 3 por mesa, com 1 ou 10 peças | A troca é por camada, não por peça: encher a mesa dilui a purga |

**Verso e primeira camada**
| Ajuste | Valor | Por quê |
|---|---|---|
| Primeira camada, altura e linha | 0,2 e 0,42 mm | Linha um pouco mais larga gruda melhor, sem borrar a letra |
| Primeira camada, velocidade | 20 mm/s (parede e preenchimento) | É a face do verso: devagar, a letra sai nítida e gruda |
| Ordem na primeira camada | preto, depois prata | O contorno do preto já está pronto quando o prata preenche |
| Pé de elefante | 0,1 mm | Evita uma cor espremer a outra |
| Mesa | 60 °C, PEI texturizada, sem borda | Gruda sem borda para limpar. O verso sai com a textura da placa |

**Frente, paredes e topo**
| Ajuste | Valor | Por quê |
|---|---|---|
| Camada | 0,2 mm | Poucas camadas de duas cores; o ferro cuida do acabamento |
| Linha da parede externa | 0,3 mm | Contorno fino desenha melhor a letra |
| Linhas internas (parede, sólido, preenchimento) | 0,45 mm | Ninguém vê: linha larga ganha tempo |
| Linha do topo | 0,42 mm | |
| Gerador de paredes | Arachne | Ajusta a largura ao traço fino |
| Paredes, topo, base | 3, 5, 3 | Topo cheio dá base firme para o ferro |
| Preenchimento | giroide 15% | A peça é fina, quase tudo já é camada cheia |
| Velocidades | externa 60, interna 150, topo 150, sólido 250, preenchimento 300, perímetro pequeno 30 mm/s | Devagar só onde aparece |
| Aceleração | externa 1000, resto 6000 mm/s² | Menos vibração no contorno |
| Cascas de interface | ligado | Fecha o preto liso embaixo do relevo |
| Alisamento | todas as superfícies superiores, 60 mm/s, passo 0,2 mm, fluxo 10% | Tira os riscos. A 30 mm/s e passo 0,15 demorava muito mais |

**Contra os fios**
| Ajuste | Valor | Por quê |
|---|---|---|
| Silk prata, bico | 215 °C na primeira camada, 210 °C nas outras (era 220) | Escorre menos |
| Silk prata, recuo | 1 mm (era 0,6) | Puxa o filamento antes da viagem |
| Silk prata, fluxo | 0,95; máximo 12 mm³/s; ventoinha 60 a 90%; camada de no mínimo 10 s | |
| PLA preto | 215/210 °C, recuo 1,3 mm, fluxo 0,96, máximo 13 mm³/s, ventoinha 60 a 100% | |
| Evitar atravessar paredes | ligado | A viagem não cruza o vão entre as letras |
| Purga | multiplicador 0,7; torre de 20 mm com borda de 5; sem purga no preenchimento | Peça fina: a cor da purga apareceria |

As mudanças contra fios foram feitas juntas: não dá para dizer quanto cada uma ajudou.
- **Tempo no fatiador, mesa de 10:** 6h37 (ferro lento, relevo de 1,0/1,6 mm) para 4h27 e 52,4 g (ferro rápido, relevo de 0,6/0,96 mm, linhas internas de 0,45). O ferro rápido custa uns 50 min; sem ele, estimado em 3h35. O dono imprimiu e preferiu com ferro. Mesa de 2: 51 min, 11,4 g.
- Dúvidas para responder: por que não gravar o texto? por que espelhar? vale a pena o ferro? por que 1 ou 10 peças gastam a mesma purga?
- Nomes dos campos no fatiador: conferir na tradução pt_BR antes de publicar (aqui vieram do arquivo, não da tela).
- Arquivo: `4 Clientes e pedidos/One Voice/Chaveiros/chaveiro-one-voice-notas-verso-prata.3mf`.
