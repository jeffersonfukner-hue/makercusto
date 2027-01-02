# Plano do Personalizador: várias linhas e Ajustar peça

Proposta de 20/12/2026. Fases 1, 2 e 3 aprovadas e feitas em 20 e 21/12/2026 (detalhes em `docs/DECISOES.md`); o item 5 da fase 2 e o "Depois" aguardam.

Origem: troféu One Voice 10 Anos. O dono queria a base mais alta, plana em cima e com o texto em duas linhas (o grupo em destaque e o nome embaixo). Foi feito à mão fora do app, e os números abaixo vêm desse caso.

## Caso de referência (feito à mão em 20/12, a confirmar na impressão)
- Base: Ø 60,6 mm, lateral reta de 18 mm (proporção tirada da imagem de referência do dono), chanfro de 0,6 mm embaixo e de 1 mm em cima, topo plano com 7 sulcos de disco de vinil (0,6 × 0,4 mm, de 17 a 28 mm de raio), haste original subida 3 mm. Também saiu uma versão de 16 mm.
- Texto: Anton nas duas linhas. Linha 1 "One Voice 10 Anos" com maiúscula de 7 mm; linha 2 com o nome e maiúscula de 5,2 mm; 1,8 mm entre as linhas; relevo de 1 mm para fora e 1 mm para dentro; no máximo 150° de arco. O nome mais comprido do lote ("Guilherme Cavalcante Mendes") ocupou 138°.
- Referência anterior do dono: uma linha só com 6,3 mm de altura total imprimiu bem; menor que isso fica "mais ou menos".
- Arquivos no disco do dono (JeffSSD): `Trofeus/Troféu - Microfone Antigo com Clave de Sol/stl/base-v2-16mm.stl`, `base-v2-18mm.stl` e a pasta `lote-one-voice-10-anos-v2`.

## Fase 1: várias linhas de texto (feita em 20/12/2026)
- Lista de linhas, começando com uma. Botão "+ Linha" embaixo da última e botão de tirar em cada linha (a partir da segunda).
- Cada linha tem texto, fonte (as 26 de hoje), tamanho da letra (altura da maiúscula, em mm) e posição: embaixo da anterior (padrão) ou ao lado dela.
- No lote, uma das linhas é "o nome da lista" e as outras são fixas. Isso substitui o "texto fixo + separador + ordem" de hoje (que continua funcionando quando há uma linha só).
- Partida para duas linhas: a primeira maior que a segunda (7 e 5,2 mm, como no caso One Voice).
- Encaixe automático: o app distribui as linhas na altura livre da parte reta da peça. Se uma linha não couber no arco ou na altura, ela diminui até o **tamanho mínimo** e, abaixo disso, o app avisa em vez de encolher mais. O mínimo começa em 5 mm (hipótese) e fica editável.
- A prévia mostra quantos graus a linha mais comprida ocupa e avisa acima de 140°.
- Reaproveita o que já existe: o mesmo controle de número, o mesmo "diminui até caber" do chaveiro e a mesma peça "Nome" no .3mf (todas as linhas juntas numa peça só, para trocar de cor de uma vez).

## Fase 2: Ajustar peça (modalidade nova; itens 1 a 4 feitos em 20/12/2026)
Para peças redondas ou de paredes retas, usando a medição por cortes horizontais que o gerador já faz e o Manifold que já está na pasta.
1. Cortar e aplainar numa altura (tira rebarba, rebaixo de texto que sobrou, topo torto).
2. Esticar uma faixa: escolhe a altura e quantos mm a mais; a peça repete o perfil daquela altura.
3. Trocar uma faixa por cilindro liso (diâmetro medido ou digitado).
4. Adicionar disco ou anel (base mais larga, degrau).
5. Depois: tampar área com caixa ou cilindro posicionado; textura em faixa redonda (a de losangos do aro); sulcos de vinil no topo.
- Fica de fora: esculpir livre, alisar borda orgânica e consertar malha quebrada (isso é outro aplicativo).

## Fase 3: Palavra decorativa (aprovada e feita em 21/12/2026)
Referência do dono: "Ore e confie" (arquivo `Ore_e_Confie_Novo.3mf`): uma palavra grande, grossa e de letras encostadas, que fica em pé na estante, com uma frase cursiva em relevo na frente, em outra cor.
- Modalidade nova "Palavra decorativa" (`?modo=palavra`).
- **Palavra grande:** texto, fonte (partida: Anton ou Archivo Black), largura total da peça (partida: 160 mm), espessura (partida: 20 mm, hipótese) e "letras encostadas" (espaço entre letras negativo; as letras viram uma peça só, unidas). Base reta embaixo para ficar em pé.
- **Frase:** texto, fonte cursiva (partida: Pacifico ou Dancing Script), altura da letra, relevo (3 mm), posição (subir/descer e esquerda/direita) e um leve giro. Sai como peça separada para trocar de cor, igual ao "Nome".
- **Tamanho de partida:** 180 × 90 mm (a mesa 3 do arquivo do dono mede isso).
- **Três jeitos de imprimir (resposta do dono, 20/12):**
  1. **Direto, deitado, com AMS/ACE:** palavra e frase no mesmo .3mf, frase como peça de outro filamento em cima da frente.
  2. **Por partes, com rebaixo para colar:** a palavra sai com um rebaixo no formato da frase (folga e fundo editáveis, partida 0,2 mm e 1,5 mm) e a frase sai como peça separada, deitada, para colar depois.
  3. **Direto, com pausa:** igual ao 1, mas com uma pausa na camada onde começa a frase, para trocar o filamento à mão (quem não tem AMS). A pausa vai dentro do .3mf (`Metadata/custom_gcode_per_layer.xml`, o formato do Bambu/Orca/Anycubic); a confirmar no Anycubic Slicer Next.
- **Qualidade no topo já configurada (pedido do dono, 20/12):** opção "Qualidade no topo" na Configuração de impressão, ligada de partida, para todas as modalidades. Vai por objeto no `model_settings.config`, como o preenchimento. Valores copiados dos clones aprovados pelo dono no teste de 20/12 (`MercadoLivre/Canecas/Flamengo/logos-flamengo-v1-teste.3mf`, objetos "-clone", com o processo do projeto): altura de camada 0,18 mm; Ironing "Top surfaces" (`ironing_type` = top), fluxo 10%, espaçamento 0,2 mm, velocidade 60 mm/s; `interface_shells` 1; topo com 5 camadas e 1 mm (`top_shell_layers`, `top_shell_thickness`); `only_one_wall_top` 1; paredes Arachne; topo `monotonicline`; parede interna 150 mm/s e externa 60 mm/s. O chaveiro One Voice v3 usa os mesmos de topo (Ironing top, interface shells, 5 camadas).
- A parte da frase que ficar sobre um vazio (dentro do "O", por exemplo) precisaria de suporte nos jeitos 1 e 3: o app avisa e oferece "fundo atrás da frase" (uma plaquinha fina só atrás da frase, da cor da palavra).
- Reaproveita: as fontes e o "+ Linha" (a frase pode ter mais de uma linha), o .3mf com duas peças e a configuração de impressão, e o lote (uma palavra fixa com frases diferentes, ou o contrário).
- Fica de fora na primeira versão: letras em alturas diferentes (o "R" mais alto que o "O"), contorno/borda em volta e imagem junto com o texto.

## Depois (ideias)
- Plaquinha com frase grande ou lista de itens, usando as várias linhas da fase 1.
- Peça de teste de letra: tirinha com o mesmo texto em 4, 5, 6 e 7 mm (uns 5 min de impressão) para achar o mínimo de cada fonte; o resultado vira o mínimo da fase 1.
- Trocar só a base de um troféu: o app mede a haste e gera a base nova com o mesmo encaixe.
- Texto rebaixado embaixo da base (nome ou data) para separar na entrega.

## Para o dono decidir
- O tamanho mínimo de partida (5 mm) depois de imprimir o lote v2.
- Próximo da fase 2: mandar a peça ajustada direto para Peças redondas (para pôr o nome sem baixar e enviar de novo).

# Personalizador para o público (proposta de 22/12/2026, aguardando aprovação do dono)

Pedido do dono: virar o garoto-propaganda do MakerCusto. Simples, claro, com modo básico e avançado, para qualquer maker, sem custo de IA para ele nem para o cliente (só a mensalidade).

## O que está pessoal ou difícil hoje (conferido na tela de 390 px em 22/12)
- Campos visíveis de uma vez: redondas 28, chaveiro 35, palavra 36. O botão de baixar fica depois de umas 4 telas de rolagem.
- "Peças redondas" é o aro das canecas do dono (94,5 mm, textura e arquivos aprovados). Quem não tem essa caneca não usa.
- Mesa fixa de 260 mm e "Qualidade no topo" com velocidades da Kobra X, para qualquer impressora.
- Termos de quem já sabe: afundar, costura, folga, slot, "arquivo original aprovado".

## Básico e avançado
- Básico (partida): 3 passos, Escolher modelo > Escrever > Baixar. No máximo 5 escolhas: texto, estilo (fonte já combinada), tamanho P/M/G, forma e cores. Prévia e botão de baixar sempre à vista no celular.
- Avançado: os campos de hoje, em grupos fechados (Letra, Forma, Encaixe, Impressão).
- O mesmo arquivo nos dois: trocar de modo só mostra ou esconde, não muda a peça. Mesmo botão e mesma lógica da Calculadora (`src/modes.ts`).
- Impressora escolhida uma vez (catálogo do app): define mesa e quantas peças cabem. Configuração de impressão neutra; os valores da Kobra X só para a Kobra X.

## O que dá para gerar sem IA (geometria no navegador)
- Texto: chaveiro, placa de mesa ou porta, letra grande com nome, topo de bolo, tag de pet/mala/mochila, marcador de página, medalha, ímã, base de troféu, palavra decorativa.
- QR code em placa: Wi-Fi, Pix, Instagram, WhatsApp, cardápio.
- Imagem da pessoa: logo PNG/JPG em contorno, chaveiro ou placa com logo, cortador de biscoito, carimbo, estêncil, litofania (plana e curva), quadro em camadas de cor.
- Úteis: caixa com tampa, organizador com divisórias, porta-canetas, porta-copos, etiqueta de rolo, vaso, luminária, bandeja Gridfinity (conferir a licença antes).
- Peça pronta: nome em qualquer STL, cortar, esticar, furar, juntar peças, dividir a que não cabe na mesa com pinos de encaixe.
- Não dá sem IA: foto virar boneco 3D, texto virar personagem, esculpir forma orgânica, completar o lado que a foto não mostra. Recorte de foto com fundo confuso sai ruim: pedir fundo liso.

## Diferencial
Ferramentas grátis de fora geram placa, vaso e chaveiro. O MakerCusto junta: português simples, lote de nomes por mesa, peso estimado > custo e preço na Calculadora > produto > anúncio. O peso estimado pelo volume é aproximado; o valor real vem do fatiador.

## Fases (cada uma termina com algo usável)
1. Base nova: básico e avançado, impressora escolhida, linguagem, aro genérico, botão "Calcular preço". Vale para as 4 modalidades de hoje.
2. Texto que vende: placa, letra com nome, topo de bolo, tag e QR code. Galeria de modelos prontos por ocasião.
3. Imagem da pessoa: PNG/JPG em contorno, cortador, carimbo, litofania.
4. Úteis: caixa, organizador, porta-copos, vaso.
5. Peça pronta: nome em qualquer STL, furar, dividir com pinos.
Página pública por modelo (Google) entra junto da fase 2, com a frente Dicas.

## Para o dono decidir
- Aro das canecas dele: recomendação é tirar do público e deixar só na conta dele. O público recebe um aro com medidas livres e texturas comuns.
- Proteção do recurso pago: hoje a página do gerador fica num endereço aberto e o repositório é público.

## Decisões do dono em 22/12/2026 (noite)
- Terá nome próprio. "Personalizador" fica provisório.
- Dois produtos que se completam: vende separado e também dentro do MakerCusto. Quem tem um pode adicionar o outro. Preço fica para depois.
- Prioridade: ficar bonito, simples e funcional antes de falar de venda.

## Layout novo (protótipo para o dono testar: https://claude.ai/artifact/VrwigAgMWKVN6wpFWKesew)
O protótipo tem 3D de verdade (chaveiro, placa de mesa e letra com nome), mas não gera arquivo.
- Tela cheia: a peça ocupa tudo e nunca rola. Só o painel rola. Em cima: modelo, desfazer, centralizar e Baixar, sempre à vista.
- Computador: painel fino flutuando à esquerda, que pode ser escondido.
- Celular, básico: painel baixo com uma escolha por vez (Texto, Letra, Forma, Tamanho, Cores), sem rolar a página.
- Celular, avançado: o painel abre até a metade; puxar para cima abre inteiro e aparece "Ver a peça"; tocar fora fecha e aparece "Configurações".
- Arrastar um controle: some tudo menos ele, e a peça muda ao vivo por trás.
- Campos finos: nome à esquerda, número editável à direita, linha fina embaixo. Sem caixas nem botões - e +.
- Cores: bolinhas pequenas numa linha só, dentro do painel.
- A mesa quadriculada (1 cm por quadrado) dá noção de tamanho.
- Se aprovado, os controles (campo fino, painel, transparência) viram componentes registrados em `docs/PADROES.md`.

## Como vira dois produtos sem duplicar código (proposta)
- Um motor só (geometria e arquivo .3mf) e uma tela só, usados nos dois lugares. Corrigiu em um, corrigiu nos dois.
- Mesmo login e mesmo banco. A conta passa a ter acessos separados: MakerCusto, personalizador ou os dois.
- Sozinho: endereço e marca próprios, com tela inicial de modelos. No MakerCusto: item do menu que abre em tela cheia.
- Ponte entre eles: "Calcular preço" manda a peça para a Calculadora. Quem não tem o MakerCusto vê o convite ali, e quem não tem o personalizador vê o convite no produto.

## Nome (busca rápida na web em 22/12; não substitui consulta ao INPI e ao Registro.br)
- Sugestão: MakerMolde. Forma família com MakerCusto (um cria, o outro calcula) e nada igual apareceu na busca.
- Reserva: MakerForma. Também sem resultado igual.
- Descartados: MakerCria (existe a Cria Maker, de educação maker) e Cria3D (já é empresa de impressão 3D).

## Ordem de trabalho revista (substitui a fase 1 acima)
1. Dono testa o protótipo e diz o que muda. Escolhe o nome.
2. Tela nova com o motor atual: chaveiro e palavra decorativa primeiro, depois peças redondas e ajustar peça. A tela antiga só sai quando a nova fizer tudo que ela faz, incluindo lote, perfis e linhas.
3. Impressora escolhida, configuração neutra, aro genérico, botão "Calcular preço" (feito em 23/12/2026).
4. Acesso separado por produto e proteção do gerador.
5. Modelos novos: placa, letra com nome, topo de bolo, tag, QR code. Depois imagem, úteis e peça pronta, como nas fases acima.

## Decisões do dono em 22/12/2026 (depois do primeiro protótipo)
- **Nome: MakerMolde.** Falta conferir INPI e domínio antes de divulgar.
- **Caneca:** só na conta do dono por enquanto (feito: atalho "Caneca", só para `sou_dono`). Depois ela entra inteira, otimizada, como um extra a oferecer. A forma de vender ainda vai ser estudada.
- **Um layout só** para todas as áreas, inclusive a caneca. Tudo o que já existe será remodelado nele.
- **Texturas em todas as áreas**, prontas e por imagem da pessoa.
- **Explicação sempre no "i":** mouse em cima abre a dica; clicar abre o texto embaixo do campo.
- **Impressão sugerida por tipo de peça** ou a da pessoa. Mudou, o app mostra o sugerido ao lado.
- **Salvar sempre com janela:** nome sugerido editável, resumo do que mudou (quem quiser abre) e aviso quando a impressão saiu do sugerido. Depois de salvar, mostra o que foi salvo; mexeu de novo, aparece "não salvo".
- Protótipo no app: Personalizador > MakerMolde (`public/ferramentas/makermolde/`), com a faixa "Protótipo em construção". Ainda não gera arquivo.

## Texturas prontas (14 no protótipo, `texturas.js`)
- Animais: escamas, crocodilo, zebra. Plantas: folhas, madeira, bambu. Florais: flores, arabesco (as "voltinhas"). Geométricas: losangos, colmeia, pirâmides, ondas. Tecidos: trançado, tricô.
- Cada uma é uma conta matemática própria, sem imagem nem direito de terceiro. Ajustes: tamanho do desenho, altura e inverter.
- Imagem da pessoa: PNG ou JPG em tons de cinza (claro sobe, escuro desce), sem sair do aparelho. Imagem sem contraste é recusada com explicação.

## Impressão sugerida por tipo de peça (pesquisa de 22/12/2026; ponto de partida, falta imprimir)
| Tipo | Camada | Paredes | Topo | Preenchimento | Outros |
|---|---|---|---|---|---|
| Chaveiro liso | 0,2 | 3 | 5 | 15% | Ferro, Arachne, linhas e velocidades aprovados na Kobra X (01/01/2027). Lista em `CFG_CHAVEIRO`, no `motor.js` |
| Topo liso (placa, tag) | 0,18 | 3 | 5 | 15% | Passar a ferro em todos os topos. Valores do dono aprovados na Kobra X (10%, 0,2 mm, 60 mm/s) |
| Textura nítida | 0,12 | 3 | 6 | 15% | Sem ferro: ele só funciona em topo plano |
| Orgânica (bonecos, animais) | 0,12 | 3 | 5 | 10% | Suporte em árvore |
| Redonda (base, aro) | 0,20 | 3 | 5 | 10% cúbico adaptativo | Costura atrás (já usado pelo dono) |
| Útil, que sofre esforço | 0,20 | 4 | 5 | 20% | Mais parede antes de mais preenchimento |
| Litofania | 0,12 | só paredes ou 100% | - | 100% | Em pé e devagar |
| Decorativa grande | 0,20 | 3 | 5 | 10% | - |
- Fontes: wiki do Bambu Lab (ferro só em topo plano), wiki do OrcaSlicer (uma parede no topo ajuda letras), Prusa (paredes mandam na resistência; 10 a 20% de preenchimento), QIDI (litofania), All3DP e perfis de autores do MakerWorld (orgânicas).
- Para o ferro, outros guias indicam mais devagar e linhas mais juntas (15 a 30 mm/s, 0,1 mm). Vale um teste lado a lado com o valor do dono.
- Cada linha vira oficial só depois de uma impressão aprovada. Até lá o app mostra "sugerida, em teste".
- Velocidade e temperatura ficam com o perfil da impressora e do filamento da pessoa, para não quebrar em outra máquina.

## Regras para não dar erro (valem para a tela nova)
- Antes de liberar o arquivo, conferir a malha (fechada, sem parte solta) e as medidas mínimas. Não passou: diz o que mudar, não entrega arquivo ruim.
- Cada modelo tem teste automático que gera o arquivo com medidas pequenas, grandes e nomes difíceis (acento, uma letra, 24 letras).
- Abrir os arquivos no OrcaSlicer, Bambu Studio e Anycubic Slicer Next antes de tirar o "em construção".

## MakerMolde no lugar do Personalizador (22/12/2026, dono: "já coloca lá e começa a fazer tudo que é necessário para funcionar")
Feito:
- O menu, o Início e os planos passam a dizer MakerMolde. O endereço continua `#/personalizador` e o limite por dia é o mesmo.
- Chaveiro, placa de mesa e letra com nome abrem em tela cheia no layout novo e **geram arquivo**: .3mf (com configuração, cor por peça ou pausa) ou STL. Um nome ou uma lista, distribuída pelas mesas da impressora escolhida.
- As contas ficam em `public/ferramentas/makermolde/motor.js`, as mesmas para a prévia e para o arquivo, com teste em `src/makermolde.motor.test.js`.
- Antes de entregar: malha fechada, volume, tamanho da mesa. Falhou, explica e não entrega. Avisa letra abaixo de 5 mm, traço fino, letra que a fonte não tem e textura miúda.
- Placa: sai deitada (a textura e o nome ficam bons e troca menos de cor), com pé separado de encaixe. Folga de 0,15 mm de cada lado, ajustável. A confirmar na impressão.
- Letra com nome: ganhou um contorno da cor da peça atrás do nome, até a mesa. Sem ele, as letras fora da inicial imprimiriam no ar.
- Velocidades não vão no arquivo (menos a do ferro). Preenchimento giroide.
Conferido aqui: no PrusaSlicer 2.7.2, os arquivos abrem, estão fechados e fatiam. Ele trata peça e nome como objetos separados e avisa de conflito entre os dois (o .3mf segue o formato do Orca/Bambu/Anycubic); para o PrusaSlicer, usar "Uma cor só" ou STL. **Não conferido:** Orca, Bambu Studio e Anycubic Slicer Next (configuração, cor por slot e pausa), e nenhuma impressão.
Limite conhecido: no lote, o nome fica sobreposto à peça (o fatiador resolve); numa peça só, o lugar do nome é recortado.
Continua no layout antigo, em "Outras ferramentas": caneca (só dono), peças redondas e ajustar peça.

Segundo lote (22/12/2026, "Continue" do dono), feito:
- **Imagem da pessoa** no chaveiro e na placa: SVG, PNG ou JPG vira relevo, em cima do nome, ao lado, ou como o formato do chaveiro. Traçado no aparelho (`imagem.js`). Foto e imagem lisa são recusadas com explicação. Só um relevo, de uma cor.
- **Formas novas** do chaveiro: estrela, losango e contorno (a peça acompanha o nome e a imagem). Furo à esquerda, em cima ou à direita.
- **Várias linhas** (até 4) em todos os modelos, cada uma com lugar, letra e altura. No lote, as linhas extras se repetem.
- **Palavra decorativa** no layout novo. As letras se apertam até encostar, para sair inteira.
- **Imprimir à parte e colar**: rebaixo de até 1,2 mm na peça e o nome em mesa separada. Vale para todos os modelos.
- Os endereços antigos `?m=chaveiro` e `?m=palavra` abrem o layout novo.
Acento e pingo (22/12/2026, dono): na palavra grande, na inicial e no nome para colar, eles descem até encostar na letra. Na palavra, letra que não alcança a vizinha é puxada até ela, e palavras separadas por espaço ganham uma tira no pé (com "Base reta").

Terceiro lote (22/12/2026), feito:
- **Alfabeto:** A a Z, minúsculas, números, acentos e pontuação, ou só as letras escritas pela pessoa. A prévia mostra cada mesa como vai para a impressora. Dois-pontos e ponto e vírgula ganham uma ponte baixa atrás; a letra Militar (estêncil) também.
- **26 letras** no layout novo, em todos os modelos. Cada uma só é baixada quando escolhida.
- **Logo com cor por parte:** o app separa pelas cores do desenho (até 4) e pelas partes soltas; tocar numa parte e escolher a cor. No fim diz qual filamento vai em qual número. Avisa acima de 4 cores. Com pausa, o relevo sai todo numa cor.
- **Arquivos organizados:** todo .zip tem uma pasta com o nome dele, e cada arquivo diz o que tem dentro (`alfabeto-forte-12cm-a-ate-f`, `chaveiro-60x26-ana-ate-teo`). Lote em ordem alfabética.
- Até 4 mesas num arquivo: opção "em teste". As placas seguem a posição do Orca/Bambu, sem conferência em fatiador.

Quarto lote (22/12/2026), feito:
- **Caixa:** retângulo, círculo, hexágono ou de 3 a 60 lados. A medida é a de dentro (em polígono, o maior círculo que cabe), com a de fora ao lado. Pode calcular pela peça guardada: tamanho, espessura e quantas empilhadas.
- **Empilhar e tampa:** a base entra 2,5 mm na caixa de baixo; a tampa entra 4 mm na boca. Folga de 0,2 mm de cada lado, ajustável, sem teste de impressão. Prévia na mesa, fechada ou empilhada.
- **Embalagem no formato do chaveiro:** botão no próprio chaveiro. Usa o contorno, a espessura e o relevo dele.
- 14 texturas em volta da caixa, com emenda. Com tampa, a caixa de cima só apoia.

Quinto lote (22/12/2026), feito:
- **Peça redonda:** base de troféu (com encaixe em cima, se quiser), pote ou copo, ou a peça da pessoa em .stl ou .3mf. Substitui "Peças redondas" do layout antigo; o endereço `?m=redondas` abre o novo.
- A peça enviada fica no aparelho. O app acha a maior parte redonda e o centro dela, mesmo com alça, e põe nome, logo e textura ali. "Tombar" e "Girar" acertam a posição. Malha com falha ainda recebe o nome, com aviso.
- Nome dobrado em volta, até 150° (ajustável), com a letra diminuindo para caber. Costura pintada atrás. Só troca automática de cor ou uma cor: pausa e colar não servem para nome em volta.
- **Correção:** cada arquivo da página leva um código no endereço (`vite.config.ts`, `carimbar`). Antes, o navegador juntava a tela nova com o motor antigo guardado, e Alfabeto, Caixa e Palavra davam erro.

Sexto lote (22/12/2026), feito:
- **Caneca (só o dono):** aros Reto, Cônico e Personalizado no layout novo, com nome, logo, vários nomes de uma vez, textura das canecas, pontinhos, lisa ou uma das 14. Meus aros (perfis da conta) e anel de teste do topo e da base, que não conta no limite.
- Reto e Cônico com a textura das canecas saem do arquivo aprovado: por fora nada muda, só a parede de dentro. Um teste compara ponto a ponto, e outro confere que as contas são as mesmas da ferramenta antiga.
- Quem não é o dono não vê o modelo nem baixa os arquivos pela tela. O repositório público continua sendo a brecha (ver FILA).
- A tela antiga fica em "Outras ferramentas", só para o dono, até a nova ser aprovada em impressão.

Sétimo lote (22/12/2026), feito:
- **Ajustar:** cortar, esticar, virar cilindro, juntar disco ou anel, furar e aumentar, em ordem, com um plano azul na altura do ajuste. Vai e volta para a Redonda com um toque (pôr nome, ou ajustar a peça enviada). Malha com falha não ajusta: avisa para consertar no fatiador.
- **Medidor (caneca, só o dono):** anel liso e fino com o diâmetro de dentro e a altura escritos em relevo, da mesma cor. Altura de partida 22 mm, a do aro reto. "Base igual à do aro" faz ele sentar na caneca como o aro. Série de até 16 medidas. "Usar estas medidas no aro" leva os números para o aro. Parede de 1,2 mm: hipótese, sem impressão.
- **Lâmpada** na barra do topo: apaga a luz de cima e a sombra em todos os modelos.
- Tudo saiu do layout antigo. Lá só resta a caneca, para o dono, até a nova passar na impressão.

Embalagem (22/12/2026, dono):
- "Fazer embalagem" fica na primeira aba do chaveiro. A pessoa diz quantos chaveiros tem no total e o app sugere como dividir (100 = 4 de 25), ou ela escolhe quantos vão em cada uma. A caixa sai na altura certa, com tampa.
- **O arquivo leva uma mesa cheia só** (dono, 23/12/2026), e o app diz quantas vezes imprimir e quantas deixar na última. Sem limite de chaveiros por embalagem além da altura da impressora: quem decide é a pessoa. "Tampas em outra mesa" separa em dois arquivos: caixas e tampas. O máximo vem da altura da impressora (`ALTOS`).
- **Logo na tampa**, em qualquer caixa: texto, imagem ou os dois. Baixo relevo de 0,6 mm (uma cor, sem custo a mais) ou outra cor rente à tampa, só nas primeiras camadas. A tampa imprime com o logo virado para a mesa.

O que falta: `docs/FILA.md`.

## Depois (dono, 22/12/2026)
- Levar essa simplicidade com qualidade para o MakerCusto inteiro, depois de validar o MakerMolde. O layout do sistema está com o sócio (Laboratório): só fazer se ele ainda não tiver feito.

## Roteiro para quando o dono puder testar
1. Abrir um chaveiro .3mf no Anycubic Slicer Next: nome no filamento 2? Camada, paredes e ferro como na janela?
2. Mesmo chaveiro com "Pausa para trocar à mão": a pausa aparece na barra de camadas, logo onde começa o nome?
3. Imprimir o chaveiro liso e um com escamas de 5 mm. Imprimir a placa: a aba entra firme no pé?
