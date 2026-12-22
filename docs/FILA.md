# Fila de trabalho

O que falta fazer, em ordem. Ideia nova do dono entra no fim, salvo "faça isso primeiro". Feito sai daqui e vai para `docs/DECISOES.md`.
Atualizado em 22/12/2026.

## MakerMolde: fazer
1. **Logo com cor por parte** (dono, 22/12): tocar numa parte solta do logo e escolher a cor dela. Proposta: o app já separa pelas cores do próprio desenho e a pessoa troca se quiser; no fim mostra qual filamento vai em qual cor. Atenção: AMS comum tem 4 cores.
2. **Peças redondas** no layout novo, com as texturas em volta.
3. **Caneca** no layout novo (só na conta do dono por enquanto). Depois: a caneca inteira, com os arquivos otimizados para imprimir mais rápido.
4. **Ajustar peça** no layout novo.
5. **Calcular preço**: mandar a peça para a Calculadora com o peso estimado.
6. Modelos novos: QR code (Wi-Fi, Pix, Instagram), topo de bolo, tag de pet e mala.
7. Guardar modelos na conta.
8. Vender o MakerMolde separado do MakerCusto: acesso por produto, endereço próprio e proteção do gerador.
9. **Alfabeto** (dono, 22/12). Detalhes abaixo.
10. **Área infantil** (dono, 22/12). Detalhes abaixo.
11. **Guardar e organizar** (dono, 22/12): caixinha com tampa, porta-joias, organizador com divisórias, porta-canetas, bandeja Gridfinity (conferir a licença antes).
12. **Todos os outros modelos da lista** (dono, 22/12: "todas eu quero"):
    - Texto: medalha, ímã, marcador de página, base de troféu, placa de porta.
    - Imagem: cortador de biscoito, carimbo, estêncil, litofania plana e curva, quadro em camadas de cor.
    - Casa: porta-copos, vaso, luminária, etiqueta de rolo de filamento.
    - Peça pronta: nome em qualquer STL, furar, juntar, esticar, dividir a que não cabe na mesa com pinos de encaixe.

Norte do dono: a pessoa pensar "é ali que eu vou", sem caçar arquivo em outro lugar. Tudo se personaliza, estica, aumenta, salva e imprime.

### Em todos os modelos: arquivos organizados (dono, 22/12)
- Todo .zip leva os arquivos dentro de uma pasta com o mesmo nome dele, e o nome de cada arquivo diz o que tem dentro (não só `mesa-01-de-02`). No lote de nomes, por exemplo: `chaveiro-60x26-ana-ate-joao.3mf`, com os nomes em ordem alfabética. Fazer junto com o próximo lote.

### Alfabeto
- A pessoa escolhe a letra na biblioteca, a altura, a espessura, a textura e as cores, e o app gera o alfabeto inteiro.
- Conjuntos para marcar: A a Z (26), minúsculas, números, acentuadas e Ç, pontuação (vírgula, ponto, ponto e vírgula, dois-pontos, exclamação, interrogação). Quantidade de cada letra (para montar nomes e frases) é sugestão do Claude.
- Acento e pingo: grudados de partida, com opção de soltar. Dois-pontos e ponto e vírgula têm duas partes por natureza: precisam de uma base ou ligação atrás, senão saem soltos.
- Letra grande: vai uma por mesa. **No máximo 4 mesas por arquivo**, em lote de arquivos, com a lista do que tem em cada um. Hoje o app faz um .3mf por mesa; várias mesas no mesmo .3mf precisa ser testado no Anycubic Slicer Next.
- **Nome dos arquivos** (dono, 22/12): alfabeto + letra (o nome que aparece no app) + tamanho + o que tem dentro, para achar a letra sem abrir. O tamanho vai em cm, que é como a pessoa pensa ("a de 12").
  - Pacote: `alfabeto-forte-12cm.zip`. Dentro, uma pasta com o mesmo nome, para já descompactar organizado em qualquer computador.
  - Arquivos: `alfabeto-forte-12cm-a-ate-f.3mf`, `alfabeto-forte-12cm-g-ate-m.3mf`. Alfabeto completo num arquivo só: sem a faixa. Uma letra só: `...-z.3mf`.
  - Outros conjuntos dizem o nome: `-minusculas-a-ate-f`, `-numeros`, `-acentos`, `-pontuacao`.
  - As letras vão em ordem, para a faixa do nome ser sempre verdade. A lista em texto vai junto.
- A biblioteca de letras precisa crescer (hoje são 6 no layout novo e 26 no antigo).

### Área infantil
- **Tabuleiro de encaixe do alfabeto:** base com o rebaixo de cada letra e folga ajustável. Usa as mesmas letras do Alfabeto; se não couber na mesa, sai em partes que se ligam.
- Proposta: o botão fica nos dois lugares (Alfabeto e Infantil) e abre a mesma ferramenta.
- Ideias do Claude, a confirmar: números e formas de encaixe, quebra-cabeça com o nome, carimbos, móbile e plaquinha de quarto com os enfeites (dinossauro, avião, flores).
- Segurança: avisar sobre peça pequena para menores de 3 anos e evitar ponta fina.

## MakerMolde: rodada de aprimoramento, um modelo por vez (dono, 22/12)
Depois de montar o básico de todos, pegar cada modelo, ver o que tirar, acrescentar e melhorar.
- **Letra com nome:** enfeites prontos para juntar à letra. Flores, galhos e passarinhos; e temas como carrinho, avião e dinossauro. Mais opções de cores (por exemplo, enfeite de cor diferente do nome). Desenhos próprios, sem personagem de marca. Dá para reaproveitar os mesmos enfeites no chaveiro, na placa e no topo de bolo.
- **Logo:** cores por parte (item 1 acima) e o que mais aparecer no uso.
- **Chaveiro, placa e palavra decorativa:** a definir com o dono quando chegar a vez.

## Testar (dono)
- Chaveiro no Anycubic Slicer Next: nome no filamento 2, camada, paredes, ferro e a pausa. Roteiro em `docs/PLANO_PERSONALIZADOR.md`.
- Imprimir: chaveiro liso, chaveiro com escamas e placa com pé.

## Perguntar ao dono
- Caneca: o cliente baixa o arquivo para imprimir, ou personaliza e compra a caneca pronta? O que ele pode mudar além do nome?
- Alfabeto: subir na fila, logo depois das cores do logo? Usa quase tudo o que já está pronto, então sai antes que caneca e peças redondas.
- Infantil: brinquedo vendido no Brasil costuma exigir certificação do Inmetro. Conferir a regra antes de divulgar como brinquedo para vender. Para uso próprio e decoração, seguir normal.
- Repositório público: tornar privado? É o que protege os arquivos dos aros.
- Nome MakerMolde: consultar INPI e domínio.

## MakerCusto: depois
- Levar o padrão de tela do MakerMolde para o sistema inteiro, quando ele estiver validado e se o sócio ainda não tiver feito o layout.
