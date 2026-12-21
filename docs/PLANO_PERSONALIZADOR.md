# Plano do Personalizador: várias linhas e Ajustar peça

Proposta de 20/12/2026. Fases 1 e 2 aprovadas e feitas em 20/12/2026 (detalhes em `docs/DECISOES.md`); o item 5 da fase 2 e o "Depois" aguardam.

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

## Fase 3: Palavra decorativa (proposta de 20/12/2026, aguardando aprovação)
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
