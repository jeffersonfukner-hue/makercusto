# Decisões

## Seção 1: página inicial e calculadora
- Projeto novo em branch separada (`feat/novo-makercusto`), a partir de `main`. O antigo foi abandonado por decisao do dono (27/11/2026); a producao e o projeto novo.
- Sem login, banco ou backend. Estado só em memória nesta seção.
- Falhas: `total = base ÷ (1 − taxa)` (as peças boas absorvem as perdas).
- Preço sugerido por margem (lucro ÷ preço), arredondado para cima ao centavo.

## Seção 2: painel (feita)
- Rota #/painel com 5 blocos: custo por peça e composição, margem bruta por trabalho, preço praticado vs sugerido, lucro por hora de máquina, últimos cálculos salvos (no navegador).. Cálculos salvos em localStorage (até 50), sem login nem backend.

## Seção 3: modos e visual (feita)
- Modo básico (5 campos + "Ajustes da oficina" recolhido) e avançado (todos os campos, composição, preço praticado). O cálculo é o mesmo; no básico o preço praticado é ignorado. Modo lembrado no navegador.
- Visual: grafite, verde-bobina e âmbar; fonte Sora (Google Fonts, com fallback do sistema); resultado fixo no topo no celular.
- Próximo (depois do uso real): Supabase.

## Seção 4: necessidades de maker (em andamento, um bloco por vez)
- Bloco 1 (feito): tempo de impressão em campos separados de horas, minutos e segundos (`src/domain/time.ts`). O cálculo continua em horas decimais.
- Bloco 2 (feito): cadastro de filamentos em #/filamentos. Cada rolo comprado é um registro (nome, fornecedor, material, cor, preço pago, peso do rolo, data). Preço por kg = preço do rolo ÷ peso. Regra de preço: vale o do rolo escolhido para o trabalho. Cálculos salvos guardam o preço da época. Na calculadora Avançado escolhe-se o rolo; o Básico segue com o preço digitado.
- Bloco 3 (feito): produto com partes em #/produto. Cada parte é uma impressão (placa do fatiador) com tempo, peças por impressão, peças por produto e várias cores; cada cor tem peça, purga e torre em gramas (como o fatiador mostra). Itens comprados entram só como custo, fora da taxa de falhas. Falhas e mão de obra seguem a regra da calculadora simples. Dado real que motivou o desenho (brasão, Anycubic Slicer Next): 7,71 g gastos, dos quais 3,94 g (51%) são purga e torre.
- Nuvem (feita): tabelas `filamentos`, `produtos` e `impressoras` no Supabase makercusto-novo, com RLS, 4 políticas e gatilho de limite por pessoa (100, 50 e 20). Migração `20261127150000_filamentos_produtos_impressoras.sql`, aplicada em 27/11/2026 com autorização do dono e testada antes em Postgres local. Quem entra na conta vê uma faixa para enviar à nuvem o que ficou só no navegador (cálculos, filamentos, produtos, impressoras).
- Bloco 5 (feito): catálogo de impressoras em #/impressoras. Só dados com fonte (volume e potência nominal do fabricante); campos sem fonte aparecem como "não consta na fonte". Consumo médio, preço e vida útil são do usuário. "Clonar para as minhas" copia o nome. A regra de plano pago para clonar ainda não existe: hoje é livre.
- Catálogo: modelos escolhidos por disponibilidade de dados, não por ranking de vendas (não achei fonte de vendas). Preços em reais não entraram por falta de fonte.
- Fornecedores e estoque de insumos (feitos, 27/11/2026): #/fornecedores e #/estoque, local e na nuvem (tabelas `fornecedores` e `insumos`, migração `20261127180000`). Filamentos ganharam marca e temperaturas de bico e mesa. No produto com partes, o item comprado pode ser escolhido do estoque. Entrada e saída de estoque são manuais; a baixa por pedido vem com os pedidos. Estoque de produtos prontos, clientes e pedidos: depois.
- Primeira tela (feita): abre a calculadora com chamada e seções de landing para quem não está logado (o que faz, planos), cabeçalho fixo e menu "Cadastros". A tela de atalhos agora é #/inicio, com a preferência "ao entrar, abrir a calculadora ou esta tela" (guardada no navegador por enquanto, não na conta).
- Lista de espera: tabela `lista_espera` aceita e-mail de qualquer visitante e não deixa ninguém ler pelo app. O plano com conta ainda não cobra nada; o texto da landing diz "em breve". Cobrança (provedor e preço) segue como decisão do dono.
- Padrões de uso do cadastro (feitos, 27/11/2026, pedidos do dono):
  - Texto em "Título": nomes de filamento, cor, marca, fornecedor, item de estoque, impressora, cálculo e produto ficam sempre assim ("Preto Fosco"), no navegador e na nuvem. Descrições e observações não mudam. Regras em `src/domain/texto.ts`: siglas (PLA, PETG, TPU...) em maiúsculas; de, da, e, com, no... em minúscula; maiúscula no meio da palavra (eSun, GTMax3D) é respeitada; palavra toda em maiúscula com mais de 2 letras vira "Título" (PRETO vira Preto), e com até 2 letras fica (SE, V3). Limite conhecido: nome de 3 letras todo em maiúscula (ex.: "COR") vira "Cor".
  - Nome do filamento gerado: material + cor + marca + código ("PLA Preto Fosco Masterprint 001"). O código sobe por combinação igual, não por total, para o rolo novo de preço diferente ter nome próprio. Botão "Personalizar" libera a edição; "Voltar ao automático" desfaz.
  - Cada campo que aplica tem "+" na linha da etiqueta, com cadastro rápido só do nome (fornecedor, marca, cor; no Estoque, fornecedor). Se o nome já existe na lista, o "+" só escolhe. Detalhes ficam nas telas dedicadas do menu Cadastros: Marcas (site e temperaturas, que preenchem o filamento novo) e Cores.
  - Cor e marca com busca enquanto digita, sem acento e sem diferença de maiúscula. Listas de sugestão em `src/domain/catalogo.ts`: são nomes, sem ranking de uso (não achei fonte de popularidade; só a Voolt3D apareceu em páginas de varejo brasileiro consultadas, as outras vêm do conhecimento do agente). Cores: simples, com acabamento (fosco, silk, metálico, glitter, translúcido), especiais e dual color em versão comum e silk.
  - Preço pago puxa a última compra daquele fornecedor, da mais parecida (mesma marca, material e cor) para a menos parecida. Temperaturas puxam da última compra da mesma marca e material, ou da marca cadastrada. O que a pessoa digita não é sobrescrito.
  - Data da compra em três escolhas: ano, mês, dia (o dia se ajusta ao mês).
  - Nuvem: tabelas `marcas` e `cores` (migração `20261127200000`), RLS, nome único por pessoa sem diferença de maiúscula, limite de 100 de cada.
  - Pendente: nomes de partes, cores e itens comprados dentro do Produto ainda não passam pelo padrão de escrita.
- Pedidos do dono em 27/11/2026, 14:21 (aguardam a escolha do layout, nada disso foi implementado ainda):
  - O padrão "+" com cadastro rápido em janela vale para tudo no app (hoje só em filamentos e no fornecedor do estoque).
  - Ajuda em cada campo: "i" em um círculo logo depois da etiqueta, com explicação de como usar ou para que serve ao passar o mouse (no celular, ao tocar).
  - Campos grandes demais: peso total do lote e preço do filamento ocupam uma linha cada. Remodelar o sistema inteiro com campos lado a lado e menos rolagem. Três opções de layout foram desenhadas no quadro de design para escolha: A (cards em pares), B (painel denso com rótulo à esquerda) e C (em etapas).
  - Tipo do trabalho: nomear e escolher "Parte" ou "Produto final" ao começar o cálculo e de novo ao salvar. Parte salva pode ser usada depois para montar o produto final. Pergunta em aberto: a parte entra no produto pelo custo do cálculo salvo (sem margem), e esse custo já inclui as falhas daquela parte.
- Bloco 4 (aguarda arquivo): importar .3mf ou .gcode do fatiador, lido só no navegador. Formato a confirmar com arquivo real.

## Direção de produto (ideias do dono, 27/11/2026, ainda sem decisão de ordem)
- Primeira tela: abre direto a calculadora, sem painel. Mistura de calculadora e landing page, pensada para converter visitante em cliente.
- Plano gratuito: calculadora no modo avançado simples, com até 3 impressoras prontas (Bambu Lab A1, Kobra X e uma Creality), configuração personalizada baseada em uma delas, salva no navegador. Plano pago: login e salvar na nuvem, com tudo o mais.
- Depois do login: pesquisar o que abrir primeiro. Pesquisa feita: em SaaS o editor/ferramenta aparece mais que o dashboard como tela principal (56 contra 32 telas em 258 analisadas, com ressalva de amostra pequena e de medir telas, não comportamento pós-login); o plano gratuito deve ser útil mas ter um gatilho claro de upgrade, como limitar salvamentos. Recomendação: abrir a calculadora, com preferência "ao entrar abrir: Calculadora ou Início com atalhos grandes", guardada na conta. Rever quando existirem pedidos e estoque.
- Fornecedores de filamento: marcas diferentes têm preços e configurações diferentes; controlar fornecedores.
- Clientes e pedidos, e tudo que envolve.
- Estoque de insumos (chaveiros, copos de alumínio, LEDs, velas artificiais, ímãs etc.) e estoque de produtos prontos (ex.: 40 chaveiros de Nossa Senhora).
- Dependências: pedidos precisam de clientes, produtos e estoque; os itens comprados do produto com partes ligam com o estoque de insumos.
- Cobrança (provedor, preço, liberar acesso por pagamento) ainda não definida; é gasto e conta externa, só com decisão do dono.

## Depois (fora do escopo atual)
- Biblioteca de arquivos 3D limpos (.3mf) para download por quem paga (ideia do dono, 27/11/2026). Exige armazenamento, controle de quem pagou e decidir quais modelos podem ser distribuídos. Só depois dos primeiros pagantes.
- Controle de quanto resta em cada rolo e baixa automática de estoque.
- Conector ao vivo com o fatiador (exige programa instalado no computador).
- Utilização da máquina, clientes, estoque, login e banco, importação de G-code, várias mesas, rateio.

## Layout A, "i" de ajuda e "+" na calculadora (27/11)
- Calculadora em cartões de 2 colunas, campos em pares, coluna de resultado de 320 px. Menos rolagem.
- "i" depois da etiqueta com tooltip (hover, foco, toque fixa, Esc fecha). Textos em `src/ajuda.ts`.
- "+" com cadastro rápido em Filamento cadastrado e Minha impressora (`QuickForm`); o item novo já fica escolhido.
- Regra da Parte dentro do Produto: Opção 1 confirmada (custo do cálculo salvo, sem margem, falhas não contadas duas vezes, botão Atualizar).
- Depois: aplicar o mesmo layout em Produto e telas de cadastro; tipo Parte/Produto final ao iniciar e ao salvar.
- Layout A aplicado em Produto, Filamentos, Estoque, Fornecedores, Marcas, Cores e Impressoras. "+" rápido em Produto: filamento, impressora e item de estoque (`src/Rapido.tsx`).
- Ainda falta: tipo Parte/Produto final (nome e tipo ao iniciar e ao salvar) e uso da Parte salva dentro do Produto (Opção 1).
- Tipo Parte / Produto final: nome e tipo no topo da calculadora e ao salvar (mesmos valores). O tipo vai dentro do JSON `entrada` (chave `tipo`), sem migração. Cálculo antigo sem tipo vale como produto final.
- Parte salva entra no Produto como item pronto (Opção 1): custo por peça do cálculo salvo, sem margem, sem falhas em dobro, com "Atualizar".

## Importar do fatiador: o que o flamengo.3mf traz (27/11)
- Arquivo do Anycubic Slicer Next, 4 placas, 3 filamentos (PLA preto, vermelho, branco; densidade 1,24), impressora Kobra X 0.4, camada 0,2, preenchimento 15%, torre de limpeza ligada.
- Está fatiado? Não: `slice_info.config` vem vazio. Não há tempo por placa nem gramas por cor, só modelos e configurações.
- Para importar tempo e gramas, o arquivo precisa ser exportado já fatiado (gcode.3mf) ou os números lidos na tela do fatiador. Estimar gramas só pelo volume da malha erra por causa de preenchimento, paredes, purga e torre.
- Depois: importador de .3mf fatiado (leitura no navegador, sem enviar o arquivo a servidor).
- Teste com `escudo_plate_04 ... 25m47s.gcode` (Anycubic Slicer Next): o cabeçalho traz `print_time = 25m 47s` e `used_filament = 3.64` (metros, total com purga). Diâmetro 1,75 mm e densidade 1,24 vêm no cabeçalho. Por cor dá para somar a extrusão por ferramenta (T0, T1, T2) e separar peça de torre (`;TYPE:Prime tower`). A purga das trocas fica em macros comentadas: só aparece como diferença entre o total do cabeçalho e o que foi somado.
- Resultado desse arquivo: peça 5,03 g preto, 2,69 g vermelho, 0,80 g branco; torre 0,52 / 0,12 / 0,12 g; purga cerca de 1,6 g; total cerca de 10,9 g.

## Importador de gcode (27/11)
- Corrige a conta anterior: o total do cabeçalho (`used_filament`) é a extrusão líquida (soma de E com retrações) mais a purga das trocas. Em arquivo de uma cor só, os dois batem (24,65 m e 5,94 m). Purga = total do cabeçalho menos a extrusão líquida; dividida entre as cores pelo que cada uma puxou nos macros de troca. É estimativa.
- Escudo (placa 4): 25 min 47 s, 10,86 g no total. Base: 4 h 24 min, 119,6 g. Superior: 3 h 51 min, 73,5 g. Montagem: 46 min 47 s, 17,7 g.
- `src/domain/gcode.ts` (função pura, testada) e botão "Importar do fatiador" no Produto (vários arquivos, uma parte por arquivo) e na Calculadora (um arquivo). O arquivo é lido no navegador, nada é enviado.
- Rolo cadastrado da mesma cor entra com o preço; sem rolo, o preço fica vazio para a pessoa preencher.
- Depois: ler também .gcode.3mf (Bambu/Orca) e .3mf fatiado.
- Produto: barra de resumo fixa no rodapé (custo, preço sugerido, nome e Salvar). A coluna da direita com os cálculos e o botão Salvar continuam. Nome sugerido: o do arquivo .3mf se for escolhido junto (só o nome é lido, o .3mf não traz fatiamento); sem ele, o produto que está no nome dos .gcode ("Caneca Flamengo - Base" vira produto "Caneca Flamengo", parte "Base").

## Campos em laranja, barra escura e nome repetido
- Campos obrigatórios vazios no Produto ficam em laranja; "Ver o que falta" leva ao primeiro e já o deixa selecionado para digitar.
- Barra inferior escura, igual ao cartão de resultado (números brancos, preço sugerido em âmbar).
- Salvar com nome já existente avisa e, no segundo clique, substitui o antigo (evita duplicar). Vale para Produto e para Parte/Produto final da Calculadora (mesmo nome e mesmo tipo).

## Mesmo nome = mesmo produto, com histórico (substitui a regra de nome repetido)
- Salvar com nome já existente não cria outro produto nem substitui: entra como nova versão. A lista mostra um item por nome (versão mais nova em cima) e um "Histórico" com data, hora e custo de cada versão, cada uma com Abrir e Excluir.
- Vale em Produto e na Calculadora/Painel (nome + tipo). Parte e Produto final com o mesmo nome ficam separados.
- Sem mudança no banco: o agrupamento é feito na tela por nome (`src/domain/versions.ts`). Painel e tabelas de margem usam só a versão mais nova.

## Produto em abas por categoria (modelo do fatiador)
- Abas: Partes (placas, tempo, gramas por cor), Filamentos (um preço por cor, vale para todas as partes), Impressora, Itens comprados, Venda (tempo, falhas, margem, preço) e Meus produtos. Não há uma aba por parte.
- Aba com campo faltando mostra um ponto laranja. "Ver o que falta" abre a aba certa e seleciona o campo.
- Preço do filamento saiu de dentro de cada cor da parte e foi para a aba Filamentos (ex.: 7 preços viraram 3 cores). Painel lateral e barra inferior continuam.
- Aviso grande do topo removido (tirava o ar premium): só a barra inferior avisa, com o primeiro item que falta e o botão Ver o que falta.
- Depois: abas parecidas na Calculadora simples? Guardar presets de filamento/impressora por produto como no fatiador.

## O que falta (lista clicável), preço único para várias cores e busca de campo
- "Ver o que falta" na barra abre uma lista dos campos pendentes; cada linha leva direto ao campo (abre a aba, rola, pisca em laranja e seleciona).
- Quando faltam 2 ou mais preços de filamento, a lista oferece "mesmo preço para as N cores" (digitando o preço ou escolhendo um filamento cadastrado). Depois dá para ajustar cor por cor.
- Busca de campo como no fatiador: botão Buscar na barra das abas ou Ctrl/Cmd+K; digita parte do nome (sem acento), Enter vai ao primeiro resultado.
- Depois: o mesmo na Calculadora e nos cadastros; preço por rolo com validade (acabou o rolo, vale o próximo preço).

## Temas visuais
- Todas as cores saíram das regras e viraram variáveis (`--panel`, `--field`, `--hero-bg`, `--on-dark`, `--on-main`...). Tema Normal ficou igual ao anterior.
- Tema Neon (gradientes, brilho, fundo escuro) só redefine variáveis, então vale para todas as telas. Seletor "Tema" no menu; escolha guardada neste navegador.
- Depois: guardar o tema na conta (nuvem); temas extras (ex.: claro suave, alto contraste).

## Menu com ícones discretos e temas Minimalista e Corporativo (modelos para aprovar)
- Tema e conta viraram ícones sem contorno no canto do menu (`Icones.tsx`); o tema abre uma lista, a conta mostra o e-mail e "Sair". Vale para todos os temas.
- Corporativo aprovado (azul-marinho, serifa nos títulos, faixa dourada). Minimalista foi descartado por ser quase igual ao Normal e removido.

- Temas finais: Minimalista (o antigo Normal, id `normal`), Neon e Corporativo. Padrão para quem não escolheu: Corporativo (`PADRAO` em `Temas.tsx`).

## Rolo mais recente por cor (primeiro passo do preço por rolo)
- Ao importar do fatiador, cada cor pega o preço do rolo cadastrado mais recente daquela cor (antes pegava o mais antigo). Na aba Filamentos, cor sem rolo escolhido mostra "Rolo mais recente desta cor" com botão "Usar este".
- Compra nova de rolo com preço novo passa a valer nos próximos produtos; produtos já salvos mantêm o preço da época.
- Depois (passo 2): status do rolo (em uso, reserva, acabou) e desconto do consumo ao salvar produtos. Exige coluna nova em `filamentos` e tela de rolos.
- Janela e confirmação únicas (`Janela.tsx`): QuickForm, QuickAdd, o que falta e Excluir usam o mesmo `Modal`. Excluir produto apaga todas as versões de uma vez.
- Busca de campo (Ctrl+K e lupa) também na Calculadora; vale em blocos recolhidos.
- Falta unificar: lista Abrir/Excluir (`ListaItens`) e tabela que vira cartão (`Tabela`).

## Etapa 1 da unificação: cadastro único de trabalhos
- Calculadora e Produto com partes guardavam coisas separadas. Agora Produtos e Painel listam tudo junto (`domain/trabalhos.ts`, `ListaTrabalhos.tsx`): mesmo nome = um item com histórico, mostrando a origem de cada versão.
- A lista é um componente só, usado em Produtos e no Painel. A composição do custo (`Composition`) mostra só as fatias que o trabalho tem (purga e itens comprados só no Produto).
- Abrir: trabalho da Calculadora abre na Calculadora; do Produto abre no Produto. Etapas 2 e 3: seções compartilhadas (itens comprados, impressora, venda) e Calculadora no mesmo motor do Produto, para abrir qualquer trabalho em qualquer tela.

## Refinamento global e fonte do Corporativo
- O refinamento (campos, botões, títulos, tabelas mais compactos) vale para o app inteiro: bloco "Refinamento global" no fim de `styles.css`, controlado por `--ctl`. Em telas de toque (`pointer: coarse`) os alvos continuam com 44px.
- Corporativo usava Georgia nos títulos e sans no resto. Agora usa uma família só (IBM Plex Sans) em texto, títulos e números (`--display` e `--texto`).

## Etapa 2 da unificação: Itens comprados em um só componente
- `src/Itens.tsx` (`SecaoItens`) é a seção "Itens comprados" das duas telas: do estoque, item/preço/quantidade, parte salva com "Atualizar" e cadastro rápido. Mudou ali, mudou na Calculadora e no Produto.
- A Calculadora agora aceita itens comprados (argola com corrente, por exemplo), no modo básico e no avançado. O custo usa `boughtCost` de `cost.ts`, o mesmo do Produto. Salvos antigos sem itens continuam válidos.
- Falta (Etapa 3): Calculadora rodar no motor do Produto e salvar no mesmo cadastro.

## Etapa 3 da unificação: um motor, um cadastro
- Motor único: `calculateCost` (Calculadora e salvos antigos) agora chama `calculateProduct` por um adaptador (`calcParaProduto` em `cost.ts`): o lote vira um produto de uma parte, com o tempo de trabalho dividido pelas peças. Uma regra de custo para o app todo.
- Efeito: componentes arredondados por peça, então o centavo pode diferir 1 do cálculo antigo por lote (ex.: 3 peças, R$ 10,67 virou R$ 10,66). Salvos antigos recalculam com o motor novo.
- Cadastro único: o que a Calculadora salva vai para `produtos`, com o tipo (Parte ou Produto final) dentro de `entrada.tipo`, o mesmo do Produto. Salvos antigos da tabela `calculos` continuam aparecendo e abrindo na Calculadora.
- "Adicionar parte salva" lista partes de qualquer origem (`Linha` com `kind: 'parte'`).
- Falta: Produto escolher Parte ou Produto final ao salvar (hoje salva como produto final); abrir na Calculadora um produto de uma parte só.

## Produto escolhe Parte ou Produto final
- `KindPick` foi para `Campos.tsx` e é o mesmo na Calculadora e no Produto. Salvar no Produto grava o tipo; abrir um salvo traz o tipo de volta. Partes salvas aparecem em "Adicionar parte salva" nas duas telas.

## ListaItens: lista única dos cadastros
- `src/ListaItens.tsx` é a lista de Marcas, Cores, Fornecedores e Impressoras: mesmo cartão, mesma linha e mesmo botão de excluir. Falta levar Estoque e Filamentos (têm tabela com mais colunas) para um componente de tabela único.

## Tabela única
- `src/Tabela.tsx` substitui as 5 tabelas do app (Painel x3, Estoque, Filamentos, catálogo de impressoras, custo do produto). Define colunas uma vez; no celular vira cartões sozinha. Coluna de ações opcional.

## Seletores e avisos únicos
- `src/Escolher.tsx`: `EscolherFilamento` e `EscolherImpressora` (com o "+" de cadastro rápido) usados na Calculadora e no Produto. Mudou o texto ou o desenho ali, mudou nos dois.
- `src/Aviso.tsx`: erro (vermelho) ou informação (discreta) em todas as telas.
- Restam como repetição: formatos de dinheiro e data espalhados, componente de Abas e barra de resumo.

## Formatos e abas centralizados
- `format.ts` agora tem `money`, `reais`, `numero`, `pct`, `dataBR`, `dataHoraBR`, `diaBR`. Nenhuma tela formata dinheiro ou data por conta própria.
- `src/Abas.tsx`: barra de abas única (contagem, ponto de pendência, item extra à direita). Qualquer tela nova com abas usa o mesmo desenho.

## Planejamento de produção (Painel)
- Novo bloco no Painel: escolhe um trabalho salvo, a quantidade (1000, 100, 20...), as horas de impressão por dia e o número de impressoras. Mostra dias para entregar, horas de máquina, peças por dia, custo, receita, lucro, lucro por dia e margem, e uma tabela comparando 20, 30, 40, 100, 1000 e a quantidade digitada.
- Regra: horas por peça = horas do lote ÷ peças do lote (produto com partes: horas de máquina do produto). Só conta tempo de máquina; o seu tempo já está no custo da peça. Receita usa o preço praticado, ou o sugerido se não houver. Conta em `domain/producao.ts` (com testes), tela em `Producao.tsx`.
- Depois: salvar o plano, lote em partes (fila), e contar o tempo seu (montagem) como limite de produção.

## Menu de ícone no iPad
- Tema e "Sair" não funcionavam no Safari do iPad: o menu fechava no `onBlur` antes do clique chegar na opção (o toque em botão não move o foco no Safari). `MenuIcone` agora fecha com toque fora (`pointerdown`) ou Esc.

## Abrir na Calculadora o que a Calculadora salvou
- `produtoParaCalc` (em `cost.ts`) desfaz o adaptador: produto de uma parte chamada "Lote", uma cor, sem purga nem torre, volta para a Calculadora com os mesmos números. Produto com várias partes, cores ou purga abre na tela Produto. Teste de ida e volta garante a mesma entrada.

## Aviso de uso sem conta
- `AvisoConta`: uma linha discreta abaixo do cabeçalho, em todas as telas, para quem não entrou: "sem conta, os dados ficam só neste navegador e se perdem se limpar os dados dele", com link para entrar com Google. Fecha no X e volta na próxima visita (sessionStorage). Só aparece se o login existir no deploy.
- Depois: lembrete extra ao salvar o primeiro item sem conta.

## Respostas de produção no Painel (substitui o planejamento)
- O bloco virou um painel de respostas. Entradas: trabalho, quero produzir (peças), prazo (dias), horas por dia, impressoras que tenho. Cada resposta é um cartão (`Resposta.tsx`) com a pergunta pequena, a resposta grande e "Ver detalhes" para a conta:
  - Quanto eu produzo em N dias? / Quanto tempo leva para X peças (com data estimada e tabela comparando 20, 30, 40, 100, 1000)? / Quantas impressoras para X peças em N dias (e quantas faltam)? / Quanto eu lucro? / Quanto filamento (kg e rolos de 1 kg)? / Quanto preciso investir (custo por componente)?
- Contas em `domain/producao.ts` (`pecasNoPrazo`, `impressorasNecessarias`, `filamentoParaProduzir`, `planoProducao`), com testes. `Linha` ganhou `grams` (filamento por peça, com purga e torre).
- Limites assumidos: só tempo de máquina, sem paradas; rolo de 1 kg. Ideias para depois: ponto de equilíbrio (pagar a impressora), energia em kWh, pedido com data de entrega.

## Mais duas respostas: energia e quando a impressora se paga
- Energia: kWh = W ÷ 1000 × horas de máquina × peças, com o custo de energia do trabalho.
- Impressora se paga: investimento (preço × nº de impressoras) ÷ retorno por peça, onde retorno = lucro + desgaste da máquina já descontado no custo. Dá peças e dias. Sem lucro, avisa "Sem retorno". `Linha` ganhou `watts` e `printerPrice`.

## Busca de campo em todas as telas
- `BuscaCampo.tsx`: a lupa (Ctrl+K) agora está nos cadastros, no Painel e na Calculadora, e é o mesmo componente (a Calculadora deixou de ter cópia própria). `Cabecalho` é o título de tela com a lupa. Os cadastros marcam a página com `data-tab="pagina"` e a busca acha qualquer campo, pisca e seleciona.

## Tema na conta e status do rolo (precisa da migração)
- Migração `supabase/migrations/20261128140000_preferencias_status_rolo.sql`: tabela `preferencias` (tema por pessoa, com RLS) e coluna `status` em `filamentos` (novo, em_uso, reserva, acabou). Testada em Postgres local (`supabase/rls5.test.ts`). **Aplicada em 28/11/2026 no projeto `makercusto-novo` (via conector do Supabase). Em outro banco, rodar o arquivo no editor SQL antes de usar.**
- Tema: ao entrar, o app usa o tema da conta; ao trocar, guarda na conta. Sem a tabela, continua só no aparelho (erro engolido).
- Status do rolo: coluna "Status" na lista de filamentos. Rolo "Acabou" some das escolhas na Calculadora e no Produto, mas fica no histórico. Sem a coluna, a lista carrega sem status e o app avisa ao tentar mudar.
- Falta: desconto de consumo por rolo (precisa de uma ação "produzi" e da sua regra).

## Painel em abas e colunas
- Painel agora usa o componente `Abas`: Resumo (últimos cálculos e custo por peça lado a lado), Produção (campos e respostas em 3 colunas no desktop, 2 no tablet, 1 no celular) e Margens (destaques, lucro por hora e margem bruta lado a lado, preços em largura total).
- Aba ativa fica no `App` (`abaPainel`); a busca de campo troca de aba sozinha via `abrirAba`. Painéis ficam montados com `hidden`, então a busca continua achando os campos.
- Depois: lembrar o usuário de criar conta ao salvar o primeiro item; pedido com data de entrega.

## Dicas
- Nova tela "Dicas" no menu principal. Cada dica é um item em `src/dicas.ts` (título, categoria, ferramenta, resumo, passos com imagem opcional, aviso) e usa o mesmo card. Imagens em `public/dicas/`.
- Primeira dica: superfície lisa antes de imprimir relevo em outra cor (Interface Shells e Ironing no Anycubic Slicer Next), com recortes dos prints do fatiador.
- 02/12/2026: segunda dica, usar uma peça como torre de purga (Flush into this object e Flush into objects' infill). Sem imagens por enquanto.
- 02/12/2026: dicas viram card de configuração em checklist (decisão do dono): cada ajuste é uma linha com campo, onde fica e valor; contador e barra; botão Limpar (marcações não ficam salvas); "Ver por quê" e "Ver prints" recolhidos; filtro por tipo de dica nas abas; variações por fatiador só quando existirem. Componente único `CardDica` em `src/Dicas.tsx`, dados em `src/dicas.ts`.
- 02/12/2026: card ganhou "Dúvidas comuns" (campo `duvidas`) para quem está começando. Dica da purga completada: a torre precisa ficar ligada (documentação do OrcaSlicer: as opções de purga em objeto não funcionam sem ela); passos de ligar a torre, colocar a peça e conferir o resultado.
- 04/12/2026: dicas organizadas em 6 tipos (Primeira camada, Acabamento, Cortar e emendar, Peças funcionais, Multicor, Ajustes e cuidados), com busca (sem acento, procura em título, sintoma, ajustes e dúvidas) e campo "Sintoma" nas dicas que resolvem problema. Caminhos de menu seguem o Orca/Bambu; confirmar no Anycubic Slicer Next.
- 04/12/2026: publicação pelo dono (decisão do dono). Dica nova nasce "A testar" e só o dono vê; ele testa e clica em Publicar, aí fica para todos (inclusive sem conta). Tabela `dicas_publicadas` (só o id; leitura aberta, publicar e tirar do ar só com `sou_dono()`), migração `20261205020000_dicas_publicadas.sql`, aplicada no Supabase de teste. Publicada de início: superfície lisa (já testada pelo dono).
- 04/12/2026: "Sites úteis" dentro da tela Dicas (botão Dicas / Sites úteis): 19 sites em 7 tipos (consertar arquivo, modelos prontos, personalizar sem modelar, foto para 3D, criar com IA, modelar, imagens para vender). Regra do dono: nada que concorra com o MakerCusto (sem calculadora de custo ou preço). Dados em `src/links.ts`; mesma publicação das dicas (id com prefixo `link-` na tabela `dicas_publicadas`). Sites com programa de afiliado (Meshy, Tripo, remove.bg) mostram o aviso só para o dono: ele se cadastra, manda o link de indicação, a url é trocada e aí publica.
- 04/12/2026: tipo "Fatiadores" em Sites úteis, primeiro da lista, com os downloads oficiais (OrcaSlicer em destaque como recomendado, Bambu Studio, Anycubic Slicer Next, Creality Print, ElegooSlicer, PrusaSlicer, Cura). Orca só pelo GitHub ou orcaslicer.com (há sites falsos com nome parecido).
- 04/12/2026: dicas viram porta de entrada do Google (decisão do dono). No build, `npm run paginas` gera uma página estática por dica publicada (`/dicas/<id>/`), o índice `/dicas/`, o `sitemap.xml` e o `robots.txt`, com o mesmo `CardDica` do app. Lê só os ids publicados do banco; sem banco, não gera páginas de dica e o build segue. Endereço do site em `VITE_SITE_URL` (padrão: o preview); verificação do Google em `VITE_GOOGLE_VERIFICACAO`. Teste local: `DICAS_PUBLICADAS=id1,id2 npm run build`.
- 04/12/2026: convite para a calculadora em todo card de dica (texto ligado ao assunto, campo `convite`; sem ele, o padrão). Na página pública leva para `/#/calculadora`.
- 04/12/2026: Área do dono (antes "Teste guiado (QA)") com aba Tarefas (`docs/TAREFAS.md`, mesmo componente e mesma tabela do QA). Afiliados no topo; o dono cola links e códigos na anotação e o Claude lê do banco.
- 05/12/2026: `/dicas/` vira um site de dicas (decisão do dono: será makercusto.com.br/dicas/). Índice com busca e cards por tipo, página pública `/dicas/sites-uteis/` com os sites publicados, menu Dicas, Sites úteis e Calculadora grátis em todas as páginas públicas. Tudo gerado no build a partir do mesmo conteúdo do app; com o domínio no ar, só trocar `VITE_SITE_URL`.
- 06/12/2026: dica "Placa de impressão e temperatura da mesa por filamento" (pedido do dono, caso real: trocou a placa no Kobra X e esqueceu de trocar no fatiador). Variações por filamento (PLA, PETG, ABS e ASA, TPU) no mesmo card, com campo novo `rotuloVariacao` ("Filamento") e `ferramenta` nas etiquetas; primeiro item de todo filamento é trocar a placa no fatiador. Faixas da Bambu (tabela de materiais), Anycubic (Cool Plate) e Prusa (PETG na lisa com cola). Feita na branch `dicas/placas-de-impressao`, sem merge, a pedido do dono.
- 06/12/2026: dica "Curvar logo impressa para colar em superfície redonda" (pedido do dono). Variações por método (água quente, soprador) com `rotuloVariacao: 'Método'`. Base: ficha técnica do PLA Basic da Bambu (vidro em ~60 °C) e relatos de termoformagem com água quente. Inclui a saída sem suporte (imprimir em pé com a curva no plano da mesa), porque o dono achou que imprimir curvada gasta suporte demais.
- 07/12/2026: formato "caso real" nas dicas (campo opcional `caso`: o que aconteceu, a pista ignorada, a causa e o resumo em uma linha), mostrado no topo do mesmo card, antes do checklist, com a etiqueta "Caso real". Primeira: "Sua peça soltou da mesa? Confira o filamento no fatiador" (caso do dono: slot marcado como PETG com rolo de PLA).
- 07/12/2026: 4 dicas em formato caso real a partir do emblema impresso pelo dono na Kobra X: logo com detalhe fino (camada 0,12, linha 0,3, Arachne), pontinhos escuros na cor clara (purga só da troca escuro → claro, 700 → 1000), fios em logo sem secadora (retração 1,6 mm a 40 mm/s, bico 200 °C nas outras camadas, secar na mesa a 50 °C) e perfil personalizado no slot (sincronismo volta ao padrão). Valores do projeto real do dono; foto da peça pronta entra quando ele imprimir de novo. Foto do emblema não vai para a página pública (marca de terceiro).
- Próximo grande: área do super admin com analytics próprio e enxuto (plano em `docs/PLANO_ADMIN.md`).
- Depois: envio de dicas e dúvidas pelos usuários dentro da tela Dicas.
- Depois: incentivo para quem manda dica que funciona (bônus, tempo de uso ou outro prêmio; vale o primeiro que mandou a mesma dica). Regra e prêmio a definir pelo dono.

## Desconto de consumo por rolo (29/11/2026)
- Regra do dono: ao registrar uma produção (Painel, aba Produção, botão "Registrei esta produção"), o filamento gasto sai do rolo "em uso" da cor. Quando zera, o rolo vira "acabou" e o próximo da mesma cor assume (reserva primeiro, depois o mais antigo). Gasto inclui purga e torre.
- Antes de descontar, uma janela mostra quanto sai de cada rolo e quanto sobra; cor sem rolo é avisada e não desconta nada dela. Cálculo da Calculadora não guarda cor: desconta de qualquer rolo, o em uso primeiro.
- Regra pura em `src/domain/consumo.ts` (testada). `Filament.usedG` e coluna `consumido_g` (migração `20261129140000`, aplicada no makercusto-novo; teste `supabase/rls6.test.ts`). Filamentos ganhou a coluna "Restante".
- Depois: desfazer um registro de produção, histórico de produções, ajustar o consumo de um rolo à mão.
- Desfazer e ajuste manual (29/11/2026): cada produção registrada entra em "Produções registradas" (Painel, aba Produção) com botão Desfazer, que devolve os gramas e o status que o rolo tinha antes. O histórico fica só no aparelho (`makercusto:producoes`, até 20). Em Filamentos, o "Restante" é editável (corrige o rolo à mão; zero vira "acabou").
- Depois: histórico de produções na nuvem.

## Lote de 29/11/2026 (autonomia)
- Entrega até: o Painel (Produção) aceita data de entrega e converte em prazo em dias, e vice-versa (`diasAte` e `dataEmDias`, testadas).
- Lembrete de conta: ao salvar o primeiro item sem conta, o aviso de conta reabre sozinho, mesmo se foi fechado.
- Padrão de escrita: partes, cores e itens comprados ficam em "Título" ao salvar (`padronizar` em `product.ts`).
- Já estava feito e a lista de pendências estava desatualizada: escolher Parte ou Produto final ao salvar no Produto, e Estoque usando `Tabela`.
- Continua "depois": histórico de produções na nuvem.
- Roteiro de teste guiado em `docs/QA.md`.

## O que falta com clique até o campo: Calculadora e cadastros (29/11/2026)
- Cada validação do domínio devolve `Falta { campo, msg }` (`domain/faltas.ts`); as funções antigas (`validate`, `validateFilament`...) continuam devolvendo só as mensagens. Funções: `faltasCusto`, `faltasItens`, `faltasFilament`, `faltasSupply`, `faltasPrinter`, `faltasSupplier`, `faltasBrand`, `faltasColor`.
- `ListaFaltas` (em `Pendencias.tsx`) é a lista única: um botão por problema, que leva ao campo com `irParaCampo` (abre bloco recolhido, rola, pisca e seleciona). O id do campo é `prefixo-campo` (`idCampo`).
- Calculadora: o campo com problema fica em laranja na hora; a lista fica no cartão de resultado (desktop) e abaixo de "Comece aqui" (celular, onde o cartão de erro já era escondido).
- Cadastros: `useConferir` mostra laranja e lista só depois da primeira tentativa de salvar, leva ao primeiro campo e some conforme a pessoa corrige. Vale em Filamentos, Estoque, Fornecedores, Marcas, Cores e Impressoras.
- Efeito: em Estoque, quantidade e mínimo vazios agora pedem preenchimento (antes viravam 0); em Impressoras, consumo vazio também.
- Campo vazio na Calculadora diz "Preencha: Preço do filamento." em vez de "deve ser zero ou mais".
- Cadastros rápidos em janela (o "+"): `QuickForm` aceita `validar` (chaves iguais às faltas do domínio) e `QuickAdd` confere o nome. Mesmo laranja, mesma lista e mesmo salto ao campo. Filamento, impressora e item de estoque usam as faltas do domínio; fornecedor, marca e cor pedem só o nome. O Produto segue com o seu "Ver o que falta".

## Preço por rolo com validade (29/11/2026)
- O preço que vale para uma cor é o do rolo que está sendo gasto: a mesma ordem do desconto de consumo (em uso, reserva, novo; o mais antigo primeiro). Quando ele acaba, vale o do próximo. Função `roloVigente` em `domain/consumo.ts`, com testes.
- Substitui a regra "rolo mais recente por cor" (`latestRollFor` foi removida): comprar um rolo mais caro não muda o preço enquanto o rolo antigo da cor ainda tem filamento.
- Filamentos: coluna "Preço vale" (Vale agora, Vale depois, Na fila, Encerrado), por cor (`vigencias`). Na escolha de filamento (Calculadora e Produto) o rolo em vigor aparece com "· vale agora". Importar .gcode no Produto usa o rolo em vigor da cor.
- Registrar produção: se um rolo acaba, a janela e a mensagem final dizem qual rolo assume e o novo preço por kg (`trocasDePreco`), ou pedem para cadastrar a próxima compra.
- Trabalhos salvos não mudam: guardam o preço da época.
- Limite: rolo antigo que já acabou de fato mas nunca foi marcado continua "valendo agora". Corrigir pelo Status ou pelo Restante em Filamentos.

## Tab de campo em campo (29/11/2026, pedido do dono)
- Estando num campo, Tab vai ao próximo campo e Shift+Tab ao anterior, sem parar no "i", no "+" nem em outros botões do meio. Vale para o app inteiro (`src/Teclado.ts`, ligado uma vez no `App`).
- Circula dentro da janela aberta, do formulário ou da aba. Pula campos escondidos (aba fechada, "Ajustes da oficina" recolhido) e campos só de leitura (nome automático do filamento).
- Depois do último campo, o Tab segue normal e chega ao botão Salvar. Fora de um campo (num botão, no menu), o Tab é o normal, então nada fica inalcançável pelo teclado.
- Limite: o "i" e o "+" ficam fora do caminho do Tab a partir de um campo. Continuam no clique e no toque.

## Placa com vários objetos (29/11/2026)
- Caso real: `emblema-remo_adidas.gcode` (Anycubic Slicer Next, PETG, 4 cores, 3 h 50 min, 59,53 g): uma placa com 2 emblemas do Remo iguais e 1 da Adidas. Antes, o importador trazia a placa inteira como uma parte só.
- O gcode marca cada objeto. Formatos lidos: Klipper `EXCLUDE_OBJECT_START NAME=` (o deste arquivo), Orca/Prusa `; printing object`, Bambu `; start printing object, unique label id`, Marlin `M486`. Nome limpo por `nomeObjeto` (tira extensão e `_id_N_copy_N`).
- `dividirPlaca` agrupa objetos de mesmo nome (sem nome: mesmo peso por cor, até 2%). Cada grupo vira uma parte com "peças por impressão" = quantos objetos. A peça de cada cor vem do próprio objeto (exato). Tempo, torre e purga são da placa toda e são divididos pelo peso de peça de cada grupo (estimativa, avisada na tela).
- Resultado deste arquivo: Emblema Remo Base, 2 peças, cerca de 2 h 33 min, 39,51 g; Emblema Adidas Base, 1 peça, cerca de 1 h 17 min, 20,02 g.
- Ao importar: no Produto, a janela pergunta "Separar em N partes" ou "Manter a placa inteira". Na Calculadora (um resultado só), a pessoa escolhe qual objeto calcular, e a quantidade de peças já vem preenchida.
- Purga exata: quando o cabeçalho traz `; filament used [g]` por cor, a purga de cada cor = total da cor menos peça e torre (antes era estimada pela diferença total).
- Nome: prefixo de 8 letras/números do envio (ex.: `85bf55a8-`) é removido.
- Tela: "Como nomear no fatiador para importar certo" logo abaixo do botão de importar (Produto e Calculadora): nome em cada objeto, cópias com o mesmo nome, placa como "Produto - Parte", opção de identificar objetos ligada.
- Depois: dividir tempo e purga pelo que cada objeto realmente usa por camada, se precisar de mais precisão.

## Importar G-code no topo, fatiadores e atalho de ajuda (29/11/2026, pedidos do dono)
- Botão "Importar G-code" é a primeira coisa da tela: no Produto, cartão "Comece pelo arquivo do fatiador" no topo da aba Partes; na Calculadora, primeiro item de "Comece aqui". O "i" ao lado explica o que é G-code (`AJUDA.importar`) e fica dentro do próprio `ImportGcode`, igual nas duas telas.
- Fatiadores lidos: Orca e os baseados nele (Anycubic Slicer Next, Creality Print 5+, Elegoo Slicer), Bambu Studio (`; FEATURE:`, `total estimated time`, `total filament weight [g]`, T1000 ignorado), PrusaSlicer (`Wipe tower`, `filament used [g]`) e Cura/Creality Print 4 (`;TIME:` em segundos, `;Filament used:` em metros, objetos por `;MESH:`). Testes com trechos sintéticos de cada formato; arquivo real testado só do Anycubic. Os outros precisam de um arquivo real para confirmar.
- .gcode.3mf (projeto já fatiado): lido como zip no navegador (`domain/zip.ts`, sem biblioteca), uma parte por placa (`Metadata/plate_N.gcode`). O .3mf sem fatiar continua dando só o nome.
- Ajuda pelo teclado: Option+I (Mac) ou Alt+I abre e fecha o "i" do campo onde o cursor está (`Teclado.ts`).

## Teste guiado (QA) dentro do app (29/11/2026, pedido do dono)
- Tela #/qa "Teste guiado (QA)", no menu Cadastros só para quem entrou na conta. As perguntas vêm do próprio `docs/QA.md` (lido no build, `?raw`): mudou o roteiro, muda a tela. Regra pura em `domain/qa.ts` (com testes).
- Cada pergunta: "Funcionou" ou "Com problema" (toque de novo desmarca) e "Escrever observação" com "Salvar observação". No topo, "Observações gerais" e um resumo (respondidas, funcionaram, com problema, observações). Filtros: Todas, Faltam responder, Com problema ou observação.
- Com conta, vai para a tabela `qa_respostas` (migração `20261129180000_qa_respostas.sql`, aplicada em 29/11/2026 no `makercusto-novo` a pedido do dono; RLS, 4 políticas, limite de 500 por pessoa; teste `supabase/rls7.test.ts`). Cada linha guarda a seção e o texto da pergunta, para o agente ler mesmo se o roteiro mudar. Sem conta, fica só neste navegador (`makercusto:qa`) e a tela avisa que o agente não consegue ler.
- Como o agente consulta: `select secao, pergunta, status, nota, atualizado_em from qa_respostas where status = 'falhou' or nota <> '' order by atualizado_em desc` no conector do Supabase.
- Item é identificado por seção + texto da pergunta: se o texto de uma pergunta mudar no QA.md, ela aparece como nova e a resposta antiga fica guardada no banco com o texto antigo.
- Avisos do Supabase sobre `lista_espera_teto` e `rls_auto_enable` (funções antigas, SECURITY DEFINER) já existiam antes desta mudança; não foram mexidos.

## Tempo por objeto e histórico de produções na nuvem (29/11/2026)
- Placa dividida: o tempo de cada objeto agora sai do tempo de movimento dentro dele no gcode (distância ÷ velocidade), não do peso. Parede e preenchimento em velocidades diferentes contam. Torre e purga continuam pelo peso. No arquivo dos emblemas os dois jeitos quase coincidem (Remo 153 min, Adidas 77 min), o que confirma a conta. A leitura do arquivo de 20 MB leva cerca de 1 s.
- Histórico de produções na nuvem: tabela `producoes` (migração `20261129200000_producoes.sql`, aplicada em 29/11/2026 no `makercusto-novo` com autorização do dono; RLS, 4 políticas, limite de 500 por pessoa; teste em `supabase/rls7.test.ts`). `useRegistros.ts` cuida de tudo: com conta, lê e grava na nuvem; o que estava no aparelho sobe sozinho ao entrar (e sai do aparelho; se falhar no meio, só o que não subiu volta); sem conta ou sem a tabela, fica no aparelho como antes.
- O Painel mostra os 20 registros mais recentes.
- Autorização do dono (29/11/2026): durante a fase de teste, o agente pode criar, alterar e apagar tabelas e dados no `makercusto-novo`. Decisões de produto que dependem do dono continuam com ele.

## Clientes, pedidos, produtos prontos e temas novos (29/11/2026, pedido do dono)
Cobrança (provedor e preço) continua esperando decisão do dono.

- Fluxo: o cliente faz o pedido, a produção registrada no Painel desconta filamento e insumos e coloca as peças em Produtos prontos, e o pedido entregue tira de lá. Cada passo tem prévia e desfazer.
- Clientes (#/clientes, Cadastros): nome, WhatsApp/telefone, e-mail, cidade, observações. Editar no lugar. Na lista: contato, número de pedidos, quanto comprou e data do último. Botão de WhatsApp (número brasileiro ganha o 55). Não duplica mesmo nome com mesmo telefone. Só o necessário para atender e entregar, sem dado sensível.
- Pedidos (#/pedidos, menu principal):
  - Etapas: Orçamento, Confirmado, Em produção, Pronto, Entregue, Cancelado. "Avançar para..." leva à próxima; o seletor pula para qualquer uma.
  - Itens a partir de um produto salvo (preço que você cobra ou o sugerido, e custo de uma unidade vêm preenchidos) ou digitados. O custo fica gravado no pedido, com o valor da época.
  - Valores: desconto, frete (entra no total, não no lucro: é repasse) e valor já recebido (sinal). Mostra subtotal, custo, lucro, margem e a receber. "Recebi tudo" quita.
  - Topo: em aberto, a receber, atrasados (aberto com entrega vencida), para entregar em 7 dias, e o vendido e o lucro do mês (entregues).
  - Lista: abertos pela entrega mais próxima; filtros Em aberto, Atrasados, Entregues, Cancelados, Todos. WhatsApp com mensagem pronta (ex.: "seu pedido #12 está pronto").
  - Produtos prontos: ao entregar, oferece tirar do estoque o que houver com o mesmo nome (prévia do que sai e do que falta). "Devolver ao estoque" desfaz; cancelar ou excluir o pedido devolve sozinho.
  - Cliente do pedido: escolher na lista (busca enquanto digita) ou "+" com nome e telefone. Cliente apagado deixa o nome no pedido.
- Produtos prontos (#/prontos, Cadastros): separado do Estoque de insumos (renomeado no menu). Nome, quantidade, aviso de estoque baixo, custo e preço de venda (vêm do produto salvo). Topo: peças, valor parado (custo), valor se vender tudo e itens com estoque baixo.
- Registrar produção (Painel > Produção): além do filamento, tira do Estoque de insumos os itens comprados do produto (pelo mesmo nome, por peça × peças) e coloca as peças em Produtos prontos (cria o item se não existir). As duas opções têm caixa de marcar; parte vem desmarcada. Desfazer devolve os insumos e tira as peças.
- Regras puras com testes: `domain/clientes.ts`, `domain/pedidos.ts`, `domain/prontos.ts`, `previaInsumos` em `domain/supply.ts`.
- Nuvem: tabelas `clientes`, `pedidos` (itens e baixas em JSON, número único por pessoa, entrega não antes do pedido), `produtos_prontos` (nome único por pessoa) e coluna `extras` em `producoes`. Migração `20261129210000_clientes_pedidos_prontos.sql`, aplicada no `makercusto-novo` em 29/11/2026; teste `supabase/rls8.test.ts`. Sem conta, tudo fica no navegador, como o resto.
- Componentes novos reaproveitáveis: `Numeros.tsx` (faixa de números do topo, usada em QA, Pedidos e Produtos prontos); `ListaItens` ganhou `acoes` (Editar, WhatsApp); `Combo` ganhou `missing` (laranja).
- Menu no celular: com "Pedidos" no topo, o menu ficou mais junto em telas pequenas, e "Cadastros" abre para a esquerda (cabe em 360 px).
- Temas novos: Suave (tons quentes, menos brilho) e Alto contraste (preto no branco, bordas de 2 px, foco grosso com amarelo, links sublinhados). Valem para todas as telas e ficam na conta.
- Depois: lembrete de pedido atrasado, recibo/orçamento para enviar ao cliente, relatório de vendas por período e por cliente, e a cobrança.

## Canais de venda (plano, 29/11/2026)
- Plano em `docs/PLANO_CANAIS.md`, aguardando aprovação do dono: venda direta, marketplaces (Mercado Livre, Shopee, TikTok Shop) e loja física (revenda e consignação). Fases: 1) canais e lucro real no pedido; 2) preço por canal e alerta de degrau; 3) consignação com acerto; 4) importar planilhas dos marketplaces.
- Fora por decisão técnica: integração com as APIs dos marketplaces e atualização automática das taxas.

## Canais de venda: fases 1 e 2 (29/11/2026)
Respostas do dono: 3 tipos de canal com a rede social só como origem; sem integração com APIs dos marketplaces; ordem 1, 2, 3; imposto MEI como padrão e ME (Simples) como opção.

- Tela "Canais de venda" (#/canais, Cadastros) com 3 abas:
  - Onde vender: para um produto salvo (ou custo digitado), o preço de cada canal para a mesma margem, as taxas nesse preço, quanto você recebe, o mínimo sem prejuízo e, se digitar um preço, o lucro em cada canal e o aviso de zona morta. Avisa o canal com menor preço e o que dá mais lucro no preço testado.
  - Meus canais: regra de taxa por faixa de preço do item (comissão %, tarifa por item, frete que você paga), programa de frete (% com teto), taxa do pagamento, data de conferência (aviso depois de 90 dias) e zonas mortas calculadas. "Adicionar os sugeridos" traz Venda direta, Mercado Livre, Shopee, TikTok Shop e Loja em consignação com as regras de 29/11/2026. Sem canais salvos, os pedidos usam os sugeridos.
  - Imposto: MEI (padrão; nada por venda, o DAS é custo fixo do mês) ou ME no Simples (percentual sobre a venda). Fica no aparelho e na conta.
- Pedido: canal e, na venda direta, origem (WhatsApp, Instagram, Facebook, YouTube, TikTok, Indicação, Feira ou evento, Outro). Taxas do canal e imposto são calculados por item e gravados no pedido (valores da época); saem do lucro. Escolher um produto salvo num marketplace já traz o preço que mantém a margem do produto naquele canal; trocar o canal recalcula esses preços. Lista: "Por canal neste mês" (pedidos, vendido, taxas e lucro).
- Regras puras em `domain/canais.ts` (`taxaItem`, `recebeItem`, `precoParaMargem`, `zonasMortas`), com testes que conferem os exemplos do plano. Tarifa fixa nunca passa de metade do preço do item.
- Zona morta da Shopee de R$ 200: vai até R$ 206,95 (em R$ 206,96 já empata, conta em centavos).
- Nuvem: tabela `canais` (regra em JSON), colunas de canal, origem e taxas em `pedidos`, `imposto` em `preferencias`. Migração `20261129230000_canais.sql`, aplicada no `makercusto-novo`; teste em `supabase/rls8.test.ts`.
- Pedidos antigos, sem canal, continuam válidos (sem canal e sem taxas).

## Canais de venda: fase 3, consignação (29/11/2026)
- Tela "Consignação" (#/consignacao, Cadastros; link também na tela de Pedidos). Cada loja parceira é um canal do tipo Loja física, com a comissão dela (sem cadastro novo de loja). O "+" da remessa cria a loja com nome e comissão.
- Remessa: loja, dia em que deixou, acerto combinado (padrão: 30 dias depois) e peças escolhidas de Produtos prontos (não deixa sair mais do que há). As peças saem do estoque de prontos e continuam suas até o acerto.
- Acerto: para cada peça, vendidas e devolvidas. Mostra vendas, comissão da loja, quanto você recebe, o que volta e o que fica. Devolvidas voltam a Produtos prontos; o que foi vendido vira um pedido entregue no canal da loja, com a comissão como taxa (entra no "Por canal neste mês"). Se sobrou peça, marca o próximo acerto; se não, encerra.
- Avisos: acerto vencido (cartão em vermelho e número no topo) e peça parada há mais de 60 dias. Excluir uma remessa devolve ao estoque o que ainda estava na loja.
- Regras puras em `domain/consignacao.ts` (com testes). Nuvem: tabela `consignacoes` (itens e acertos em JSON, número único por pessoa, acerto não antes da entrega). Migração `20261129240000_consignacoes.sql`, aplicada no `makercusto-novo`; teste em `supabase/rls8.test.ts`.
- Correção geral em `useList` (sem conta): várias gravações seguidas na mesma lista usavam a lista antiga e só a última ficava (ex.: adicionar os 5 canais sugeridos de uma vez). Agora usam sempre a lista mais recente. Vale para todas as telas.
- Canal novo quando ainda não há canais salvos grava os sugeridos antes, para eles não sumirem dos pedidos.

## Sem conta é só a calculadora (29/11/2026, decisão do dono)
- Sem conta: calculadora básica e avançada para um cálculo rápido; não salva, não importa G-code, sem rolos e impressoras cadastrados. Dicas continuam abertas. O resto (Produto, Pedidos, Painel, Canais, Consignação, Cadastros, Início, QA) mostra a tela bloqueada: o que a área faz, um exemplo fixo (nunca os dados da pessoa) e o botão de entrar (`SemConta.tsx`, `TelaBloqueada`, `ChamadaConta`).
- Enquanto o login carrega, a tela bloqueada espera ("Carregando...") para não piscar para quem já está logado.
- Com conta, tudo liberado até os planos serem aprovados. Plano de planos e cobrança em `docs/PLANO_COBRANCA.md` (aguarda decisões).
- Textos da página inicial, do aviso de conta e dos planos atualizados: Sem conta, Conta grátis e Planos pagos (em breve).
- Checagem visual: gerar o build sem login (`VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run build`); o fluxo sem conta é simulado com `makercusto:simular-sem-conta` (só vale quando o app não tem login configurado, então só restringe, nunca libera).
- Depois (fim da lista): catálogo de STL público e premium, ranking e créditos por publicar que viram desconto no plano Pro.

## Plano "compartilhado" esclarecido (29/11/2026)
- Compartilhado = os produtos salvos (cálculo técnico e STL) entram numa biblioteca da comunidade, e outros podem usar a receita como base. Não envolve dados pessoais, clientes nem pedidos. Full = tudo privado, salvo o que a pessoa publicar.
- Proposta do agente (aguarda o dono, em `docs/PLANO_COBRANCA.md`, seção 4): compartilhar só a parte técnica (gramas por cor, tempo, partes, impressora, STL), nunca preços, margem e fornecedores; apelido do autor; licença do STL e denúncia; poucas vagas privadas; nome "Comunidade".
- 29/11/2026: dono aprovou a ficha técnica como o que se compartilha (sem preços), com foto do produto para reconhecer que é o mesmo. Exemplo que motivou: as canecas que muita gente vende.

## Planos Grátis, Comunidade e Pro (29/11/2026, aprovado pelo dono)
- Regra única em `domain/planos.ts`: Grátis (calculadora, 10 produtos, 5 rolos, 1 impressora, 1 produto com partes, Painel só Resumo); Comunidade (G-code, partes, estoque, produtos prontos, painel completo, canais); Pro (tudo, mais pedidos, clientes e consignação).
- O banco confere tudo (gatilhos em `20261130100000_planos.sql`, aplicada no `makercusto-novo`; teste em `supabase/rls9.test.ts`). A pessoa só lê a própria assinatura; plano só muda pelo servidor.
- Conta nova ganha 14 dias de Pro (`minha_assinatura()`). Depois, sem assinatura paga, vira Grátis. Os dados continuam guardados; só ficam travados.
- Conta do dono gravada como Pro sem validade.
- Tela Planos (#/planos, menu da conta) e aviso de dias de teste no topo. Assinar: "em breve" até a cobrança abrir.
- Simulação na checagem visual: `makercusto:simular-plano` = gratis ou comunidade (só sem login configurado).
- Depois: 3 vagas privadas do Comunidade junto com a biblioteca de fichas técnicas; cobrança (provedor e preço com o dono).

## Base da cobrança sem provedor (29/11/2026)
- O dono aprovou o fluxo (assinar na página do provedor, renovação automática no cartão e Pix Automático, cobrança por e-mail no Pix e boleto, avisos no app, tolerância, cancelar até o fim do período). A conta no Asaas fica para quando ele puder.
- Pronto e testado: tolerância de 5 dias no banco (hipótese), situação e forma de pagamento, avisos do topo, "Minha assinatura" e a função `asaas-webhook` (não publicada). Detalhes e passos para ligar em `docs/PLANO_COBRANCA.md`, seção 7.
- Migração `20261130110000_cobranca.sql` aplicada no `makercusto-novo` (30/11/2026, já sem boleto). Conta do dono segue Pro.
- Decisões do dono (29/11/2026, noite): cartão, Pix Automático e Pix comum, sem boleto; plano anual com 12 meses pelo preço de 10; tolerância de 5 dias aprovada; nota fiscal automática aprovada.
- Simulação na checagem visual: `makercusto:simular-cobranca` = teste, vence, atrasada ou cancelada.

## Teste de 7 dias no Comunidade e preços (30/11/2026, decisão do dono)
- Conta nova ganha 7 dias do Comunidade (antes: 14 dias de Pro). Pedidos, clientes e consignação só com o Pro pago. Motivo: quem quiser copiar o sistema tem que pagar.
- Sem boleto pelo mesmo motivo (levaria dias para compensar com o acesso liberado).
- Preços: Comunidade R$ 14,90/mês ou R$ 149,00/ano; Pro R$ 29,90/mês ou R$ 299,00/ano. Aparecem na tela Planos.
- Migração `20261130120000_teste_comunidade.sql` aplicada no `makercusto-novo`; contas em teste passam a ter o Comunidade. Conta do dono segue Pro.

## Fundadores do Pro (30/11/2026, decisão do dono)
- 100 vagas. Fundador paga R$ 19,90/mês ou R$ 199,00/ano no Pro para sempre, enquanto mantiver a assinatura, e tem o selo "Fundador" (menu da conta e tela Planos). Quem cancela ou pede estorno perde a vaga.
- Entra quem pagar o Pro enquanto houver vaga, e também quem estiver na lista de espera. A lista tem a vez: quando abre vaga, vai para o próximo da lista (por ordem de chegada); quem não está na lista só pega vaga se sobrar depois de todos da lista.
- Vaga de quem cancela volta para a lista até `reabrir_ate` (definir no lançamento: 1 ano). Depois disso, a vaga não reabre.
- Campanhas (Black Friday, oferta relâmpago): aumentar `vagas` em `fundadores_config` (só pelo banco, pelo dono).
- Banco: `20261130130000_fundadores.sql` (aplicada), teste em `supabase/rls11.test.ts`. A vaga é marcada no aviso de pagamento do Pro. Assinar pelo preço de fundador entra junto com o botão Assinar (cobrança).
- Simulação na checagem visual: `makercusto:simular-fundador` = livre, lista ou fundador.

## Teste guiado só do dono (30/11/2026)
- Tela e menu "Teste guiado (QA)" só para a conta do dono (jeffersonfukner@gmail.com, assinatura com origem `dono`). O banco também barra: `20261130140000_qa_dono.sql` (aplicada), função `sou_dono()`.

## Ações com ícone (30/11/2026, pedido do dono)
- Regra: ação principal com texto (Salvar, Avançar, Fazer acerto, Novo pedido); ações de linha só com ícone, 36 px (40 px no toque), sem borda até passar o mouse, com o nome no leitor de tela e ao passar o mouse.
- Ícones padrão: lápis = editar, lixeira = excluir (sempre pede confirmação), seta saindo = abrir, dois quadrados = duplicar ou clonar, + e − = colocar e tirar 1 (+10 em texto curto), balão = WhatsApp, seta voltando = desfazer ou devolver, caixa = tirar do estoque de prontos, nota = recebi tudo.
- Botões de confirmar e cancelar dentro das janelas continuam com texto.

## Ajustes do QA de 30/11/2026
- Avançado com destaque: etiqueta "lucro real" no botão Avançado, quadro "No Avançado você vê também" no Básico e etiqueta "Avançado" em Venda e Para onde vai o custo.
- Sem conta, Produto mostra produtos salvos de exemplo. Todo exemplo diz que é só demonstração, com dados fictícios.
- Cálculo em andamento guardado no aparelho (`makercusto:rascunho-calculadora`): não se perde ao entrar com Google nem ao recarregar.
- Enquanto o login confere a sessão, não aparece o aviso de "entre na conta" nem a apresentação (não pisca mais).
- Menu da conta mostra o nome e a foto do Google, com o e-mail embaixo.

## Visual 2 aprovado (30/11/2026)
- Referências pesquisadas: Craftybase (menu lateral), Kyte (barra embaixo), PrintMate (acabamento limpo) e Bambu Handy (escuro). Proposta no quadro de design "MakerCusto: novo visual (proposta)"; o dono aprovou ("coisa mais linda").
- Celular (até 899 px): cabeçalho fino em cima (marca, tema, conta) e barra fixa embaixo com Calcular, Produto, Pedidos, Painel e Mais (Mais abre Dicas, cadastros, Início e QA).
- Computador e iPad deitado (900 px ou mais): menu lateral fixo com ícones; Cadastros abre a lista ali mesmo; tema e conta no pé do menu.
- Acabamento: Inter no texto, Space Grotesk em títulos e números, cantos de 18 px, sombra leve, campos e botões com 44 px ou mais, espaço entre os cartões.
- Tema novo "Oficina (escuro)": grafite com verde-água e dourado. O banco aceita o tema na conta (`20261130150000_tema_oficina.sql`, aplicada).
- Tema de quem ainda não escolheu passou a ser o Minimalista (verde), que é o do quadro aprovado.
- Tudo num bloco "Visual 2" no fim de `styles.css`, só com as variáveis de cor: vale para os 6 temas.

## Telas do quadro no app (30/11/2026)
- Painel abre na aba Geral: 4 números do mês (vendido, lucro sem taxas, a receber com atrasados, lucro por hora de máquina), Margem dos produtos (barras) e Rolos em uso (quanto resta, aviso de rolo acabando). Botões no topo: Registrar produção e Novo pedido. Regras em `domain/visaoGeral.ts` (com testes); tela em `VisaoGeral.tsx`. Sem o plano Pro, os números de venda mostram onde liberar.
- Explicações saem da tela e vão para o "i" ao lado do título (`Cabecalho` com `ajuda`). Vale para todas as telas.
- Pedidos: cartão como no quadro (número e cliente, etiqueta da etapa, uma linha com itens, canal e entrega, total, falta e lucro, uma ação em texto e o resto em ícones). A etapa se troca no Editar. O resumo do mês fica numa linha que abre o "por canal".
- Calculadora: resultado com a linha de lucro e tempo; Importar G-code como botão grande tracejado; quadro do Avançado curto, depois do formulário.
- Menu lateral com Canais e Planos à mostra e o nome e o plano no pé.

## Só claro e escuro (30/11/2026, decisão do dono)
- O seletor de temas virou um botão só (lua: vai para o escuro; sol: volta para o claro). Escuro = Oficina. Claro = o próprio Oficina com cores claras: mesma estrutura, mesmo verde-água (um pouco mais escuro para ler no branco), resultado em cartão claro com borda.
- Temas Neon, Corporativo, Suave e Alto contraste removidos do app e do CSS. Quem tinha um deles guardado volta para o claro.

## Nome e logo (30/11/2026)
- Nome MakerCusto mantido. Checado em 30/11/2026: makercusto.com.br livre no Registro.br e nenhum app ou empresa com o nome encontrado na web. Falta (dono): registrar o domínio, consultar a marca no INPI (classes 9 e 42) e conferir o @ nas redes.
- Logo: os conceitos de hexágono e cubo com M foram descartados por parecerem genéricos. Depois de várias rodadas no quadro de design, o dono escolheu (30/11/2026) a versão "justa 1B".
- Slogan guardado: "Saiba o seu custo real. Precifique com confiança."

## Logo aprovado (30/11/2026)
- "maker" em cima (Poppins 500, minúsculas, mesmo comprimento do retângulo, k na altura das outras letras) com uma linha verde em cima; "custo" embaixo (Poppins 700, branco) num retângulo verde de cantos quase retos, justo, com o t e seu tracinho.
- Ícone: a mesma ideia em pequeno, linha do comprimento do retângulo, "m" e o "c" no retângulo.
- No app: `src/Logo.tsx` (`Logo` e `IconeMarca`, cores pelo tema), logo completo no menu lateral e ícone no cabeçalho do celular; aba do navegador (`public/favicon.svg`), ícone do celular (`public/apple-touch-icon.png`) e arquivos para uso em `public/marca/`.
- Letras em curvas (não dependem de fonte instalada). Poppins é licença OFL. Como gerar de novo: `scripts/logo.py`.
- Variação com contorno (a "2" do quadro) guardada como opção para chaveiro e etiqueta de produto; falta o dono confirmar.

## Produto no padrão novo (30/11/2026)
- Cabeçalho com o "i" e o botão Novo produto em destaque (saiu de dentro da lista). Explicações da tela foram para o "i".
- Resultado como na Calculadora: custo, preço sugerido e a linha de lucro e horas de impressão. Sem resultado ainda, o cartão "Falta pouco para ver o custo" com o botão Ver o que falta (no celular avisa a barra de baixo).
- Aba Partes começa direto no botão grande de Importar G-code.

## Cadastros completos (01/12/2026)
- Clientes, fornecedores e lojas ganharam endereço completo (CEP, rua, número, complemento, bairro, cidade, UF) e CPF ou CNPJ. Tudo opcional, mas conferido: CEP com 8 números, dígitos do CPF/CNPJ, telefone e e-mail.
- CPF ou CNPJ nos três: o app reconhece pela quantidade de números e mostra "Pessoa física" ou "Pessoa jurídica" (fornecedor e loja também podem ser pessoa física).
- CEP preenche rua, bairro, cidade e UF pelo ViaCEP (grátis, sem chave) e leva ao número. Sem conexão ou CEP inexistente: preenche à mão.
- Cadastro completo só na área de Cadastros (Clientes, Fornecedores, Canais de venda com tipo Loja física). No "+" das outras telas continua só o essencial.
- Fornecedor agora pode ser editado. O antigo "Contato" (texto livre) virou o Responsável.
- Nuvem: `clientes.endereco` e `clientes.documento`, `fornecedores.dados`, `canais.dados` (JSON com formato e tamanho conferidos). Migração 20261201100000.
- Depois: cadastro único de pessoas e empresas (a mesma pessoa como cliente e fornecedor). Mexe em pedidos, filamentos, estoque e consignação; fica para quando houver necessidade real.

## Prioridades (01/12/2026, decisão do dono)
- Biblioteca de fichas pausada (plano em PLANO_BIBLIOTECA.md, com 7 decisões em aberto).
- Agora: validar Calculadora e cadastros (teste guiado) e planejar o controle financeiro.

## Controle financeiro (01/12/2026, onboarding com o dono)
- Fase 1 pronta, plano Pro. Resultado do mês em dinheiro real, despesa no mês do pagamento, contas fixas com "Paguei", categorias sugeridas e editáveis, retirada separada. Detalhes e hipóteses em PLANO_FINANCEIRO.md.
- Padrão novo: `paraCentavos` e `centavosTexto` em format.ts para campos em reais. As telas antigas ainda têm a própria cópia (Pedidos, Canais, Consignação, Impressoras): unificar quando mexer nelas.

## Correção do menu lateral (01/12/2026)
- Com Cadastros aberto em tela baixa, os itens do menu pulavam para o lado da logo e ficavam cortados. Causa: regra antiga do cabeçalho (`flex-wrap: wrap`) valendo também no menu lateral. Agora a coluna não quebra e o menu rola. Conferido em 1024x600, 1280x700 e 1366x640.

## Trabalho direto na main (01/12/2026, decisão do dono)
- Enquanto o app está em testes (ninguém usa ainda), tudo vai direto para a `main`, para o dono mandar sempre o mesmo link para quem testa. A `feat/novo-makercusto` foi levada inteira para a `main` e fica só como histórico.
- No lançamento, a `main` volta a ser protegida: mudanças em branch separada, entrando só correções e novidades liberadas.

## Acabamento compacto (01/12/2026, pedido do dono)
- Cantos menos arredondados em todo o app: cartões 10 px, campos e botões 8 px. Abas (estilo pasta de arquivo) não mudam.
- Respiro de 12 px entre blocos empilhados que ficavam grudados (resumo e abas, cartão e cartão). Grades e formulários continuam com o próprio espaço.
- Botão de salvar dos formulários mais baixo e sem sobra de espaço embaixo.
- Em espera (o dono vai ver o resultado antes): trocar a borda dos cartões por linhas separando as seções, como a linha das abas, mantendo a cor de fundo.
- Barra de resumo do Produto ("Faltam X itens para salvar") fica sempre fixa embaixo: no computador, da borda do menu até a direita; no celular, logo acima da barra de botões. O conteúdo ganhou espaço embaixo para não ficar escondido.
- Abas ligadas ao conteúdo: o primeiro cartão abaixo das abas encosta na linha delas, sem a borda de cima, e a aba ativa "abre" para dentro dele (pasta de arquivo). Vale para todas as telas com abas.
- Respiro também em Planos (plano atual, os 3 planos, Fundadores e a tabela).
- Layout em teste "linhas": botão ao lado do claro/escuro (só neste aparelho). Cartões sem borda, separados por uma linha, mesma cor de fundo. O dono vai comparar e decidir qual fica.

## Layout "linhas" aprovado (01/12/2026, decisão do dono)
- É o único layout do app; o botão de teste saiu. Página contínua: cartões sem borda e sem espaço escuro entre eles, seções separadas por uma linha fina embaixo e colunas por uma linha fina vertical (ex.: Cliente e datas | Valores no Novo pedido). Colunas da mesma linha ficam com a mesma altura.
- As abas encostam no conteúdo de baixo em todas as telas (inclusive Produto e Pedidos). Campos, quadros com título na linha e o plano atual em Planos continuam com borda.
- Padrão linhas também em: lista de produtos salvos (linha fina entre os itens, sem caixa), resultado da Calculadora e do Produto (sem borda e sem cantos, linha embaixo) e filtro de Pedidos (faixa encostada nas abas, com linha embaixo).

## Sócios no Financeiro (01/12/2026, aprovado pelo dono)
- Para o caso de sociedade (ex.: um sócio trabalha, outro investe). Regras em docs/PLANO_FINANCEIRO.md e src/domain/socios.ts. Banco: tabela `socios` e campos `socio_id`, `devolver`, `vence` em `lancamentos` (migração 20261202010000, aplicada).

## Demonstração (01/12/2026, pedido do dono)
- Link: `#/demo` (ex.: makercusto-preview.pages.dev/#/demo). Também em "veja a demonstração" no aviso de quem está sem conta e em "Ver a demonstração" nas telas bloqueadas.
- Roda só no navegador, nesta aba: sem nuvem e sem login, com todos os recursos do Pro. Os dados ficam na memória (src/armazem.ts) e começam com a oficina de exemplo (src/demo.ts); ao recarregar, voltam ao exemplo. Nunca toca nos dados reais do aparelho nem do banco. Custo zero.
- O exemplo (2 sócios, rolos, produtos, clientes, pedidos em todas as etapas, produções, despesas, aportes) fica sempre no mês atual. demo.test.ts confere que todo dado passa na leitura do app.

## Botões e listas (02/12/2026, escolha do dono: opção A)
- Botões "retângulo firme": cantos de 4 px e borda fina. Principal cheio; secundário só com borda; excluir com borda e texto vermelhos; botões de ícone com borda discreta. Abas, Básico/Avançado e o "i" de ajuda não mudam.
- Listas e tabelas com fundo intercalado (uma linha normal, a seguinte um pouco mais clara: variável --zebra nos dois temas). O item escolhido continua em destaque.

## Retorno do uso real (02/12/2026)
- Pedido: item digitado (sem produto salvo) não cria produto; fica só no pedido. Sem custo, aparece aviso de que o lucro vai parecer maior.
- Pedido: "Quem paga o frete?". Grátis para o cliente: sai do total e do lucro e entra no Financeiro como "Frete grátis (pedidos)".
- Pedido em moeda estrangeira (dólar, euro): guarda valor combinado e cotação estimada; preços dos itens seguem em reais (estimados). Ao converter, o "valor final em reais" vira o total e a diferença do câmbio entra no lucro.
- Endereço com País: fora do Brasil, linhas de endereço, cidade, estado/região e código postal livres (sem CEP/UF).
- Compras: "Onde comprou" (marketplaces prontos + fornecedores da pessoa) e, em marketplace, a loja (vendedor). Marca e cor com as listas prontas; o que for digitado de novo entra nas listas da pessoa ao salvar (fornecedor, marca, cor). As listas prontas do app não mudam.
- Depois: copiar um item da lista pronta para criar uma variação própria.
- 02/12/2026: datas em todo o app num campo DD/MM/AAAA com botão de calendário (`DateParts`): mês e ano em listas, setas, dias da semana, "Hoje" e, se opcional, "Limpar". Aceita digitar. No celular o calendário abre fixo embaixo. Nenhum calendário do navegador.
- Compras: insumo com "unidades em cada" (kit de 10 copos: entra 10 no estoque com o custo de cada); "total pago com juros" no parcelado (a diferença vira "Juros e tarifas" nas parcelas, sem perder centavo); salvar pede confirmação com o resumo e mostra o resultado (verde salvo, vermelho erro). Aviso de sucesso em verde em todo o app.
- Padrão de escrita: medida com número e unidade fica em minúsculas (500ml, 1,75mm, 1kg).
- Causa da compra que não salvou em 02/12: navegador com a versão anterior (sem "onde comprou") e o banco já atualizado. Depois do deploy, não se repete.
- 02/12/2026: "Onde comprou" em dois passos: tipo (Marketplace, Loja física, Loja online fora de marketplace, Direto com o vendedor) e o nome (marketplace da lista, loja ou vendedor). Em marketplace, a loja do vendedor. Link da compra (opcional) na mesma seção, clicável na lista de compras.
- 02/12/2026: produto é ligado pelo nome (mesmo nome = mesmo produto, com versões). Não exclui a última versão de um produto usado em pedido, produto pronto ou consignação (src/domain/vinculos.ts). Nome digitado num pedido sem produto salvo aparece em Produto > "Dos pedidos, ainda sem custo", com "Calcular custo", que abre a Calculadora com o mesmo nome (não duplica).
- Pedido #1 (Ricardo) acertado no banco com os dados reais informados pelo dono: US$ 216 combinados, US$ 108 recebidos = R$ 590 (cotação 5,463), preço estimado R$ 90,77 por peça. O custo (R$ 15,00) segue o que ele digitou.
- 02/12/2026: Contas e cartões (aprovado pelo dono, Financeiro > Bancos e cartões; regras em src/domain/contasFin.ts; tabela `contas_fin`, limite 30, plano Pro). Conta: banco, dono (empresa ou sócio), saldo num dia; o saldo de hoje soma recebimentos de pedidos ("Recebido na conta"), aportes em dinheiro e tira despesas, devoluções, contas fixas e faturas pagas por ela. Conferência com o saldo do banco mostra a diferença. Cartão: banco, bandeira, só os 4 últimos números, dono, dias de fechamento e vencimento. "Pago com" na compra: cartão vira crédito, marca o sócio dono e calcula o vencimento da fatura; parcelas do cartão da empresa viram uma fatura por vencimento em Contas, com "Paguei a fatura" escolhendo a conta. Conta ou cartão já usado não se exclui, só desativa.
- Depois: importar extrato do banco (OFX/CSV) para conferir automático; levar para a nuvem as contas e cartões guardados só no aparelho mantendo os vínculos.
- 02/12/2026: padrão de listas que crescem (src/Repetir.tsx), pedido do dono ("app premium, não rústico"): cada item é um bloco com o título e a lixeira no topo; "+ Adicionar ..." é uma faixa tracejada no fim. Vale para itens comprados (Calculadora e Produto), itens da compra e do pedido, peças da consignação, faixas do canal, cores e partes do produto.
- 02/12/2026: Calculadora: Básico/Avançado viraram abas no mesmo padrão do Financeiro (componente Abas). "Tipo" (Parte ou Produto final) é um seletor de dois botões da altura de um campo, com a explicação no "i"; nome e tipo lado a lado com a mesma largura. Salvar no fim do cálculo é um botão de largura toda. "Ajustes da oficina" tem o visual de cartão, com "i" e seta, sem texto solto.
- 02/12/2026: Calculadora, início: nome do trabalho numa linha só (nomes longos); embaixo, Tipo e "Arquivo do fatiador (opcional)" lado a lado, cada um com etiqueta e "i". O botão diz só "Importar G-code" (o texto de apoio foi para o "i"). Mesmo botão no Produto.
- 02/12/2026: Calculadora > Avançado > Material (src/MaterialCalc.tsx), pedido do dono: "Total do lote" ou "Por cor", sempre com peça, purga e torre em gramas; o app soma, mostra o total gasto e quanto foi desperdício (%), e no resultado "Purga e torre" aparece separado. Por cor: nome, preço digitado ou do cadastro, e os 3 pesos. O G-code preenche as cores sozinho. O Básico fica com o peso total e o preço médio. Salvo com cores, volta para a Calculadora com as cores (as linhas ficam guardadas para as análises/BI). A lista de filamento/impressora diz "Escolher da lista (opcional)": o preço continua digitável no campo.
- Depois (BI): comparar placas (mais peças por placa = mais purga, menos tempo por peça) usando peça, purga, torre e tempo guardados em cada cálculo.
- 02/12/2026: Itens comprados (Calculadora Básico e Avançado, e Produto) no jeito "caixa de loja", referência do dono: em cima item (busca no estoque e nas partes salvas, ou nome livre), preço, quantidade e "+"; embaixo a lista com quantidade × preço, total da linha, editar e remover, e o total dos itens. Enter adiciona.
- Próximo: o mesmo jeito "caixa de loja" nos itens da Nova compra (Financeiro > Compras), para lançar uma nota com vários itens.
- 02/12/2026: Material do Avançado no mesmo jeito "caixa de loja" dos Itens comprados: busca de filamento primeiro (rolos cadastrados ou "Média PLA/PETG..." com a média do que foi comprado; ou cor e preço digitados), depois Peça, Purga, Torre (campos curtos) e Preço numa linha só; por cor, "+" joga na lista. No celular, a busca fica em cima e os números embaixo. Itens comprados: sem o texto "Parte salva..." na lista. Ajustes da oficina: faixa verde clara (escura no tema Oficina) e, aberta, vira aba grudada no conteúdo.
- 02/12/2026: Calculadora: "Seu tempo e riscos" ocupa a largura toda com os 3 campos numa linha (Básico e Avançado), para não sobrar buraco ao lado de Impressão e Impressora.
- 02/12/2026: Campo de cor padrão (src/CampoCor.tsx), pedido do dono: todo campo de cor usa a lista pronta (catálogo, não se altera) + as cores da pessoa, com "+ Cadastrar" para criar na hora. Vale em Filamentos, Produto (cores da parte), itens da Nova compra e Material do Avançado (onde a lista também traz os filamentos e as médias no topo).
- 02/12/2026: Correção: as janelas (cadastro rápido) agora abrem fora do formulário da tela. Antes, salvar uma cor ou item de estoque aberto de dentro da Calculadora recarregava a página.
- 03/12/2026: Auditoria de padrões (pedido do dono). Listas padrão viraram um componente só, `CampoLista` (cor, tipo de filamento, marca, fornecedor): lista pronta + a da pessoa (uma tabela por lista) e "+ Cadastrar". Tipo de filamento ganhou tabela `materiais` e cadastro em Cadastros > Cores e tipos; a compra cadastra sozinha um tipo novo digitado. Aplicado em Filamentos, Nova compra, Estoque, cadastro rápido de filamento, Produto e Calculadora. Datas: todas já usam o calendário padrão. Checklist de todo formulário novo em docs/PADROES.md e regra 10 no AGENTS.md; `src/padroes.test.ts` acusa campo fora do padrão (data solta, select de material, combo de cor/marca sem a lista padrão).
- Depois: categoria do Estoque e dos itens de compra como lista padrão com "+"; nome do insumo na compra com "+".
- 03/12/2026: Nova compra no jeito "caixa de loja" (src/ItensCompra.tsx), pedido do dono para lançar uma nota com vários itens: em cima, Tipo (Filamento, Insumo, Outro) e os campos do item (material, cor e marca pelas listas padrão; rolos, peso, preço e link numa linha) com "Adicionar à compra" (Enter também); embaixo, a lista com descrição, quantidade × preço, total, editar, remover e total dos itens. O item novo passa pelas mesmas regras da compra antes de entrar.
- 03/12/2026: Comprovantes de pagamento (proposta aceita na ideia, aguardando "pode fazer"): ler o comprovante no aparelho (texto do PDF ou OCR grátis no navegador), mostrar para conferir, guardar só os dados (valor, data, tipo, origem, destino, ID da transação) e descartar o arquivo. Dois usos: (1) na compra/lançamento, marca como pago e liga à conta do banco; (2) comprovante solto vai para "Comprovantes a identificar", com sugestão de vínculo por valor e data. ID da transação bloqueia duplicado.
- Depois: leitura por IA (comprovante, nota fiscal) como créditos de IA: o plano Pro inclui uma quantidade por mês e o cliente compra mais se quiser. Guardar o arquivo (comprimido) também pode ser recurso pago.
- 03/12/2026: Seção em edição em destaque: o cartão onde está o cursor escurece um pouco (tema claro) ou clareia (tema escuro), com um fio verde à esquerda. Sem animação para quem pede menos movimento.
- 03/12/2026: docs/MARKETING.md criado: lista viva dos diferenciais para landing page, tutorial e vídeo (regra 11 do AGENTS.md).
- 03/12/2026: Checagem visual automática atualizada para as telas novas e passando (63 capturas). Ela usa o build sem login: `VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run build`.
- 03/12/2026: Cabeçalho do topo (pedido do dono): calculadora rápida flutuante (contas com vírgula, %, parênteses; guarda a conta e as últimas 20 no aparelho; "Usar no campo" leva o resultado ao campo que estava em foco), botão de tema e a bolinha do perfil, que abre "Meu perfil" (#/perfil: nome, e-mail, plano, tema, tela inicial e Sair). No computador o menu lateral fica com os itens e o Sair embaixo; no celular as ferramentas ficam na barra de cima e o Sair no perfil. Senha: a entrada é pela conta Google, então não há senha no app; se um dia houver entrada por e-mail e senha, a troca de senha (digitada 2 vezes) entra no perfil.
- 03/12/2026: Importar nota fiscal na Nova compra (aprovado: "pode fazer"). PDF do DANFE (pdf.js, no aparelho) ou XML da NF-e: loja (emitente), data, frete, marketplace (Mercado Livre pela EBAZAR ou nº do pedido) e itens; filamento com material, cor e peso pela descrição/código e listas padrão; impressora/equipamento vira "Outro" em Equipamentos; o resto, insumo. Várias notas viram uma fila: salvou uma, a próxima entra. Item incompleto (ex.: nota sem a cor) já abre para completar. O arquivo não é guardado: só a chave de 44 números (`compras.chave_nf`, única por conta), que bloqueia nota repetida.
- 03/12/2026: Lançadas pela importação, a pedido do dono, as 4 notas do Jean (Mercado Livre): 10 rolos PLA/PLA+ (R$ 943,84, a devolver ao Jean) e a Kobra X nova (R$ 3.130,00, investimento do Jean) + impressora "Kobra X 2" em Impressoras. Pagamento lançado como cartão de crédito 1x com vencimento na data da compra (faltava o nº de parcelas da impressora). 2 rolos PLA+ da PGHB com cor "A Definir" (a nota não diz). Eram 15 rolos: faltam notas.
- 03/12/2026: Comprovantes de pagamento (Financeiro > Lançamentos, plano Pro). PDF pelo texto; foto pela leitura de texto (OCR, tesseract.js) no navegador, sem custo (baixa o leitor da internet na primeira vez). Guarda só valor, data e hora, tipo, destino, origem, banco e ID da transação (tabela `comprovantes`; ID único por conta bloqueia repetido); o arquivo é descartado. A conta de origem é ligada sozinha pelo banco (ex.: "NU PAGAMENTOS" = Nubank). Fila "A identificar" com sugestões (mesmo valor, até 10 dias; a pagar primeiro): ligar marca a parcela/conta como paga na data do comprovante, ou "Lançar como despesa".
- Depois: anexar o comprovante direto na Nova compra (hoje se liga pela fila, ao lançamento da compra); créditos de IA para ler notas e comprovantes difíceis.

## Pontas combinadas (03/12/2026)
- Categoria do estoque, categoria de despesa (lançamentos, contas fixas e itens "Outro" da compra) e nome do insumo na compra viraram listas padrão (`CampoLista`) com "+". Sem tabela nova: a lista da pessoa vem do que ela já salvou; o "+" guarda o nome até salvar.
- Categorias sugeridas do estoque (hipótese, a pessoa cria as dela): Argolas e chaveiros, Ímãs, Iluminação (LED), Canecas e copos, Parafusos e fixação, Embalagem, Etiquetas e adesivos, Outros.
- Nova compra à vista: "Anexar comprovante (PDF ou foto)". Preenche a data e a conta de onde saiu (pelo banco do comprovante, se ainda não escolhida), avisa se o valor não bate com o total e, ao salvar, guarda o comprovante ligado à compra (`compra:<ref>`), fora da fila "A identificar". Excluir a compra devolve o comprovante para a fila. Não aparece em crédito e boleto.
- Cores, Tipos de filamento e Marcas: lista do app com busca e "Copiar" para criar a variação própria (fechada até buscar ou "Ver todas").

## Formulário + lista (03/12/2026, pedido do dono)
- Telas com formulário e lista: no computador (a partir de 1024 px) ficam lado a lado. A lista tem a altura do formulário e rola sozinha, sem lista infinita embaixo. No celular, uma embaixo da outra.
- Clicar num item abre a ficha em modo leitura no lugar do formulário, com "Editar", "Excluir" e "Novo". Se houver alteração sem salvar, pergunta: Salvar e continuar, Descartar ou Voltar.
- Item salvo (novo ou editado): a lista rola até ele e ele pisca por uns 2 segundos (sem animação para quem pede menos movimento).
- Primeira tela: Financeiro > Lançamentos. Lançamento que veio de uma compra abre em leitura e manda editar pela compra.
- 03/12/2026: padrão aplicado em todas as telas de cadastro (aprovado pelo dono sem testar). Ficha em leitura com Editar onde dá para editar; Filamentos não edita o rolo inteiro (status e restante mudam na ficha, "Novo rolo igual" copia); Compras não edita (exclui e lança de novo), e a compra em andamento fica guardada enquanto se olha outra; Cores e Tipos só têm nome (ficha com Excluir). Impressoras e Marcas ganharam edição na nuvem. Pedidos e Consignação ficam como estão: já têm aba de lista com filtros.
- 03/12/2026: o componente antigo `ListaItens` saiu; a lista pronta do app (`ListaPronta`) continua em `ListaItens.tsx`.

## Produto: tempo e partes reaproveitadas (04/12/2026, decisões do dono)
- Pedidos e Consignação também no padrão formulário + lista (o dono quer o mesmo padrão em tudo). Filtros ficam em cima da lista; o pedido aberto mostra as ações na ficha (avançar etapa, Recebi tudo, estoque de prontos, WhatsApp, Editar, Excluir). Remessa de consignação não se edita (Fazer acerto ou Excluir).
- Tempo separado: cada parte tem "Acabamento por peça" (min; tirar da mesa, limpar suporte, lixar), multiplicado pelas peças que o produto usa. O antigo "Seu tempo por produto" virou "Montagem do produto" (juntar, colar, embalar). Produtos já salvos mantêm o custo: o tempo antigo fica como montagem e o acabamento começa em 0.
- Parte reaproveitada (opção A): produto ou cálculo com item "Parte: X" usa sempre o custo da versão mais nova da parte X. O app avisa no Produto e no Painel: quanto o custo mudou e, no preço próprio, de quanto para quanto foi a margem (no preço sugerido, o preço acompanha). O aviso some quando a pessoa abre e salva o produto de novo. Pedidos já feitos não mudam.

## Produto: fases 1 e 2 do PLANO_PRODUTO (04/12/2026)
- Tela Produto no padrão formulário + lista. Sem produto aberto: cadastro (nome + Impressão única ou Por partes, com as partes nomeadas e as peças por produto) e a lista dos produtos ao lado; "Dos pedidos, ainda sem custo" preenche o nome do cadastro. Com produto aberto: seções na lista (Resumo do custo, cada parte, Itens comprados, Montagem, energia e venda), a seção escolhida ao lado, "+ Parte", importar G-code (vira parte nova) e Fechar (pergunta se há alteração sem salvar).
- "Criar produto" já salva o produto com as partes "a calcular". Parte a calcular = sem tempo e sem peso: não entra no custo, aparece como "falta calcular" e o resumo avisa "custo incompleto". A lista de produtos mostra quantas partes faltam.
- As abas antigas sumiram: o filamento de cada cor é escolhido na própria parte (o preço vale para todas as partes com a mesma cor); a impressora padrão e a energia ficam em "Montagem, energia e venda".
- Impressora por parte: cada parte escolhe a sua (energia e desgaste daquela máquina); sem escolher, vale a do produto. Produtos salvos não mudam de custo.
- O "Parte ou Produto final" saiu do Produto (fica só na Calculadora, com a dica de cadastrar o produto quando for parte).
- Escrita padrão: sigla de até 3 letras em maiúsculas fica como foi escrita (CRF); texto todo em maiúsculas com palavra longa continua virando normal (COR DE ROSA → Cor de Rosa).

## Produção por impressora: fase 5 do PLANO_PRODUTO (04/12/2026)
- Tela nova "Produção" (#/producao, plano Pro como Pedidos; no menu do computador entre Pedidos e Painel, no celular em "Mais").
- "Falta imprimir para os pedidos": pedidos confirmados e em produção (orçamento não entra) × peças por produto de cada parte, menos o que já está na fila ou feito. Um toque preenche o formulário com produto, parte, impressões (placas) e pedido.
- Fila no padrão formulário + lista: impressora, dia (Hoje/Amanhã), produto, parte, impressões e pedido (ou "para estoque"). Filtros: A fazer, cada impressora, Feitos, Todos.
- Ficha: Comecei a imprimir, Imprimi (desconta os rolos da cor, purga e torre inclusas; guarda o desconto para desfazer), Desfazer, Editar (trocar de máquina ou de dia), Excluir. Mostra energia e desgaste na impressora que imprimiu.
- Avisos de cor por dia: a mesma cor em impressoras diferentes com menos rolos do que impressoras ("uma espera a outra") e gramas da fila maiores do que o que resta nos rolos.
- Produto da Calculadora sem cor informada não desconta rolo (não dá para saber qual).
- Nuvem: tabela `fila` (migração 20261205010000_fila.sql, teste em supabase/rls14.test.ts). Aplicada no makercusto-novo em 04/12/2026 com autorização do dono. Avisos de segurança do Supabase depois dela: só os antigos já registrados (nada da fila).

## Respostas do dono e fase 3 (04/12/2026)
- Compra de impressora é investimento: despesa na categoria "Equipamentos" (nova na lista sugerida) fica fora do "Saiu" e do "Sobrou" do mês e aparece numa linha à parte. O desgaste da impressora já entra no custo de cada peça.
- Calculadora: "Nome do trabalho" e o tipo (parte ou produto final) ficam só em "Comece aqui", no topo. O cartão de salvar mostra o nome e um link para mudar; sem nome, leva até o campo.
- Fase 3 do PLANO_PRODUTO (variações): sem tabela nova. A família é o começo do nome, até o " · " ("Caneca do Flamengo · CRF"). No produto aberto, "Criar variação" copia o produto com o nome novo; no cadastro, "É variação de outro produto?" monta o nome. Com 2 ou mais variações, a lista de seções ganha "Comparar variações": uma coluna por variação (custo, preço, lucro, margem, lucro por hora, tempo de máquina, seu tempo, filamento jogado fora em g e R$), o melhor de cada linha em destaque e um resumo em frases. O produto sem " · " entra como "Original".
- O desperdício na comparação ainda é purga e torre. O suporte entra quando o leitor de G-code separar o suporte (espera os G-codes do presépio).
- Pílula fica (dono, 04/12): aba é seção da tela, pílula é filtro da lista (Pedidos, Teste guiado). Não viram abas.
- Avisos no Painel: contas fixas, faturas de cartão e devolução a sócio que vencem nos próximos 7 dias ou já venceram sem pagamento. Clicar no aviso abre o Financeiro na aba certa. Só aparece para quem tem o Financeiro no plano.
- Sugestão de compra no Painel (parte 2 do plano financeiro): por cor, soma o que a fila (não feito) e os pedidos confirmados ou em produção ainda vão gastar e compara com o que resta nos rolos; faltando, sugere os rolos que cobrem a diferença. Sem falta, cor com menos de 150 g no fim sugere 1 rolo. Insumo no "Avisar em" ou abaixo: repor até o dobro do aviso (hipótese). Preço e loja da última compra da cor (filamento) ou do cadastro (insumo), com total estimado. Um toque abre Financeiro > Compras.
- Hipótese no lugar do "consumo médio": a conta usa o que já está planejado (fila e pedidos), porque o histórico de produção guardado ainda é curto. Consumo médio por mês entra quando houver histórico.
- "Produção: desfazer registro, histórico na nuvem, ajustar consumo do rolo à mão" já estava feito (Produções registradas com Desfazer, tabela `producoes`, campo Restante na ficha do rolo). Saiu das pontas.
- Pedidos (05/12): recibo e orçamento na ficha do pedido. Orçamento enquanto o pedido está em orçamento (sem pagamento, com aviso de que pode mudar); depois vira recibo (recebido e falta pagar). Imprimir ou salvar PDF pelo navegador sai só o documento; "Copiar texto" e WhatsApp mandam a versão em texto. Nome da oficina no documento é opcional e fica guardado neste aparelho.
- Painel: "Entregas dos próximos 3 dias" com os pedidos atrasados primeiro (orçamento não entra). Um toque abre o pedido.
- Pedidos: relatório por período e cliente (pela data do pedido, sem orçamentos e cancelados): pedidos, peças, vendido sem frete, lucro e a receber, com total.
- Cliente que também é fornecedor (dono, 05/12, opção A): sem tabela nova. Na ficha, "Também é fornecedor" (ou "Também é cliente") cria o outro cadastro com os mesmos dados; o par é achado pelo documento ou, sem documento nos dois, pelo nome, e aparece como linha "Também é ..." com link que abre o outro. Juntar as tabelas fica para quando houver necessidade real.
- Análises (05/12, primeiro bloco): nova aba "Análises" no Painel (plano Pro, porque usa pedidos). Vendas e lucro mês a mês (começa no primeiro mês com venda, até 12 meses), lucro por produto com margem e lucro por hora de máquina (tempo do cálculo salvo com o mesmo nome; sem cálculo, "sem cálculo") e lucro por canal, no período Este mês, 3 meses ou 12 meses. O lucro do pedido é dividido entre os itens pelo valor de cada um. Frases no topo: mais lucro, melhor por hora, canal que mais rendeu e produto com prejuízo.
- Análises, segundo bloco (05/12): horas de máquina por impressora (itens feitos na fila de Produção, pelo dia da fila; produção registrada no Painel não diz a impressora e fica de fora) e filamento gasto por cor (o que saiu dos rolos pela fila e pelas produções registradas, com o custo pelo preço do rolo de onde saiu). A demonstração ganhou uma fila com itens feitos.
- Análises, terceiro bloco (05/12): clientes no período (quantos compraram, novos, quantos já compraram mais de uma vez, valor médio por pedido sem frete, os 5 que mais compraram) e "Sem comprar há mais de 60 dias" (até 8, os que mais compraram no total primeiro; toque abre o cadastro para chamar no WhatsApp).
- Calculadora (dono, 05/12): logo abaixo do Salvar, três botões para o resumo do cálculo: WhatsApp (texto em seções Lote, Custo e Preço, com negrito no que importa), CSV (";" e vírgula decimal, abre no Excel em português) e Planilha (.xlsx gerado no próprio app, sem biblioteca, com moeda e porcentagem formatadas). Funciona também sem conta.
- Correções pedidas pelo dono em 05/12 (uso real):
  - Abrir um cálculo salvo na Calculadora apagava peso e tempo (o formulário espalhava o padrão por cima). Corrigido: abre com os valores salvos.
  - "Nome do trabalho" busca nos produtos e partes salvos enquanto digita; escolher um abre o cálculo dele. Nome novo avisa que vira produto ou parte ao salvar; nome igual avisa que cria uma nova versão.
  - Produto: a lista aparece sempre, separada em Produtos e Partes, também com um produto aberto. Rascunho sem nome não abre mais sozinho (escondia a lista).
  - Botão "Resetar cálculo" (com confirmação): zera nome, peso, tempo, quantidade, mão de obra, itens, cores e preço cobrado; mantém impressora, energia, preço do filamento, valor da hora, falhas e margem. Os campos vazios aparecem na lista "Corrija para ver o resultado".
- Produto no padrão formulário + lista (dono, 05/12): tocar num produto da lista abre a ficha só de leitura (tipo, variação de, partes, custo, preço) com Consultar custo, Editar, Criar variação, Excluir e Novo produto. Editar abre o editor; o botão de salvar só aparece com alteração ("Salvar alterações"). Renomear salva com o nome novo e tira o antigo (o histórico recomeça). "Criar produto" só no cadastro de produto novo.
- Cadastro: "O que você vai cadastrar": Produto novo ou Variação de um produto. A variação começa como cópia do produto escolhido (partes, cores e custos) e se chama "Produto · Variação". Na lista, variação mostra "Variação de X".
- Partes salvas sozinhas (da Calculadora) saem da lista principal: ficam em "Partes salvas sozinhas", aparecem como opção ao montar um produto e têm "Criar produto com esta parte" (o nome antes do parêntese vira o produto; o de dentro, a parte).
- Consultar custo abre só para consulta (Calculadora para impressão única; editor do Produto para por partes): os campos ficam travados até "Editar cálculo". Abrir um cálculo salvo na Calculadora também abre travado.
- Feedback de salvamento em todo o app (dono, 05/12): toda gravação (cadastros, produtos, pedidos, financeiro...) mostra no canto as etapas até terminar, com "Copiar log" e "Ver log". Some sozinho quando dá certo; fica quando falha. O log leva etapas, tempos, tela, internet, versão e o erro, sem os valores digitados.
- Importar vendas do Mercado Livre (dono, 05/12, com a planilha real "Vendas BR"): em Pedidos, "Importar vendas do Mercado Livre" lê o .xlsx no próprio aparelho (sem biblioteca, sem mandar o arquivo para lugar nenhum). Cada venda vira um pedido do canal Mercado Livre; pacote vira um pedido com os itens. Taxa = tarifa de venda e impostos; o envio que a oficina paga (tarifa menos o que o comprador pagou) entra como frete grátis; assim o lucro sem custo bate com o "Total" do ML. Status: Entregue = Entregue; A caminho = Pronto; reembolso ou cancelamento = Cancelado (só entram se marcar); o resto = Em produção. Recebido = total quando entregue. A venda não repete (número guardado em "origem" como ml:NÚMERO). Cada anúncio (com a variação) é ligado a um produto do cadastro para o custo; a ligação fica guardada no aparelho para a próxima planilha.
- Comprador entra só como nome no pedido (não vira cadastro de cliente) e a cidade vai nas observações; CPF e endereço da planilha não são guardados.
- Equipe, fase 1 (dono autorizou em 05/12): Meu perfil > Equipe. O dono convida pelo e-mail Google e escolhe o papel; o app gera a mensagem para o WhatsApp. Quem entra com aquele Google vira membro sozinho (aceitar_convite) e vê e grava nos dados do dono (dono_efetivo() nas regras de acesso de todas as tabelas da oficina; plano e limites do dono). O membro pode sair; o dono pode remover. Papel guardado, mas na fase 1 todo membro tem acesso total. Até 5 pessoas; quem é membro não convida.
- Conferência de extrato: as migrações já aplicadas no banco (20261205030000 e 20261205040000) foram trazidas para a main para o histórico do banco bater.
- Conferir extrato (06/12): motor, tela e teste rls15 vieram da branch feat/conciliacao-extrato para a main (regra dos testes na main). Nova aba Financeiro > Conferir extrato; regras em docs/CONCILIACAO.md. Conta ganhou código do banco, agência e conta (o código vem sozinho do nome do banco). Sem migração nova.
- Feedback de salvamento (06/12, dono): o painel do canto usava `--card` e `--accent`, que não existem; no escuro ficava fundo branco com letra clara. Agora só variáveis do tema (`--panel`, `--main`, `--warn`), e um teste em padroes.test.ts barra variável de cor inexistente no CSS.

## Achados: links de anúncios e de STL (06/12/2026, pedido do dono)
- A esposa garimpa no Mercado Livre e guarda os links para o dono analisar depois. Tela "Achados" (#/achados, menu Cadastros): link do anúncio e link do STL (MakerWorld, Printables...), os dois opcionais mas pelo menos um; nome e observação opcionais; situação Analisar, Vale produzir ou Descartada (troca direto na ficha).
- O app reconhece o site pelo endereço e o código MLB do Mercado Livre; o mesmo anúncio não entra duas vezes (pelo código ou pelo endereço sem rastreio). Busca por nome, site, código ou observação, e filtro por situação.
- Quem é da equipe (Meu perfil > Equipe) guarda nos dados do dono. Plano: mesmo dos Canais (Comunidade).
- Regras em `domain/achados.ts` (com testes). Nuvem: tabela `achados` já com `dono_efetivo()`, limite de 500 por dono; migração `20261206200000_achados.sql`; teste `supabase/rls17.test.ts`.
- Caixa de texto dentro do `Fld` agora tem o mesmo estilo em todo o app (antes só no pedido).
- Leitura do anúncio (06/12, dono pediu): função `ler-anuncio` (Supabase, sem IA) lê título, preço, vendidos e foto pelas tags públicas da página; só aceita endereços do Mercado Livre. Testado: o link de compartilhar (meli.la) traz tudo; o link completo do produto cai na tela de login do ML, e aí o título vem do próprio link (`tituloDoLink`). Ao colar o link, o app busca sozinho; na ficha, botão "Buscar/Atualizar dados do anúncio". A foto fica só como link. Migração `20261206230000_achados_anuncio.sql`.
- Depois: dashboard de marketplaces (`docs/PLANO_MARKETPLACE.md`); o achado vira a base da aba "Pesquisar anúncio". Também depois: abrir o app pelo "Compartilhar" do celular direto nos Achados (PWA com share target).
- Link "mudar nome ou tipo" da calculadora (06/12, fotos do dono): `.save button` pintava a letra com a cor de cima do verde e o fundo sumia, ficando ilegível nos dois temas. `button.linkish` agora sempre usa `--main`; conferido no navegador nos dois temas.
- Saldo da conta nascia negativo sem querer (06/12, dono): a caixinha "saldo negativo" ocupava a linha toda e um clique ao lado marcava. Virou o seletor Positivo / Negativo (cheque especial), e toda caixinha do app agora só marca clicando nela ou no texto.
- Importar extrato no celular (07/12, dono): o arquivo .ofx aparecia apagado no seletor do celular por causa do filtro de tipo. Tirei o filtro; o app confere se o arquivo é OFX ao ler e explica se não for.
- Financeiro simplificado (07/12, desenho aprovado pelo dono): de 7 abas para 5. Resumo (era Resultado), Movimentos (Lançamentos e Compras juntos: uma lista com filtros e os botões "Comprei material", "Paguei uma despesa", "Entrou dinheiro", "Movimento de sócio"), A pagar (era Contas), Bancos e cartões (com o Conferir extrato dentro) e Sócios. Os dados não mudaram. Desenho: artifact "MakerCusto - Financeiro simplificado".
- Entrada avulsa (07/12): novo tipo de lançamento "receita" (Entrou dinheiro), para dinheiro que entra sem pedido. Soma no "entrou" do mês e no saldo da conta. O banco já aceitava o tipo desde a migração da conferência.
- Lançar a partir do extrato (07/12): na linha "A conferir", o botão "Lançar" cria a despesa ou a entrada com a data, o valor e a conta da linha e já confere. A categoria escolhida fica lembrada no aparelho pela descrição do banco. "Lançar todas" fica para depois.
- App preso no iPhone (07/12, dono): com o MakerCusto como atalho na tela de início, tocar em "Baixar extrato de exemplo" abria o arquivo numa tela sem voltar. Todo download agora passa por `baixarArquivo.ts`: no celular abre a folha de compartilhar (Salvar em Arquivos), no computador baixa normal. Vale também para CSV e planilha da calculadora.
- Extrato de outra conta (07/12, dono importou o pessoal na PJ): se o arquivo não bate com nenhuma conta cadastrada, o app pergunta antes de gravar, mostrando de qual conta é o arquivo.
- Aprovar tudo no extrato (07/12, dono): para quem só quer importar e corrigir depois. Pergunta uma vez, mostrando quantas linhas conferem e quantas viram movimento "A classificar".
- Ajuda no app (07/12, dono): Mais > Ajuda, perguntas e respostas escritas em docs/AJUDA.md (abre sem conta). Telas podem linkar uma pergunta com `linkAjuda('texto da pergunta')`; um teste barra link quebrado.
- Versão do app (07/12, dono): data e hora do último commit (Brasília) ao lado do Sair (computador) e no fim do menu Mais (celular). Toque abre o WhatsApp do suporte com versão, tela e aparelho. O número fica em `src/domain/suporte.ts` (SUPORTE_WHATSAPP); vazio, o toque copia o texto.
- Botão de atualizar (07/12, dono): o build publica versao.json; o app compara com a versão rodando e acende o botão no topo. No app instalado na tela de início o botão fica sempre visível. Atualizar limpa caches e recarrega.
- Descrição comprida do banco (07/12, dono): na lista do extrato aparece o resumo ("Transferência enviada pelo Pix · NOME") com "…"; o toque abre o texto todo (`TextoLongo.tsx`). A lista não rola mais para o lado por causa dela.
- Personalização no item do pedido (07/12, dono): texto que vai na peça (pode ser de outra pessoa, presente) com etapas a montar → montado → impresso. Fica no JSON dos itens (sem migração). Aparece na ficha do pedido, no filtro "Personalizar" de Pedidos e no quadro "Personalizar" da Produção. As observações do pedido continuam para cores, pagamento e endereço.
- Instalar como app (07/12, dono): manifest.webmanifest com ícones 192 e 512, para o Chrome do computador oferecer "Instalar". Instruções em Ajuda > App e suporte.

## Painel de canais, fase 1 (07/12/2026, pedido do dono)
- Canais de venda ganhou a aba **Painel** (primeira e aberta ao entrar): botões "Todos" e um por canal (cadastrados e os que aparecem nos pedidos, inclusive "Sem canal"), período (este mês, 3 ou 12 meses), números grandes (vendido, lucro, margem, pedidos; taxas e média por pedido embaixo) e colunas dos últimos 6 meses.
- "Todos": comparação entre canais com barras de vendido e lucro e a frase do canal com melhor margem (com pelo menos 2 pedidos). Um canal: os 5 produtos que mais dão lucro nele; se o canal só existe nos pedidos, convite para cadastrar.
- Mesmas contas das Análises (`domain/analises.ts`: `pedidosDoCanal`, `canaisDoPainel`, `resumoCanal` reaproveitam `lucroPorCanal`, `ultimosMeses`, `lucroPorProduto`). Usa pedidos: sem plano Pro, a aba mostra a tela de plano.
- Selo de cada canal com a cor da marca e as iniciais; as logos oficiais entram quando o dono puser os arquivos em `public/marca/`.
- Componente compartilhado novo: `Grafico.tsx` (`Barra`, `GraficoMeses`, `rotuloMes`); as Análises passaram a usar o mesmo.
- Leitura do STL: MakerWorld, Printables e Thingiverse bloqueiam a leitura pelo servidor (403, testado em 07/12); o nome do modelo sai do próprio link (`tituloDoStl`). A função `ler-anuncio` continua só para o Mercado Livre.

## Painel de canais, fase 2 (07/12/2026)
- Aba Onde vender ganhou "Todos os produtos em cada canal": cada produto salvo (versão mais nova), pelo preço salvo no cálculo, com lucro e margem por peça em cada canal e semáforo contra a meta (verde bate, amarelo lucra abaixo, vermelho prejuízo). Fora da meta, mostra o preço que bateria a meta naquele canal; contorno no canal onde sobra mais; resumo "X de Y produtos batem a meta" por canal. Tocar no produto abre o detalhe de cima (preço certo de cada canal).
- Meta de margem: padrão 30%, guardada no aparelho (`makercusto:meta-canais`). Contas em `domain/canais.ts` (`matrizProdutos`, `sinalMargem`, `batemMeta`), as mesmas do preço por canal.
- Ficou para a fase 2b, se o dono quiser: a mesma tabela com o preço praticado nos pedidos de cada canal (hoje usa o preço do cálculo).

## Painel de canais, fase 3: "Vale produzir?" nos Achados (07/12/2026)
- Cada achado pode ter preço do anúncio (vem da leitura ou digitado), gramas e horas de uma peça, ou um produto parecido já calculado. O app mostra, no canal do anúncio (cadastrado com o mesmo nome do site): preço, taxas, imposto, custo, quanto sobra e a margem, com o mesmo semáforo e a mesma meta de Onde vender (agora em `storage.ts`: `readMetaCanais`); fora da meta, o preço que bateria a meta.
- Custo por gramas e horas: a calculadora (`calculateCost`) com a oficina do último cálculo salvo (filamento, energia, impressora, mão de obra, falhas); sem cálculo salvo, os valores de exemplo da calculadora, e a tela avisa. Contas em `domain/achados.ts` (`custoEstimado`, `canalDoAchado`, `analisarAchado`, `oficinaBase`).
- Lista: quanto sobra aparece colorido em cada achado. Migração `20261207220000_achados_custo.sql` (gramas, horas, produto_id).
- Lista do extrato no celular (07/12, dono): a tabela não cabia e rolava para o lado. Agora cada linha é um cartão compacto (data e valor em cima, descrição resumida com "…", situação e botões embaixo); no computador, a mesma lista em colunas. "Conferida com" e "Parece ser" também aparecem resumidos.
- WhatsApp do suporte (07/12, dono): (43) 99865-0196, em `src/domain/suporte.ts`. Vai para as Configurações da área administrativa quando ela existir.
- Área administrativa (07/12, plano aprovado): Mais > Área administrativa (só a conta do dono) com Resumo (painel de decisão), Usuários (com "sumiram há 14 dias" e planilha), Ajuda (tickets), Configurações (WhatsApp do suporte, aviso para todos, o que conta como ativação), Tarefas e Teste guiado. Tabelas config_sistema, tickets e eventos; resumos pelas funções admin_resumo e admin_usuarios (só o dono). Teste supabase/rls17.test.ts.
- Registro de uso (07/12): só com conta e fora da demonstração; telas uma vez por dia e ações no máximo uma por minuto; nunca guarda conteúdo (valores, clientes, cálculos). Começou a contar em 07/12, então os números antigos aparecem zerados.
- Pedir ajuda (07/12): tocar na versão abre a janela "Pedir ajuda" com o texto da pessoa; "Enviar pelo app" vira ticket, "WhatsApp" abre a conversa com versão, tela e aparelho. O número vem das Configurações.
- Depois: liga/desliga de recursos sem deploy; mensagem dentro do app para um grupo de usuários; texto na política de privacidade sobre o registro de uso.
- Alertas do Painel compactos (08/12, dono): A pagar, Entregas e Comprar viraram uma faixa de cartões pequenos lado a lado (número + resumo). Um toque abre a lista daquele alerta logo abaixo, um por vez; as abas do Painel sobem. `AlertasPainel.tsx` recebe os alertas de `alertaAPagar`, `alertaEntregas` e `alertaCompra`.
- Canais de venda organizados (08/12, dono): os botões de canal saíram do Painel e foram para o topo da tela; a escolha vale para todas as abas. Abas: Painel, Preço, Taxas, Imposto. Preço com um canal escolhido: resumo fixo (custo, preço no canal, lucro), produto (custo, peças no anúncio, margem, promoção "preço de", preço de mercado), taxas do canal com a faixa atual marcada, cascata do preço, copiar resumo e faixas Piso/Alvo/Mercado. Com "Todos", continua a comparação entre canais e a tabela de todos os produtos. Na aba Taxas, o canal escolhido abre sozinho. Contas em `domain/precoCanal.ts` (usa `taxaItem`). Regras da tela em docs/PADROES.md ("Tela organizada").
- Depois: Mercado Livre Clássico e Premium no mesmo canal (hoje: cadastrar "Mercado Livre Premium" como outro canal); faixa "Equilíbrio" (pede o custo fixo do mês em %); conferir a tabela da Shopee de nov/2026 (faixa acima de R$ 500 e subsídio Pix); trocar de empresa no topo (liga com levar o cadastro para o CNPJ); levar o padrão "Tela organizada" para as outras telas.
- Achados em quadro (10/12, dono): Kanban com 6 colunas (Novos, Analisando, Vale produzir, Testando, No catálogo, Descartados). Celular: botões das colunas no topo e só a coluna escolhida; computador: colunas lado a lado, arrastar o cartão. ‹ e › no cartão movem uma coluna. Tocar abre a ficha, com "Voltar ao quadro". Banco: o check de `achados.situacao` ganhou analisando, testando e catalogo (migração 20261210130000); os valores antigos continuam.
- Leitura do anúncio do ML (10/12): o Mercado Livre passou a mandar pedidos de servidor para a verificação de tráfego suspeito (`/gz/account-verification`), inclusive o link de compartilhar. Comprovado pelo próprio banco. Não contornamos o bloqueio: a função `ler-anuncio` (versão 4) responde "bloqueado" e o app pede o preço à mão. A API pública do ML também exige token. Depois: ler pela API oficial com o app do dono no DevCenter do Mercado Livre (gratuito), fase 4 do docs/PLANO_MARKETPLACE.md.
- API oficial do Mercado Livre (10/12, dono: "API agora"): app do dono no DevCenter; tokens na tabela `ml_conexao` (sem políticas, só o servidor lê); `ml_status()` só para o dono. Funções: `ml-conectar` (dono pede o endereço de autorização, com state de 10 min), `ml-retorno` (sem verify_jwt, troca o código e guarda os tokens) e `ler-anuncio` v5 (acha o MLB no link seguindo só os redirecionamentos, lê /items ou /products com o token, renova sozinho). Botão em Área do dono > Configurações > Mercado Livre. Segredos no Supabase: ML_CLIENT_ID e ML_CLIENT_SECRET. Ainda não testado com token de verdade: depende do dono criar o app.
- 11/12: primeiro "Conectar" falhou (500, "Não deu para começar a conexão"): a tabela `ml_conexao` estava sem permissão para o `service_role`. Corrigido com a migração `20261211230000_ml_conexao_servidor.sql` (aplicada com autorização do dono; gravação conferida como service_role). Tokens continuam fora do alcance de anon e authenticated.
- 11/12 (dono autorizou publicar): conectado com a conta pessoal DESTINOSEMFILTRO. A página de "conectado" saía como código (o Supabase entrega HTML das funções como texto puro). Agora `ml-retorno` (v4) volta para o app em Área do dono > Configurações com `?ml=conectado&conta=...` ou `?ml=erro&motivo=...`; o app mostra o aviso e limpa o endereço. O endereço de volta vai no state (`uuid~endereço`) e só aceita o domínio, o preview do Pages e o localhost (`_shared/mlVolta.ts`, com teste); qualquer outro vira makercusto.com.br. `ml-conectar` v4 recebe `volta` do app (versão antiga do app sem esse campo volta para o domínio).
- 11/12: com a conta conectada, `/items/{MLB}` de anúncio de outro vendedor respondeu 403 (comprovado nos registros, 2 anúncios). `ler-anuncio` v6 (preparada, publicar com autorização): tenta `/items`, `/items?ids=`, `/user-products/{MLBU}` (links /up/) e `/products/{catálogo}`, registra a recusa de cada um e, se nada vier, devolve o nome tirado do link (`_shared/mlLink.ts`, com teste); o app avisa que só veio o nome. Publicada em 11/12 com autorização. Resultado comprovado nos registros (2 anúncios, conta conectada): `/items` 403 "Access to the requested resource is forbidden"; `/items?ids=` 403 "Resource deprecated - client no longer allowed"; `/user-products` 403 "caller is not allowed to access this user product". Conclusão: a API oficial não entrega preço nem foto de anúncio de outro vendedor; nos Achados vem só o nome pelo link e o preço fica à mão. Depois (avaliar): busca no catálogo pelo nome (`/products/search`), que pode trazer outro produto parecido, ou um atalho no navegador do dono que lê a página aberta e manda para o app.

## Achados: atalho do navegador (11/12/2026, pedido do dono)
- Como a API do ML não entrega anúncio de outro vendedor, quem lê é o navegador do dono: botão "Atalho do navegador" em Achados mostra o favorito "+ MakerCusto" (bookmarklet; arrastar para a barra de favoritos no computador, ou "Copiar código" para o celular).
- Na página do anúncio, o atalho pega nome (h1 ou og:title), preço (meta itemprop=price, JSON-LD offers.price ou o preço da tela), foto (og:image), vendidos e o link sem rastreio (origem + caminho), e abre o app em `#/achados?novo=...` numa aba nova. Nada passa por servidor nosso; nenhum dado pessoal vai no endereço.
- O app lê com `lerAtalho` (`domain/atalhoML.ts`, com teste: só aceita link https, foto https e preço em formato conhecido), abre o formulário de novo achado preenchido e limpa o endereço. Sem preço na página: aviso para preencher à mão.
- O atalho aponta para o endereço onde foi instalado (domínio ou preview). Testado aqui com o endereço simulado; a leitura numa página real do ML depende do teste do dono.

## Dicas: "Criar e vender com IA" (10/12/2026, pedido do dono)
- Tipo novo de dica com 7 passos numa conversa com o Claude: achar produto, medidas, gerar STL, imprimir sem suporte, ajustar e kit, anúncio por marketplace, plano de 30 dias. Todas nascem **a testar** (sem publicar).
- Campo novo `prompt` na dica: texto pronto com o que trocar entre [colchetes], marcado em amarelo, com botão "Copiar prompt" (app e página pública). Prompts reescritos para o MakerCusto, ligados aos Achados, à calculadora e a Canais de venda.
- Depois (proposta em `docs/PLANO_ESTUDIO.md`, aguardando aprovação): aba de anúncios no produto, com prompt preenchido pelo app e sem custo de IA.

## Anúncios, fase 1 do Estúdio (10/12/2026, aprovada pelo dono)
- Tela **Anúncios** (Mais > Anúncios): produtos na lista ao lado; em cima, botões Ficha / Mercado Livre / Shopee (`BotoesCanal` com a opção `primeiro`); resumo fixo com custo, preço no canal e quanto sobra (preço do canal pela margem do preço salvo, `precoNoCanal`).
- Ficha do produto (medidas, material e cores, cuidados, STL) vale para todos os canais. Em cada canal: 1) prompt pronto com os números do app (`promptAnuncio`, o que falta vai entre colchetes e aparece marcado), Copiar e Abrir no Claude; 2) cola a resposta e o app separa título, descrição e fotos (`lerResposta`); 3) título com contador do limite do canal, descrição, fotos, Copiar e Salvar.
- Sem custo de IA: o app só monta o texto. Banco: tabela `anuncios` (um registro por produto e canal, upsert), migração `20261210200000_anuncios.sql`, aplicada e testada em 10/12.
- Plano: Comunidade e Pro sem limite; Grátis com 1 produto para testar (gatilho `limite_gratis_anuncios` + `LIMITES.anuncios`). Linha nova na tabela de Planos.
- Depois: fase 2 (do achado ao produto) e fase 3 (kit P/M/G), em `docs/PLANO_ESTUDIO.md`.

## Navegação simplificada (10/12/2026, quadro "MakerCusto: navegação simplificada", aprovado pelo dono)
- Lote 1 (feito): menu lateral grafite nos dois temas, com "Lançar algo novo" no topo e grupos Vender, Produzir e Dinheiro; o resto em "Mais opções". Celular: barra de baixo Início, Calcular, Lançar (+), Pedidos, Mais (antes: Calcular, Produto, Pedidos, Painel, Mais). Lançar e Mais abrem uma folha que sobe de baixo (no computador, ao lado do menu). Itens em `src/Menu.tsx`.
- Tela Início (#/inicio) refeita: saudação, 4 números do dia (para entregar, na fila, atrasados, entregues no mês, em grade 2x2 no celular, sem rolar para o lado), 8 botões grandes, os mesmos alertas do Painel e os pedidos em andamento. A preferência "ao entrar, abrir" continua no fim.
- Acabamento: cantos de 6 px (`--raio`, `--raio-campo`) e espaço menor entre blocos (`--espaco: 6px`), pedido do dono para caber mais na tela.
- "Conferir extrato" no menu abre o Financeiro na aba Bancos e cartões (o Financeiro passou a aceitar também `movimentos` e `bancos` ao abrir).
- Lote 2 (feito): Calculadora no layout novo. Seções em passos numerados (contador no CSS, sem mudar os campos); primeiro passo "O que vai imprimir". Resultado à direita no computador e preso no topo no celular: preço sugerido (ou "Você cobra") em destaque e, embaixo, custo, lucro e lucro por hora de máquina. "Para onde vai o custo do lote" aparece nos dois modos. Novo bloco "Quanto sobra em cada canal" (`SobraCanais.tsx`), com a mesma conta do Painel de canais (`matrizProdutos`), o mesmo imposto e a mesma meta; fora da meta mostra o preço que bateria a meta.
- Lote 3 (feito): ficha do produto no layout novo (`FichaProduto.tsx`). Três cartões (custo, preço que cobra ou sugerido, lucro com a cor da meta), aviso de parte a calcular, "Quanto sobra em cada canal" (o mesmo `SobraCanais` da Calculadora), "Para onde vai o custo" (o mesmo `Composition`) e "Como está vendendo" nos últimos 30 dias (pedidos não cancelados nem orçamento, item com o mesmo nome do produto; `vendasDoProduto`, com teste). "Espiar as partes" e "Espiar os pedidos" abrem um painel por cima (à direita no computador, de baixo no celular) sem sair da ficha; tocar num pedido abre o pedido. As ações (Editar, Criar variação, Consultar custo, Excluir, Novo produto) não mudaram.
- Lote 4 (feito): peças da ficha num lugar só (`FichaBase.tsx`: `FichaTopo`, `CartoesResumo`, `BlocoFicha`, `PainelEspiar`). A `Ficha` compartilhada (`FormLista.tsx`) passou a usar o topo novo em todas as telas e aceita `sub`, `selo` e `resumo` (cartões). Pedido: selo da situação, cartões Total, Recebido (falta), Lucro e Entrega. Cliente: cartões Pedidos, Já comprou e Falta receber (`historicoCliente` ganhou `aReceber`, sem cancelados nem orçamentos) e o bloco "Pedidos deste cliente" (5 mais recentes; "Espiar todos" abre o painel; tocar abre o pedido; `pedidosDoCliente`). A ficha do produto usa as mesmas peças.
- Lote 5 (feito): Financeiro no mesmo modelo. Aba A pagar com 4 cartões no topo: Falta pagar (contas fixas em aberto e parcelas até o mês, atrasadas de antes incluídas), Já pago no mês, Atrasado e A receber de pedidos (leva a Pedidos); conta em `resumoContasMes` (domain/financeiro.ts, com teste). Ficha da conta fixa com Valor previsto, Vence e a situação no mês (paga, a pagar ou atrasada). Ficha do movimento com Valor (+ entrada, − saída) e data em cartões e selo Entrada, Saída ou A pagar. Ficha de banco com Saldo hoje e Movimentos; de cartão com Próxima fatura e Fecha e vence.
- Lote 6 (feito): cartões nas fichas de Filamentos (Restante com % do rolo e aviso abaixo de 20%, Preço por kg com a vigência, Rolo), Fornecedores (Compras e Total comprado, pelas compras do Financeiro com o mesmo nome na loja ou no local: `comprasDoFornecedor`, com teste), Produção (Peças, Tempo de máquina, Filamento, Energia e desgaste) e Consignação (Na loja, Recebido, Acerto em, vermelho se vencido). Pedido: o cartão Entrega mostra a data e embaixo só o quanto falta ("em 3 dias", "hoje", "atrasado 2 dias").
- Lote 7 (feito): cartões nas fichas de Canais (Taxas conferidas, Preços a evitar), Achados (Preço no anúncio, Vendidos, STL), Estoque de insumos (Em estoque com aviso, Custo de cada, Valor parado) e Impressoras (Consumo médio, Desgaste por hora). Versão do app aparecia duas vezes no menu do computador: agora fica só no rodapé do menu e, no celular, no fim da folha Mais (`rodapeFolha` do `MenuPrincipal`).
- Produção e Consignação não têm itens na demonstração: conferidas só pelo TypeScript e pelos testes; validar no uso.
- Sobrou no mês (no quadro) ficou como "entregues no mês" no Início até o Financeiro ter uma função pura para o resultado do mês reaproveitável.
- 11/12/2026: Editar compra (pedido do dono, muda a regra de 03/12 "Compras não edita"). Ficha da compra ganhou Editar; em Movimentos, lançamento de compra tem "Editar a compra", que abre direto no formulário. Ao salvar, `planoEdicaoCompra` (`domain/editarCompra.ts`, com teste) ajusta no lugar, sem apagar e recriar: rolos pareados por material, cor e marca (rolo usado continua o mesmo, com as gramas usadas; não sai da compra, não troca de cor/marca e o peso não fica menor que o usado), estoque só pela diferença (não fica menor do que já saiu), lançamentos com os mesmos ids (parcela já paga continua paga; comprovante de parcela que deixou de existir volta para "A identificar"). O que não pode aparece no "Confira antes de salvar". Rolo apagado à mão não volta. Importar nota e anexar comprovante ficam só na compra nova. Nuvem: `compras.update` (a política de update já existia, sem migração).

## Domínio makercusto.com.br (11/12/2026, aprovado pelo dono)
- Domínio registrado pelo dono. Estrutura: `makercusto.com.br` = calculadora grátis + landing + bloco "Últimas dicas"; `makercusto.com.br/dicas/` = índice e páginas das dicas. Motivo: mesmo domínio soma a força das dicas; a home mira a busca que vende ("calculadora de custo impressão 3D"). Sem subdomínio para dicas.
- O app usa rotas com # (`/#/painel`), então a área logada não vira página separada no Google; não precisa de noindex.
- Build: endereço padrão do site passou a ser `https://makercusto.com.br` (`VITE_SITE_URL` ainda troca). A home sai com título, descrição, canonical e og; e um `<noscript>` com links para as últimas dicas.
- "Últimas dicas" (`UltimasDicas` em `Landing.tsx`): até 4, mais recentes pela data de publicação (`cloud.dicas.recentes`, `ultimasPublicadas` com teste); só para quem está sem conta, logo depois da calculadora.
- Ligar DNS, Cloudflare Pages, Supabase Auth e OAuth do Google: tarefas do dono em `docs/TAREFAS.md`.
- 11/12 (dono confirmou o login no domínio e autorizou): `makercusto-preview.pages.dev` leva a `makercusto.com.br` na mesma página (caminho, busca e #). Script curto no `<head>` do app e das páginas públicas (`seo/redireciona.ts`, com teste que confere o index.html). Previews de branch (`xxx.makercusto-preview.pages.dev`) e localhost não mudam. Sem mexer em DNS nem no Cloudflare; vale a partir do próximo deploy.
- Lista de espera na Área do dono (11/12, dono): aba "Lista de espera" com as duas listas juntas por e-mail (página inicial: só e-mail; Fundadores do Pro: conta Google e ordem). Copiar e-mails, baixar planilha e "Tirar da lista" com confirmação. Banco: `admin_lista_espera()` e `admin_remover_espera()` só para o dono (migração 20261211160000, aplicada; teste em rls17). Contas em `domain/admin.ts` (`juntarEspera`, `ondeEntrou`, `esperaCsv`).
- Página `/privacidade/` (11/12): gerada no build, no sitemap e no rodapé das páginas públicas; link também no formulário da lista de espera. Diz só o que o app faz hoje (o que guarda, para que, onde fica, como pedir para apagar ou sair). Mudou o que o app guarda, atualizar `paginaPrivacidade`.
- Depois: envio de e-mail para a lista quando as vendas abrirem (hoje é copiar os e-mails); link "Privacidade" também dentro do app.


## Dicas: seção "Filamentos" (11/12/2026, pedido do dono)
- Novo tipo de dica "Filamentos": uma dica por filamento e marca, com a faixa da etiqueta, o perfil no fatiador e prints em português (público brasileiro usa o fatiador em português).
- Primeira: Onyon3D PLA Special Marble (`onyon3d-pla-special-marble`), a testar. Valores comprovados no Anycubic Slicer Next com Kobra X e bico 0,4: bico 215/210 °C, mesa 60 °C, ventoinha 0% na 1ª camada. Prints em `public/dicas/onyon-marble-*`.
- 22/12/2026, Sol3D (dono mandou a tabela da caixa e autorizou publicar): quatro dicas do mesmo molde (`dicaSol3D`): PLA, PETG, TPU e ABS. Faixas do fabricante; bico inicial = meio da faixa, não testado. As quatro publicadas (a base do ABS, 85 a 110 °C, veio da segunda foto).
- Depois: dica de configuração da peça decorativa com esse filamento, só quando o dono confirmar que a impressão deu certo.

## Contadores de acesso e de cálculos (11/12/2026, aprovado pelo dono)
- Acesso: 1 por navegador por dia, sem conta e com conta contados à parte, separado por tipo de conta (visitante, Grátis, Comunidade, Pro, dono). Só números por dia, sem saber quem. Banco: `visitas_dia`, `registrar_visita()`; o total público não soma o dono.
- Cálculo: na calculadora grátis (sem conta), conta quando o resultado fica parado 4 s, 1 vez por combinação de valores, no máximo 30 por aba. Banco: `calculos_dia`, `registrar_calculo()`.
- Público: olhinho + número no topo (`OlhoVisitas`) e "Já foram calculados X custos" na calculadora (`ContadorCalculos`), só a partir de 1.000 acessos e 100 cálculos (`domain/contadores.ts`). Abaixo disso, só o dono vê.
- Dono: Resumo ganhou "Acessos" (hoje, 7, 30 dias e total por tipo de conta, mais cálculos) e "Uso por área" com 7 ou 30 dias (`admin_acessos`, `admin_areas`). Não conta no modo demonstração.
- Depois (ideia do dono, daqui a ~1 ano): "vitalício por prazo": paga uma vez e fica 3 ou 4 anos sem pagar; depois paga de novo. Não agora.


## Lançamento detalhado e extrato classificado (12/12/2026, autorizado pelo dono, inclusive a mudança no banco)
- Banco (migração `20261212010000_lancamento_detalhe`, aplicada no makercusto-novo): `lancamentos` ganhou `forma` (pix, ted, doc, boleto, cartão de crédito/débito, dinheiro, depósito, transferência, tarifa, rendimento, outro), `contraparte` (quem pagou ou recebeu), `documento` (CPF 11 ou CNPJ 14 dígitos), `cliente_id` e `fornecedor_id` (só do próprio usuário, conferido por gatilho). Teste em `supabase/rls18.test.ts`.
- Leitura do texto do banco (`domain/conciliacao/lerDescricao.ts`, com testes de Bradesco, Nubank, Itaú, Inter e outros): forma, nome e CPF/CNPJ inteiro (mascarado é ignorado).
- Classificação (`domain/conciliacao/classificar.ts`, com teste): liga ao cliente (entrada) ou fornecedor (saída) pelo CPF/CNPJ ou pelo nome e repete a categoria da última vez com a mesma pessoa. Regra escolhida pelo dono: "preencher e eu confirmo".
- Conferir extrato > Lançar: formulário com categoria, como pagou/recebeu, quem, CPF/CNPJ, descrição e, quando não acha o cadastro, "Cadastrar como cliente/fornecedor" já com nome e documento. "Aprovar tudo" também grava forma, quem e documento.
- Novo movimento e Editar: campos opcionais Como pagou/recebeu, Quem e CPF/CNPJ (editar não apaga mais o que veio do extrato). Ficha do movimento mostra esses dados.
- Lote B (feito, 13/12/2026): Financeiro > aba Relatórios. DRE gerencial (`domain/dre.ts`, com testes) com os dois regimes num botão (escolha do dono): competência (pedidos entregues pelo valor cheio, custo das peças vendidas do cálculo, compras de material vão para "Fora da DRE" como estoque) e caixa (vendas recebidas, material pago é custo). Linhas: Receita bruta, Impostos e taxas, Receita líquida, Custo das peças, Lucro bruto, Despesas do dia a dia (pró-labore incluso), Resultado operacional, Financeiro (rendimento soma, tarifas e juros descontam), Resultado do período; embaixo, Fora da DRE (equipamentos, divisão de lucro, aportes, devoluções, estoque).
- Plano de contas: o app sugere o grupo de cada categoria (`grupoPadrao`) e o dono ajusta em "Ajustar grupos"; fica em `preferencias.plano_contas` (migração `20261213010000_plano_contas`, aplicada em 14/12/2026 com a liberação do dono) e no aparelho.
- Rankings por quem pagou ou recebeu (pedidos pelo cliente), por forma e por categoria, pelo dinheiro que passou. Período: mês, trimestre, ano ou últimos 12 meses, a partir do mês da barra. Exportar planilha (.csv com ; e acentos para Excel/Numbers).
- 14/12/2026, energia sem contar duas vezes: a conta de luz agora vai para o grupo Custo das peças (sugestão do app; ajustável). No caixa ela é custo do mês; na competência aparece embaixo, em "Fora da DRE", como "Energia (já no custo das peças)", porque o custo das peças vendidas já estima energia, máquina, seu tempo e falhas. Compra de material continua como "Compras para o estoque".
- 14/12/2026, movimentos antigos: Relatórios mostra quantos estão sem forma e sem quem pagou e oferece "Ver e completar" (exemplos, confirmar, completa um por um). Lê a descrição guardada (`completarPeloBanco`, com teste); só mexe quando há sinal de texto de banco (Pix, TED, boleto, CNPJ...); categoria e valor não mudam. A descrição tem 80 letras: um CNPJ cortado fica sem documento.
- 14/12/2026, Início: o 4º número passou a ser "sobrou no mês", o mesmo da barra do Financeiro (sem o Financeiro no plano continua "entregues no mês").

## Notas rápidas e espaço do menu (11/12/2026, pedidos do dono)
- Bloquinho "Notas rápidas" no topo, ao lado da calculadora rápida, em todas as telas (`NotasRapidas.tsx`, ícone `notas`). Mesmo painel flutuante da calculadora; abrir um fecha o outro. Uma folha só, até 5.000 caracteres, salva sozinha neste aparelho; Copiar e Limpar (pede confirmação). 11/12 (dono autorizou): as notas vão também para a conta, na tabela `notas_rapidas` (migração `20261212020000_notas_rapidas.sql`, aplicada; teste em `supabase/rls19.test.ts`). Tabela própria por pessoa (`auth.uid()`), e não `preferencias`, que é da oficina (`dono_efetivo()`): assim o sócio da equipe não vê as notas do dono. Salva no aparelho na hora e na conta 0,8 s depois de parar de digitar (e ao fechar); ao abrir, fica a cópia mais nova (`domain/notas.ts`, com teste). Sem conta ou na demonstração: só no aparelho. Avisos de segurança do Supabase depois: só os antigos.
- Computador: espaço entre o menu lateral e o conteúdo passou de 40 px para `--espaco` (o mesmo entre as seções), no app e na barra de resumo fixa.
- 11/12 (dono pediu histórico e autorizou o banco): até 20 notas. Tabela `notas` (uma linha por nota, por pessoa; o banco recusa a 21ª), migração `20261212030000_notas_historico.sql` aplicada; `notas_rapidas` removida (estava vazia na nuvem). "+ Nova nota" com 20 guardadas avisa qual é a mais antiga e só apaga com "Apagar e criar"; nota aberta vazia é reaproveitada; cada nota pode ser apagada com confirmação. Histórico mostra a primeira linha e a data. Aparelho e conta juntam por nota (fica a cópia mais nova); o que estava só no aparelho (inclusive o formato antigo de uma folha) sobe para a conta ao abrir. Regras em `domain/notas.ts` (com teste); banco em `supabase/rls19.test.ts`.
- 11/12 (dono: cada clique abria uma aba nova): o atalho abre o app na aba de nome `makercusto-achados` e dá foco nela; os próximos cliques reaproveitam essa aba (o Achados já ouve a troca do endereço). Quem instalou antes precisa trocar o favorito.

## Instalar app (13/12/2026, pedido do dono)
- Quem usa pelo navegador vê "Instalar app" no topo, o primeiro da fila (antes de atualizar, calculadora, notas, tema e foto): é o único que some, então não mexe na posição dos outros. No computador, ícone + texto em verde suave; no celular, só o ícone. Instalado (ou depois de instalar), o botão some (`appInstalado()` de `atualizar.ts`, agora usado também no Pedir ajuda).
- Ao tocar: janela com o passo a passo do aparelho da pessoa (iPhone/iPad, Android, Windows, Mac; o iPad que se apresenta como Mac é reconhecido pela tela de toque) e botões para ver os outros. Navegador que não instala (Firefox no computador) recebe o aviso de usar Chrome ou Edge. Onde o navegador oferece o pedido próprio (Chrome, Edge, Android), aparece também "Instalar agora". Textos e regras em `domain/instalar.ts` (com teste); tela em `InstalarApp.tsx`.
- 13/12 (dono pediu mais bonito, no padrão do app): janela com a marca e as vantagens num bloco verde suave, "Instalar agora" largo em destaque, aparelhos nas abas de pasta do app (`Abas`, com o selo "este") e passos numerados em círculo como na calculadora, com o nome do botão a tocar em negrito. Conferido no claro, no escuro e em 320 px.

## Personalizador (13/12/2026, pedido do dono; recurso do Pro, EM TESTES)
- Nome em relevo em aros de caneca, bases de troféu e outras peças redondas; um nome ou um lote (texto fixo + separador + lista, "peças por arquivo" = uma mesa de impressão; sai um .zip com um .3mf por mesa e `nomes-por-mesa.txt`). Peça e nome saem como partes separadas no .3mf, o texto já vira geometria.
- Testado primeiro fora do app (página de teste no Claude) e trazido como protótipo: o gerador é a página `public/ferramentas/personalizador/` (three.js e fontes guardados junto, nada de site externo; roda todo no navegador, sem custo). A tela `Personalizador.tsx` mostra o aviso "Em testes / protótipo" e a moldura; dentro do app a moldura copia as cores e a fonte do tema e acompanha a troca de tema.
- Sugestões e problemas: o botão da tela usa a mesma janela do "Pedir ajuda" (`PedirAjuda` em `VersaoApp.tsx`, agora com assunto opcional) e vira ticket na Área administrativa > Ajuda, com a tela "personalizador · Sugestão de melhoria" ou "personalizador · Problema". Sem tabela nova.
- Menu: Mais opções > Produzir, com o selo "Em testes" (`selo` em `Menu.tsx`, vale para os três menus). Plano: `personalizador` no `PLANO_MINIMO` (Pro) e na tabela de planos.
- Aros de caneca guardados: reto (94,5 × 22,1 mm) e cônico (94,5 × 26 mm), com textura, e o "Aro ajustável (em teste)" com base fixa e topo por medidas, predefinições Reto e Cônico e o anel de teste de 3 mm. Detalhes das medidas no documento do Projeto "claude/makermolde.md".
- Nome: provisório "Personalizador" (uma constante, `NOME_PERSONALIZADOR`); o dono escolhe o nome final.
- Limite conhecido: a página do gerador fica acessível pelo endereço direto (a trava do Pro é na tela do app). Aceito enquanto é protótipo.
- Depois: passar o gerador para os componentes do app quando sair dos testes; modo chaveiro (texto em cima de peça plana, com o mesmo lote por mesa); cores gravadas no .3mf, se o fatiador ler.

## Ficha de impressão do G-code (13/12/2026, aprovada pelo dono)
- O importador lê também a configuração que o fatiador grava no fim do G-code (bloco CONFIG_BLOCK do Orca, Anycubic Slicer Next e Bambu; `prusaslicer_config` no PrusaSlicer): perfis (impressão, filamento, impressora, bico, mesa), qualidade, resistência, velocidade, temperaturas e ventoinha, suporte, brim, retração e Z-hop, o tempo nos 3 modos e a lista do que foi ajustado em relação ao perfil do fatiador. Valores por slot vêm do filamento usado. `domain/fichaImpressao.ts`, com teste num trecho de G-code real do dono (`domain/__fixtures__/anycubic-kobra-x-petg.gcode`: só cabeçalho e configuração, sem movimentos).
- Aparece como "Como imprimir (do G-code)", fechado com um resumo (camada · paredes · preenchimento · bico), na Calculadora depois de importar, em cada parte do Produto e na ficha de leitura do produto ("Como imprimir", por parte). Guardada dentro do cálculo/parte (`produtos.entrada`, jsonb): sem coluna nova nem migração. Não entra no custo.
- Corrigido: o tempo que o fatiador põe no nome do arquivo ("_3h29m57s") saía no nome da parte.
- Pronto e testado, falta tela: `diferencasFicha` (o que mudou entre duas fichas), para comparar versões do produto. Depois.
- Filamentos (13/12): dicas "GTMax3D PLA Speed+" (`gtmax3d-pla-speed-plus`) e "PLA+ Silk dourado" (`pla-plus-silk-dourado`), a testar. Perfis criados no Anycubic Slicer Next da Kobra X; temperaturas e mesa são ponto de partida (estimativa) até a torre de temperatura. Silk mantém fluxo, ventoinha e retração do perfil Anycubic PLA Silk.

## Período de lançamento e limites por dia (13/12/2026, aprovado pelo dono)
- Regras, custos e tabela em `docs/PLANO_COBRANCA.md` (seção 10). Lançamento até 31/01/2027: todos como Pro (`plano_efetivo` olha `config_sistema.periodo_lancamento`; o dono muda a data em Área do dono > Configurações). Faixa "Lançamento" no app (fecha por aparelho).
- Limites por dia: Grátis 3 Personalizador, 3 G-code, 5 anúncios; Comunidade 10 Personalizador, 20 anúncios; Pro sem limite. Conta no banco (`uso_diario` + `usar_recurso`, ninguém escreve direto); o app pergunta antes da ação (`usoDiario.ts`) e mostra "2 de 3 hoje" ou o aviso do limite. Sem conta, na demonstração ou se a nuvem falhar: não limita.
- G-code e Personalizador passam a existir em todos os planos (com limite); Achados abre para todas as contas.
- Migração `20261213020000_lancamento_e_uso_diario.sql` com teste (`supabase/rls20.test.ts`); os testes das regras de depois do lançamento apagam a data no começo (rls9, rls10). Aplicada no banco em 27/12/2026, com autorização do dono.

- 14/12 (dono: janela de sugestões fora do padrão): `PedirAjuda` passou para o padrão das janelas com chamada, o mesmo topo do Instalar app (classes `janela-*`, antes `instalar-*`): ícone + chamada + vantagens, tipo em abas de pasta (`Abas`), texto em `Fld`, rodapé Fechar / WhatsApp / Enviar. Vale também para o Pedir ajuda comum. `a.botao` passou a ter visual de botão no app todo (antes só na ficha; em janela aparecia como link sublinhado).
- 14/12 (dono: esqueceu a costura e apareceu uma linha embaixo do nome): o .3mf do Personalizador já sai com a costura pintada nas costas da peça, do lado oposto ao nome (faixa de ±1,2° em +Y, parede de fora e de dentro, altura toda; atributo `paint_seam="4"` = "obrigar costura aqui", o mesmo que o pincel de costura do Orca/Bambu/Anycubic grava). Vale para o .3mf de um nome, o lote e o anel de teste; o nome não recebe pintura. O STL não tem como levar isso. A confirmar no Anycubic Slicer Next: a ferramenta de pintar costura deve mostrar a faixa pintada atrás.
- 14/12 (dono): o Personalizador abre numa tela de modalidades com botões grandes, o mesmo componente do Início (`GradeAtalhos.tsx`; a grade do Início passou a usar ele, classe `.grade-atalhos`). Cada modalidade tem endereço próprio (`#/personalizador?m=chaveiro`) e abre o gerador com `?modo=...`; modalidade nova = mais uma linha em `MODALIDADES` (`Personalizador.tsx`). As sugestões levam a modalidade junto ("personalizador / chaveiro · Problema").
- Modalidade Chaveiro: formas prontas (retângulo 50 × 25, quadrado, losango, círculo, estrela, coração; cantos arredondados onde faz sentido) ou a imagem da pessoa em SVG (formas preenchidas; proporção mantida). Espessura 3 mm, furo de 4 mm com o centro a 5 mm da borda (esquerda, em cima ou direita) e sempre uma borda de 2,5 mm em volta, que vira orelhinha em pontas finas (união e corte de contornos com polygon-clipping, guardado em `public/ferramentas/personalizador/lib`). O nome vai em cima, no lugar com mais folga longe das bordas e do furo, e diminui sozinho até caber com 1,5 mm de folga (pode desligar). Mesmo lote por mesa (12 por arquivo de partida), mesma costura pintada atrás, mesmas fontes e cores. Medidas de partida são hipóteses do dono a confirmar na impressão.
- 14/12 (dono: o Personalizador tem que aparecer no Início, destacado): atalho em linha inteira no fim da grade "O que você quer fazer?", com borda e fundo verdes suaves e o selo "Novo" (opção `largo` do `GradeAtalhos`, para qualquer novidade futura). Não tira o lugar dos 8 atalhos de antes.
- 14/12 (dono: imprime os aros com preenchimento 10% Cúbico Adaptativo): virou o padrão do Personalizador, e o .3mf pode levar a configuração junto ("Configuração de impressão", em teste, ligada de partida): preenchimento por objeto (`sparse_infill_density`, `sparse_infill_pattern`) e filamento por peça (peça no slot 1, nome no slot 2, escolhíveis) no `Metadata/model_settings.config`, o mesmo formato que o Anycubic Slicer Next grava (conferido no projeto `caneca-flamengo-aros.3mf` do dono, mesa da Kobra X 260 × 260). Para o fatiador ler, o Application leva a marca de formato `BambuStudio-` e as peças vão centralizadas na mesa de 260 mm. Desligando a opção, o arquivo sai simples como antes. Escolhas guardadas no navegador. A confirmar no fatiador do dono.
- 14/12 (dono aprovou): em Peças redondas, a lista "Modelo" virou três botões com desenho, Reto · Cônico · Personalizado (os dois primeiros são os aros aprovados; o Personalizado abre as medidas do ajustável, com "Começar do Reto/Cônico"), e um link pequeno para usar o próprio arquivo. Teste de encaixe para canecas e copos variados, em qualquer aro (aprovado, personalizado ou arquivo da pessoa): anel do topo (encaixe do copo) ou da base (encaixe na caneca), altura de 1,5 a 8 mm (3 de partida, uns 5 g), cortado do próprio aro com a biblioteca Manifold (corte exato e fechado; `lib/manifold.js` e `.wasm`). Não conta no limite do dia. Perfis salvos com nome sugerido (`aro-conico-boca80-1-alt26`) ficam para depois: falta o dono decidir se guarda na conta ou no navegador.

## Personalizador no padrão visual do app (14/12/2026, pedido do dono)
- Dentro do app (moldura, classe `.embed` do gerador em public/ferramentas/personalizador/index.html), o gerador passa a usar o acabamento do app: seções em passos numerados como a Calculadora, separadas por linhas finas; campos e botões com as bordas, cantos de 6 px e cores do tema (as variáveis --label, --line-strong, --soft, --display e --raio também vêm do app agora). Aberto sozinho (fora do app) ele continua como antes.
- Menu: o selo "Em testes" não quebra mais no meio; se não cabe ao lado do nome, desce inteiro para a linha de baixo.
- 14/12 (dono: "perfis na conta"): perfis do Personalizador na tabela `perfis_personalizador` (migração `20261214010000_perfis_personalizador`, aplicada no makercusto-novo em 14/12): da oficina (`dono_efetivo`, o sócio vê os mesmos), até 100, nome único por tipo (salvar com o mesmo nome substitui), medidas em `dados` (jsonb). No aro Personalizado: "Salvar como perfil" com o nome sugerido no padrão do dono (`aro-conico-boca80-1-alt26` = tipo + boca interna + altura; `domain/perfisPersonalizador.ts`, com teste), que acompanha as medidas até a pessoa mudar o nome. Os perfis viram botões ao lado de Reto, Cônico e Personalizado; tocar carrega as medidas; "Excluir este perfil" pede um segundo toque. O gerador fala com a conta pela tela do app (`window.__makercustoPerfis`, ligado em `Personalizador.tsx` só com conta e nuvem); fora do app aparece só o aviso.
- 14/12/2026 (Dicas, SEO): páginas públicas e home ganham imagem de compartilhamento (`public/marca/og-makercusto.png`, 1200 × 630, com og:image e twitter:card) e dados estruturados (home: WebApplication grátis; dica: Article). `robots.txt` bloqueia `/ferramentas/` (Personalizador é do Pro). Sitemap e robots já eram gerados no build; falta o dono enviar o sitemap no Search Console.
- 14/12/2026 (dono: "a página inicial é a landing"): a página inicial sem conta virou landing em volta da calculadora. Topo: faixa do lançamento (só enquanto `config_sistema` disser), título, "Calcular agora" (rola até a calculadora, `#inicio-calc`), "Entrar com Google, grátis" e 3 provas curtas. Depois da calculadora: o que a conta faz (6 cartões com o plano de cada recurso), como funciona (3 passos), planos, Fundadores com o e-mail da lista de espera, últimas dicas, dúvidas comuns e chamada final. Só recursos que já existem no app.
- Cartões dos planos num componente só (`CartoesPlanos` em `Planos.tsx`), usado na tela Planos e na página inicial; preço e 3 destaques vêm de `PLANOS` em `domain/planos.ts`. Preço e vagas de Fundador de partida em `FUNDADOR_PADRAO` (`domain/fundadores.ts`).
- 14/12/2026 (Dicas, dono: "o app vai ser usado no Brasil"): caminhos e nomes do fatiador nas dicas passaram para o português do Brasil, com os nomes da tradução oficial do OrcaSlicer (pt_BR), a mesma família do Anycubic Slicer Next e do Bambu Studio. Ex.: Processo › Qualidade › Costura, Placa PEI Texturizada, Borda (brim), Cavilha, Pino, Plugue. Onde o fatiador do dono mostra o termo em inglês mesmo em português (Special layers), ficou em inglês. Os ids e endereços das dicas não mudaram.
- A busca das dicas ainda acha pelo nome em inglês (`NOMES_EN` em `src/dicas.ts`), para quem usa o fatiador em inglês.
- Depois: opção de idioma do fatiador (português ou inglês) nas dicas, usando o `NOMES_EN` como base. Refazer os prints `interface-shells.png` e `ironing.png` com o fatiador em português.
- 14/12/2026 (dono): contador dos Fundadores "0/100" na página inicial e em Planos (`ContadorFundadoresView` em `Planos.tsx`, textos em `domain/fundadores.ts`), fila única por ordem de interesse e prazo para assinar quando a venda abrir. Regra em `docs/PLANO_COBRANCA.md`, seção 11. Botão da página inicial: "Reservar minha vaga", com a posição na resposta (vaga nº X de 100 ou nº Y da lista de espera). Banco: `contador_fundadores()` (só números, aberto a visitantes) e `entrar_interesse_fundador(email)`, migração `20261214020000_contador_fundadores.sql` com teste (`supabase/rls21.test.ts`). Migração aplicada no makercusto-novo em 14/12 (autorizada pelo dono), com o prazo de 7 dias confirmado; conferido: visitante lê só os números (100 vagas, 1 interessado na hora), a fila com e-mails fica fechada.
- 14/12/2026 (dono): contador dos Fundadores "0/100" na página inicial e em Planos (`ContadorFundadoresView` em `Planos.tsx`, textos em `domain/fundadores.ts`), fila única por ordem de interesse e prazo para assinar quando a venda abrir. Regra em `docs/PLANO_COBRANCA.md`, seção 11. Botão da página inicial: "Reservar minha vaga", com a posição na resposta (vaga nº X de 100 ou nº Y da lista de espera). Banco: `contador_fundadores()` (só números, aberto a visitantes) e `entrar_interesse_fundador(email)`, migração `20261214020000_contador_fundadores.sql` com teste (`supabase/rls21.test.ts`). Sem a migração aplicada, o contador não aparece e o e-mail entra na lista como antes.
- 14/12/2026 (Dicas, dono aprovou o protótipo "Dica como artigo"): dica pode virar artigo para o Google. Com `intro` e `abas` na dica e `aba`/`explica`/`exemplo`/`padrao` nos ajustes, a página pública mostra: título, abertura, botão "Já sei, quero só o checklist", "Esta dica mexe em N lugares", sintoma, por que acontece, uma seção por aba que muda (para que serve, exemplo, onde fica), o checklist resumido agrupado por aba (com o aviso de que só aparecem as abas que mudam), dúvidas e o índice "Nesta página" ao lado (embaixo no celular). Dados estruturados: Article + BreadcrumbList. Sem esses campos, a dica continua só card. Tudo sai dos mesmos dados: artigo, checklist e card do app (`ArtigoDica`, `ExplicacaoAjustes`, `CardDica` em `Dicas.tsx`; `agruparAjustes` em `dicas.ts`). No app, o card ganha "Explicação de cada ajuste".
- Piloto: "Peça mais resistente" (só os ajustes que já existiam; sem valores novos nem "padrão de fábrica", que precisam ser conferidos). Depois: converter as outras dicas, começando pelas publicadas; prints por aba em português.
- 14/12/2026 (Dicas, dono: "continue"): mais 13 dicas publicadas viraram artigo (peça não gruda, peça soltou/filamento, cantos levantando, pé de elefante, superfície lisa, topo liso, logo com detalhe fino, costura, fios na logo, linhas de camada, Onyon Marble, GTMax Speed+, PLA+ Silk). Só ganharam texto (abertura, abas e para que serve cada ajuste); nenhum valor mudou. Ficaram só no card: as 7 "Criar e vender com IA" (são passos de conversa, não abas do fatiador) e as de várias opções (placa e temperatura por filamento, curvar logo), que precisam de um artigo por opção. Um teste garante que dica com artigo tem aba e explicação em todo ajuste.
- 15/12 (dono: o teste saiu com 82,6 mm por dentro e o copo mede 81,5 mm por fora; tem que ficar justinho): no aro Personalizado o diâmetro interno deixou de ser fixo. Campo "Diâmetro interno (a medida do copo por fora)", padrão 81,5 mm, de 70 a 84,5 mm (abaixo do rebaixo de 85,2 mm da base). "Reto por dentro" (ligado no Reto) deixa a boca igual ao interno; no Cônico a boca é separada (80,1) e o interno afina até ela. Perfis salvos antes disso abrem com 82,6 mm, que era a medida da época. O anel de teste do topo sai com o mesmo interno (conferido: Ø 81,50 mm). Os aros aprovados (botões Reto e Cônico) não mudaram.
- 20/12/2026 (dono, ideias do troféu One Voice): ficam para depois, com proposta em `docs/PLANO_PERSONALIZADOR.md` aguardando aprovação: várias linhas de texto (botão "+ Linha", fonte, tamanho e posição por linha, linha fixa em destaque e nome embaixo no lote, encaixe automático com tamanho mínimo); plaquinha com frase grande ou lista de itens; modalidade "Ajustar peça" (cortar e aplainar, esticar faixa, trocar faixa por cilindro, adicionar disco ou anel). O caso de referência foi feito à mão fora do app (base de 18 mm e lote em duas linhas, a confirmar na impressão).
- 20/12/2026 (dono aprovou a fase 1 do `docs/PLANO_PERSONALIZADOR.md`): várias linhas de texto no Personalizador. Botão "+ Linha" embaixo dos campos do nome; cada linha nova tem texto, fonte (as mesmas, sem arquivo próprio, que fica só na linha 1), altura da letra (partida: 75% da linha 1) e posição (embaixo ou ao lado da anterior), e um botão Tirar. Com mais de uma linha aparecem: espaço entre linhas (1,8 mm), letra mínima (5 mm, hipótese) e "Diminuir as letras para caber". No lote, "O nome da lista vai na" (partida: a última linha); a linha 1 usa o texto fixo e somem separador e ordem. Encaixe nas peças redondas, só com mais de uma linha: cada fileira que passar de 150° da volta diminui até caber, sem ficar menor que a letra mínima; o bloco inteiro diminui se não couber na altura, centrado no "Centro do nome". Avisos: o que foi diminuído (também no nomes-por-mesa.txt) e "não coube nem com a letra mínima". A prévia mostra os graus da volta e avisa acima de 140°. No chaveiro as linhas diminuem juntas, como antes, até 3 mm. Uma linha só continua igual a antes. Conferido no navegador com o lote One Voice na base de 18 mm: mesmo resultado do lote feito à mão (138° no nome mais comprido).
- 20/12/2026 (dono aprovou a fase 2 do `docs/PLANO_PERSONALIZADOR.md`): modalidade "Ajustar peça" (`#/personalizador?m=ajustar`, gerador com `?modo=ajustar`, ícone `ajustar`). A pessoa envia um .3mf ou .stl e monta uma lista de ajustes, feitos em ordem com a Manifold (a mesma do anel de teste): Cortar e aplainar (altura; fica com a parte de baixo ou de cima), Esticar faixa (altura e quantos mm; repete o corte daquela altura), Trocar faixa por cilindro (de, até e diâmetro; vira cilindro maciço) e Disco ou anel (diâmetro, furo, altura; embaixo, a peça sobe, ou em cima). Depois de cada ajuste a peça volta a apoiar em Z = 0. Tocar num ajuste marca as alturas dele na prévia (disco azul transparente). Sai .3mf (uma peça, com a configuração de impressão e a costura atrás, como o resto) ou STL. Arquivo com falha na malha: aviso para consertar no fatiador. Conferido no navegador com a base original do troféu One Voice: cilindro de 0 a 12,5 mm com 60,6 mm + esticar em 5 mm por 5,5 mm deu a base de 18 mm, peça fechada; também cortar, disco e anel. Ficam para depois: tampar área, textura em faixa, sulcos de vinil e mandar a peça ajustada direto para Peças redondas.
- 21/12/2026 (dono aprovou a fase 3 do `docs/PLANO_PERSONALIZADOR.md`): modalidade "Palavra decorativa" (`#/personalizador?m=palavra`, ícone `palavra`). Palavra grande (texto, fonte, largura 180 mm, espessura 20 mm, "letras encostadas" em % da altura, partida -6%, Archivo Black) com as letras unidas numa peça só (polygon-clipping) e "Base reta" (corta o que passa da linha de baixo, para ficar em pé). A frase usa os campos do nome (fonte, altura, relevo, "+ Linha"; partida "e confie", Pacifico, 20 mm, relevo 3 mm) e tem posição (para o lado, subir/descer, giro). Três jeitos de imprimir: AMS/ACE (palavra e frase como peças do mesmo objeto), rebaixo para colar (a palavra ganha o rebaixo no formato da frase, com folga 0,2 mm e fundo 1,5 mm, e a frase sai deitada ao lado) e pausa (uma cor, frase sem afundar, pausa na primeira camada acima da palavra gravada em `Metadata/custom_gcode_per_layer.xml`, type 1, a confirmar no Anycubic Slicer Next). Onde a frase passa por um vazio da palavra: aviso de suporte ou "Preencher a palavra embaixo da frase" (ligado). Sem lote nesta versão.
- 21/12/2026 (dono): "Qualidade no topo" na Configuração de impressão, ligada de partida, vale para todas as modalidades. Grava por objeto os valores dos clones aprovados em `logos-flamengo-v1-teste.3mf`: camada 0,18; Ironing top, 10%, 0,2 mm, 60 mm/s; interface shells; topo 5 camadas / 1 mm; uma parede no topo; Arachne; topo monotonicline; paredes 150/60 mm/s. Desligando, o arquivo sai como antes.
- 21/12 (dono: defeito e fio por dentro, na parte lisa de baixo, sempre no mesmo lugar, no preto e no vermelho): a costura pintada passou a valer só na parede de FORA, atrás (face virada para fora; conferido: só raio 45,8 a 47,2 mm, a parede de dentro não recebe pintura). Por dentro a costura fica espalhada: com a configuração no arquivo vai `seam_position = random` no objeto (a pintura de fora continua mandando lá fora). Por dentro vai o copo de alumínio, ninguém vê. A confirmar na próxima impressão se o defeito some.
- 21/12 (dono: não achava onde mudar o interno; os três modos têm que ser ajustáveis): Reto, Cônico e Personalizado agora são todos o aro ajustável, cada um com o seu limite. Reto: só o diâmetro interno (reto em cima e embaixo), padrão 81,5 mm. Cônico: só a boca de cima, padrão 81,5 mm; a base fica como a original (82,6 mm por dentro embaixo, afinando até a boca), 26 mm de altura, externo do topo 90,5, cavadinha. Personalizado: tudo, começando do Reto ou do Cônico. Reto e Cônico lembram a última medida neste navegador. "Usar o arquivo original aprovado, sem ajuste" continua como opção nos dois (os arquivos de 12/12). Conferido: Reto Ø 81,50 mm em toda a altura; Cônico 82,6 embaixo até 81,53 na boca.
- 21/12 (dono: fez 4 testes e se perdia nos arquivos): o anel de teste leva a medida no nome do arquivo e no título da peça: parte, modo, diâmetro de dentro medido no próprio anel e altura (ex.: `anel-teste-topo-conico-d81-5-h3.3mf`, `anel-teste-topo-reto-original-d83-2-h3.3mf`; arquivo da pessoa = `meu-modelo`).
- 21/12 (dono: a textura do aro ajustável não era a que ele vende): a textura padrão do aro ajustável passa a ser a das canecas, copiada do aro reto aprovado (caneca-flamengo-aros.3mf, 100 repetições na volta, esticada na altura do centro). Os "pontinhos" (losangos miúdos) ficam como opção, e também "Lisa". A escolha aparece nos três modos e o Reto e o Cônico lembram a última. Perfis antigos com textura ligada abrem com a das canecas. Custo: o arquivo do aro ficou maior (~7 MB, ~710 mil triângulos) para manter os degraus finos da textura.
- depois: mais opções de textura (pedido do dono).
- 21/12 (dono: a textura copiada ainda não era idêntica; tem que ser a do arquivo aprovado, que ele vende): Reto e Cônico com "Padrão das canecas" agora usam o próprio arquivo aprovado e mudam só a parede de dentro. Reto: parede de dentro (r 41,60) vai para o diâmetro escolhido. Cônico: embaixo fica 82,6, o ajuste cresce de z 6 até a boca (z 24) e a borda arredondada da boca anda junto. Conferido: o lado de fora fica igual ao original (diferença máxima de 0,0001 mm). A textura copiada (módulo medido) fica só no Personalizado.
- 21/12 (dono): o aro também leva a medida no nome do arquivo, como o anel de teste: tipo + abertura (menor diâmetro de dentro, medido na peça). Ex.: `aro-reto-d81-5-julio-cesar.3mf`, `aro-conico-original-d80-1-...`. Vale para .3mf, STLs e o .zip do lote.

## Laboratório (21/12/2026, decisão do dono)
- O dono e o sócio dividem o trabalho: o dono segue na `main`; o sócio (UI e venda de SaaS) refaz as telas para o usuário comum, na branch `socio/ui`, só em `src/lab`.
- As telas novas ficam no mesmo app e no mesmo deploy, em `#/laboratorio` (botão no topo no computador, "Mais" no celular). O cliente não vê. Quando estiverem no ponto, viram o sistema oficial e as antigas saem.
- Por que não um segundo sistema: cálculos, banco e login são os mesmos, então uma correção vale nos dois. `src/contratoLab.ts` é a única porta de dados.
- Acesso: função `acesso_lab()` e tabela `lab_acesso` (migração `20261221230000_laboratorio`). Não dá a Área administrativa.
- "Usar dados de exemplo" abre o Laboratório com a oficina da demonstração, porque o sócio trabalha nos dados reais do dono.
- Entregas do sócio entram na `main` sem aprovação item por item, desde que fiquem em `src/lab` e passem em `npm run lab:conferir`. Dono aprova o conjunto usando.

## MakerMolde (22/12/2026, decisões do dono)
- O Personalizador vai virar o MakerMolde, produto vendido sozinho ou junto do MakerCusto. Plano, layout, texturas e impressão sugerida em `docs/PLANO_PERSONALIZADOR.md`.
- Aros da caneca saem do público: atalho "Caneca" só para o dono. "Peças redondas" passa a trabalhar com o modelo que a pessoa envia. O gerador só mostra os aros quando a tela do app avisa que é o dono (`__makercustoAros`). Isso esconde da tela, mas os arquivos dos aros continuam em `public/` e no histórico do repositório público.
- Protótipo do layout novo em `public/ferramentas/makermolde/`, aberto pelo Personalizador. Não gera arquivo.
- 22/12/2026 (noite, autorizado pelo dono): MakerMolde substitui o Personalizador no app e já gera arquivo para chaveiro, placa de mesa e letra com nome. As ferramentas antigas continuam em "Outras ferramentas" até passarem para o layout novo. Detalhes e roteiro de teste em `docs/PLANO_PERSONALIZADOR.md`.
- Depois: levar o mesmo padrão de tela para o MakerCusto inteiro, quando o MakerMolde estiver validado e se o sócio ainda não tiver feito o layout.
- Caixas no MakerMolde (22/12/2026, dono): primeira versão feita (formas, medida pela peça, empilhar, tampa, textura e embalagem no formato do chaveiro). Caixa sai numa cor só.
- Peça redonda no MakerMolde (22/12/2026): substitui a ferramenta antiga "Peças redondas". No layout antigo restam caneca (só o dono) e ajustar peça.
- Arquivos do MakerMolde com código no endereço (22/12/2026): evita tela nova com motor antigo guardado no navegador.
- MakerMolde (22/12/2026, dono): abas de pasta, no padrão do MakerCusto, numa fileira só; botão claro e escuro na barra do topo, que muda o tema do app inteiro. No computador, o painel estica e encolhe pela alça da borda; clicar nela volta ao padrão.
- Caneca no MakerMolde (22/12/2026): os aros passaram para o layout novo, só na conta do dono, com o lado de fora idêntico ao aprovado. A tela antiga fica até a nova passar na impressão.
- Ajustar peça no layout novo, aro medidor da caneca e botão de luz e sombra no MakerMolde (22/12/2026, dono).
- Embalagem do chaveiro (22 e 23/12/2026, dono): quantidade até a altura da impressora, divisão sugerida a partir do total e logo da loja na tampa. Arquivo com uma mesa cheia só, com o aviso de quantas vezes imprimir; tampas em outra mesa, se a pessoa quiser.
- App (23/12/2026, dono): botão "Aa" nos textos livres (inicial maiúscula, todas as iniciais, tudo maiúsculo, tudo minúsculo e voltar), com destaque para o nome da caneca. Nomes de cadastro ficam sem o botão, porque o app já grava em "Título".
- "Calcular preço" no MakerMolde (23/12/2026): a janela de salvar mostra o peso estimado e manda nome, peso e quantidade para a Calculadora. O peso é conta própria (paredes, topo, base e preenchimento), comparada com o PrusaSlicer em chaveiro, placa, letra, palavra, caixa, peça redonda, alfabeto e aro: diferença de até uns 15%. O tempo continua vindo do fatiador.

## Registros que o sistema ainda não guarda (24/12/2026, dono)
- Depois: **produto "em desenvolvimento"**, sem custo nem preço. Hoje a ficha exige partes para calcular, e os Achados exigem link. Primeiro caso: caneca nova para latas, em estudo e ainda não modelada. Conceito, tamanho da lata, peso, custo e preço: pendentes.
- Depois: **compra pendente** (quero comprar, ainda não comprei), fora do Financeiro. Hoje toda compra vira lançamento. Primeiro caso: placa PEI lisa da Kobra X, código S010329, Anycubic Brasil, versão "Kobra S1", R$ 229,00 com frete grátis. Precisa chegar até 2 ou 4/01/2027. Não comprada.

## Minha pasta, no MakerMolde (24/12/2026, pedido do dono)
- Só na conta do dono por enquanto. Página `public/ferramentas/makermolde/pasta.html`; contas em `pasta.js` (teste: `src/makermolde.pasta.test.js`).
- Abre uma pasta do computador (Chrome e Edge no computador) e mostra cada STL e 3MF com foto: a de dentro do 3MF ou uma desenhada na hora. Nada é enviado. No iPad e no celular, só "Escolher arquivos".
- As escolhas (fica, em dúvida, não fica, nome, categoria, teste, anotação) ficam em `catalogo-makermolde.json`, dentro da própria pasta. A tela não move nem apaga arquivo.
- Peça com marca registrada recebe o selo "Marca": uso só do dono.
- Organização das peças (24/12/2026, dono): a pasta diz a etapa (À venda, Próximas a vender, Falta licença, Clientes e pedidos, Só meu, Arquivo, Artes e fontes); dentro dela, o tipo da peça com um símbolo; o aviso de venda (SEM LICENÇA, MARCA, CONFERIR) fica no começo do nome do arquivo. "Minha pasta" lê isso do catálogo e mostra etapa, tipo e selo.

## Meus modelos no MakerMolde (24/12/2026)
- Foco do dono: vender o MakerCusto com o MakerMolde, com o MakerMolde o mais funcional possível. Caneca e pasta de peças esperam.
- Ao baixar, a configuração é guardada sozinha neste aparelho (IndexedDB `makermolde-modelos`): textos, medidas, cores, lista de nomes e, quando usados, a imagem, a textura e a peça da pessoa. Não guarda o arquivo gerado. Também dá para guardar sem baixar.
- Lista em "Meus modelos" (menu de modelos e tela de entrada), com miniatura, abrir, renomear, duplicar e excluir. Até 200; cheio, avisa e não apaga nada. Configuração igual não repete. Abrir pode ser desfeito.
- "Voltar este modelo ao começo" no fim do painel, também com desfazer.
- Contas em `modelos.js` (teste: `src/makermolde.modelos.test.js`). O depósito do navegador ficou num lugar só (`deposito`, em `pasta.js`), usado também por "Minha pasta".
- Conferido no Chrome: os 7 modelos de criar baixam em .3mf e STL. Falta imprimir.
- **Na conta (24/12/2026):** tabela `modelos_makermolde` (teste: `supabase/rls23.test.ts`). O aparelho continua sendo a primeira cópia; `sincronizar` (em `modelos.js`) iguala com a conta ao abrir a lista e ao guardar. Mudou em dois aparelhos: vale a mudança mais nova. Sem a tabela ou sem internet, tudo segue no aparelho.
- Imagem, textura e peça vão comprimidas, até 200 KB por modelo e 10 MB por conta, para caber no plano gratuito. Maior que isso, fica só no aparelho em que foi feita, e a tela avisa.
- A equipe da oficina vê os mesmos modelos. Duas contas no mesmo navegador não se misturam.
- Mudança no banco: o dono liberou em 24/12/2026 "quando necessária".
- 24/12/2026 (Oficina, dono): o trabalho de impressão 3D sai do projeto "Vovô do 3D" e passa para o projeto MakerCusto, para os problemas dele virarem artigos em Dicas. O caminho é o que já existia: caso na fila `docs/DICAS_DA_OFICINA.md`, depois dica "A testar", e o dono publica.

## Importação do G-code (26/12/2026, teste real com o ovo porta-cascas)
- Purga: quando o cabeçalho do fatiador troca gramas entre as cores (purga no preenchimento), a soma das cores passa a bater com o total do fatiador. A purga de cada cor fica como estimativa.
- Arquivo com várias mesas dentro de uma parte ou na Calculadora: o app pergunta qual mesa usar. Antes, usava a primeira sem avisar.
- Ficha "Como imprimir": o arquivo fatiado só traz a configuração geral. O brim ligado só na peça é detectado; o resto leva um aviso curto, que abre a explicação ao clicar (`AvisoDetalhe`).

## Frentes de chat (26/12/2026)
- Os chats do projeto passam a ser 7 frentes, a pedido do dono: Criação de Peças 3D, Dicas e SEO, Financeiro, App e Layout, MakerMolde, Marketplaces e Anúncios, Central. O Laboratório do sócio não muda.
- Motivo: juntar os assuntos em comum e evitar que dois chats mexam nos mesmos arquivos. Lista de arquivos em `docs/FRENTES.md`.
- O recurso "Deixe o Claude coordenar este projeto" foi avaliado e não será usado por enquanto.

## Layout palco (26/12/2026, pedido do dono: aplicar o desenho e deixar o outro arquivado)
- O padrão de tela do MakerMolde no app: menu no topo, painel de ajustes à esquerda e o resultado grande no centro. Desenho visto antes pelo dono em https://claude.ai/artifact/RfoDHUJtvmc2jKFmncomHa.
- O layout anterior (`classico`) continua inteiro no app. Trocar: Mais > "Usar o layout novo" ou "Voltar ao layout anterior". A escolha fica no aparelho. O código de antes dele é o commit `a63a450`.
- Uma chave só (`Layout.tsx`, `data-layout` no `<html>`): telas, formulários, cálculos e banco são os mesmos. Não criar tela duplicada para um dos layouts.
- Quem vê (27/12/2026, pedido do dono): o palco é o padrão de todas as contas e da demonstração. O clássico é provisório e deve ser removido no futuro; por isso o botão de voltar só aparece para o dono e o sócio (Laboratório). Sem conta, a página inicial continua no clássico, onde foi desenhada: antes de remover o clássico, dar a ela um desenho no palco.
- Peças: `Palco.tsx` (topo com número grande, preço em camadas, caminho do dinheiro, quadro por etapa, fila por impressora, controle de arrastar), contas em `domain/palco.ts` (com teste), estilo em `palco.css`.
- Com palco próprio: Início, Calculadora, Produto, Pedidos, Produção e Financeiro (Resumo). As outras telas recebem o menu, as cores e o painel, sem desenho novo.
- Mudou em relação ao desenho: Produto mostra o preço em camadas no lugar da peça desmontada (o app não tem imagem do produto).
- Conferido na demonstração: 24 telas em 1280, 1024, 768 e 320 px sem rolagem lateral nem erro; o clássico, no computador, igual à versão anterior ponto a ponto. Falta usar com os dados reais, no iPad e no celular.
- Depois: remover o clássico, só quando o dono decidir.

## Anúncios com prévia (27/12/2026, desenho aprovado pelo dono)
- Desenho: https://claude.ai/artifact/VTUjTTy1qr8ayeZ6QZKdsw. Com o produto aberto: montar à esquerda, preço e prévia à direita; no celular, abas Editar e Prévia. Vale nos dois layouts.
- A prévia (`PreviaAnuncio.tsx`) é aproximada: segue a ordem dos blocos de cada canal, sem logo. O que só o canal sabe (frete, parcelas, notas, loja) fica tracejado.
- Fotos: as mesmas nos dois canais, com ordem própria em cada um (a primeira é a capa). São salvas na hora; ordem, margem, título e descrição, no botão Salvar. Ordem por botões, não por arrastar, para funcionar no toque e no teclado.
- Onde ficam: pasta privada `anuncios` no Storage do Supabase, `<dono_efetivo>/<id>.jpg`, reduzidas no aparelho (lado menor até 1200 px, perto de 400 KB). Teto: 12 por produto, 200 por oficina, 600 KB cada. A lista fica em `anuncios.dados` da ficha. Migração `20261227120000_fotos_anuncios.sql`.
- Margem por canal: começa na do preço salvo no produto; a marca na régua é a meta de Canais de venda (30% de partida). `Deslizar` (Palco) ganhou `marca`.
- O pedido para a IA leva o peso da peça sem purga (`Linha.gramsPeca`). Antes levava com purga.
- Limites de título e de fotos vieram de fontes não oficiais: conferir ao cadastrar o anúncio.
- Conferido na demonstração, com as imagens do modelo 3D do ovo: 320, 390, 768, 1024, 1280 e 1400 px, sem rolagem lateral nem erro, nos dois layouts. Falta usar com foto real, na conta do dono e no iPad.
- Depois: TikTok Shop, Venda direta com argumentos; apagar as fotos quando o produto for excluído.
- 27/12/2026 (dono): botão "Como tirar as fotos" no bloco Fotos. Abre ao lado (`GuiaFotos.tsx` sobre o `PainelEspiar`): lista para marcar (a da IA ou a padrão), passo a passo com o celular e o que o canal pede. As marcas valem enquanto o produto está aberto. O campo "Fotos para tirar" saiu de "Escrever com a IA" e a lista se edita ali.

## Anúncios: aviso e histórico (27/12/2026, pedido do dono)
- Aviso "São sugestões, não garantia de venda" (`AvisoSugestao`, um lugar só): na lista de produtos e embaixo do preço, visível em Editar e em Prévia.
- "Publiquei este anúncio" guarda uma cópia (título, descrição, preço, sobra, capa) em `anuncios_publicados` (migração `20261227140000_historico_anuncios.sql`). Mudar o anúncio depois não muda o histórico. Igual ao que está no ar não entra de novo.
- Resultado: Deu certo, Mais ou menos ou Não deu certo; o que aprendeu; vendas; link; dia. "Usar este texto de novo" devolve título e descrição para o anúncio.
- Vendas: contadas nos Pedidos (mesmo produto e canal) do dia da publicação até o dia do anúncio seguinte. O número digitado vale mais, para quem não lança os pedidos do canal.
- O app só mostra os números. Não diz por que vendeu nem compara sozinho.
- Limite: a foto da capa não fica copiada; se for excluída do produto, some do histórico (que hoje mostra só texto).

## Dicas: revisão dos artigos e Search Console (27/12/2026, lote aprovado pelo dono)
- Search Console conferido: propriedade do domínio verificada, sitemap enviado em 14/12 e lido em 26/12 (30 páginas). Em 20/12: 19 páginas indexadas, 7 na fila, 1 com redirecionamento. De 13 a 25/12: 143 aparições, 2 cliques.
- Dica com várias opções vira um artigo só, no mesmo endereço, com uma seção e um checklist por opção (`titulo` e `intro` na variação, `temOpcoes`) e tabela opcional no topo (`tabela`). Primeiras: placa e temperatura da mesa, curvar logo. Não dividir em uma página por filamento: a de placa é a que mais aparece no Google (53 das 143 aparições).
- Corrigido junto: na página pública dessas duas dicas só saía a primeira opção, e os botões das outras não funcionavam.
- `tituloBusca`: título só para o Google, quando o da dica não diz o que a pessoa procura.
- Sitemap: `lastmod` passa a ser o dia real (publicação ou `atualizada` da dica, o maior). Antes, todo deploy marcava tudo como mudado no dia. Mudou o conteúdo de uma dica publicada: atualizar `atualizada`.
- Alisamento: o valor `top` do arquivo aparece como "All top surfaces" (Todas as superfícies superiores) no Orca e no Anycubic, e como "Top surfaces" no Bambu Studio (conferido no código dos dois). A dica "Superfície lisa" já estava certa e ganhou fluxo 10%, espaçamento 0,2 mm e 60 mm/s; a "Topo liso" usava um nome que não existe e explicava errado a diferença.
- Revisão dos 14 artigos: caminhos de Processo e Filamento conferidos com o código e a tradução pt_BR do Orca (só mudou Resistência › Preenchimento e o caminho do alisamento na logo). Texto corrigido em "Peça mais resistente" (100% de preenchimento é mais forte, só não compensa na maioria) e em "Cantos levantando" (tampa fechada é para ABS e ASA, não para PLA). GTMax Speed+ e Silk dourado continuam como estimativa, com aviso na página.
- Depois: página inicial está longe nas buscas de "calcular custo impressão 3d" (posição 78,5); lote próprio.

## Aro da caneca: diâmetro de fora (29/12/2026)
- Dono: com os ajustes da caneca, o aro do MakerMolde deixou de combinar. Causa medida nos arquivos: o aro saía sempre com 94,5 mm por fora. O corpo a 94% tem 93,4 mm na boca; o corpo original a 95% (padrão dos 22 times) tem 94,4 mm e casa com 94,5.
- Na aba Aro: "Corpo da caneca" (95%, o padrão, ou 94%) e "Diâmetro de fora" (92 a 96 mm). Vale para Reto, Cônico, Personalizado, anel de teste e medidor com base. Com 94,5 o arquivo sai igual ao de antes. "Arquivo original, sem ajuste" não muda.
- Só a parede de fora anda, tudo por igual. Furo, rebaixo da base e altura ficam. O diâmetro diferente vai no nome do arquivo (`fora93-4`) e em "Meus aros".
- Conferido: o aro reto de 93,4 mm com furo de 84,5 sai com as mesmas medidas do `aros-ronaldao-guerreiro-e-lobao-corpo-94.3mf`, em 10 alturas. Falta imprimir.

## Caneca completa no MakerMolde (29/12/2026, pedido do dono)
- MakerMolde > Caneca > "Caneca completa": a pessoa escolhe o caneca-<time>.3mf no computador, põe o nome, escolhe as cores (ou fica com as do arquivo) e baixa um .3mf com 3 mesas: base, corpo e aro. Só na conta do dono.
- **O modelo comprado não entra no repositório nem em `public/`** (a licença proíbe distribuir). O arquivo fica na memória da página: não vai para Meus modelos nem para a conta. Recarregou, escolhe de novo. O teste usa uma caneca de mentira.
- O arquivo novo sai do próprio projeto da pessoa (`caneca.js`): malhas, impressora e filamentos ficam iguais. Mudam o aro, as cores e o padrão de impressão do corpo e da base (0,24, giroide, 150/300/270/250 mm/s, sem aba, 3 paredes). No Avançado dá para baixar para 2 paredes.
- O diâmetro de fora do aro é escolhido pela medida da boca do corpo: 95% vai para 94,5 e 94% para 93,4 mm.
- Cor nova entra num lugar de filamento que não está em uso. Mais de 4 cores: avisa e não gera. Caixa modificadora no corpo: avisa que corta a alça.
- Peso estimado: base e corpo em 95 e 100 g, contra 91 e 102 g do fatiador.
- Conferido com o arquivo do Flamengo: base e corpo idênticos ao original, cada peça no centro da mesa, perfil sem mudança. **Falta** abrir no Anycubic Slicer Next e imprimir: o OrcaSlicer de linha de comando não abre nem o projeto original.
- 29/12/2026 (dono, depois de usar): a prévia tinha uma fresta entre corpo e base. Era só a prévia: a boca estava 1,5 mm alta. Agora vem de encostar as malhas (128,55 mm para base de 117,35). Peça girada na mesa também monta certo.
- **Fundo por dentro da base:** o arquivo comprado traz gravada a marca de outra empresa ("Universo Impresso"). Partida: "Vovô do 3D" em baixo relevo de 0,72 mm, editável; ou liso; ou como veio. É marca de quem imprime, não autoria do desenho: a licença não dá autoria. Ela não pede para manter marca nenhuma.
- **Cores na base:** pano e alça, faixa texturizada, parte de baixo e letras. Corte só na horizontal, no fim de uma camada. `interface_shells` fica 0 na base: ligado, o fatiador fecha camadas cheias em cada divisa (118 g e 4h50, contra 88 g e 3h43).
- **Medido no Anycubic Slicer Next** (Flamengo Padrão, aro com LOBÃO em outra cor): 3 paredes e aro 0,18 = 8h53 e 235 g. Base 2h53; com a faixa em outra cor, 3h01; com faixa e letras, 3h43. Corpo 3h35 com 3 paredes e 2h56 com 2. Aro 2h19 em 0,18 e 1h48 em 0,24.
- **Abaixo de 8 horas:** corpo com 2 paredes, base com 3 e aro em 0,24 = 7h36 e 199 g. Com 3 paredes no corpo, 8h16.
- **Encaixe da logo no corpo** (29/12/2026 a 01/01/2027, pedido do dono; `logos.js`): a pessoa escolhe o logos-<time>.3mf e o MakerMolde abre no corpo um rebaixo no contorno da logo. Sem logo, o corpo sai igual ao do arquivo. O arquivo das logos também fica só na memória.
  - Lugares (dono): emblema do time nos dois lados, patrocinador na frente. No Flamengo: Padrão com Adidas preta e branca, Branca com CRF e Adidas branca e vermelha, Remo com o emblema histórico e Adidas folha. Trocar o modelo troca a sugestão.
  - Partida: fundo de 0,5 mm (a base chapada das logos tem de 0,52 a 0,68), folga de 0,2 mm, lados a 105° da frente, que é onde todos os emblemas ficam fora das dobras do pano. Posição, inclinação, fundo e folga no Avançado. Avisa quando a logo passa da borda ou pega numa dobra.
  - O fundo acompanha a curva do corpo: a logo precisa ser curvada antes de colar. A logo não entra no arquivo da caneca.
  - Conferido no arquivo gerado (Flamengo Padrão): malha fechada, boca com a mesma medida, suporte desligado. **Falta** fatiar no Anycubic e imprimir para acertar a folga.

## Dicas: artigo do chaveiro (01/01/2027, pedido do dono)
- Artigo `chaveiro-verso-chapado-frente-3d` escrito a partir do caso da oficina, em "A testar". As fotos entraram no mesmo dia, com a marca do cliente liberada pelo dono. O texto não cita o cliente.
- `fotos` na dica: fotos da peça pronta, logo depois da abertura do artigo (`prints` continua no fim).
- `relacionadas` na dica: as que completam o assunto vêm primeiro em "Mais dicas" na página pública (só as publicadas), em vez de repetir o conteúdo.
- Nomes do fatiador que não deu para confirmar em português levam o nome em inglês ao lado ou estão em `docs/TAREFAS.md` para o dono conferir.

## Área de chaveiros no MakerMolde (02/01/2027, pedido do dono)
- Entrada própria "Chaveiros", com dois caminhos no mesmo modelo: **Montar chaveiro** (texto e até 4 imagens, cada uma em cima, embaixo ou de um lado) e **Minha logo vira chaveiro** (envia a logo e ela sai com borda e furo, ou em recorte exato de uma cor).
- **Verso** com texto (até 3 linhas) ou logo, rente na segunda cor: 0,4 mm, espelhado, encaixado na base, a 1 mm da borda (o chanfro tem 0,4). Avisa traço abaixo de 1 mm. Só sai com troca automática de cor; nas outras o app avisa e faz sem verso. Mexendo no verso, a prévia vira a peça.
- **Padrão:** base de 2 mm e relevo de 0,6 mm (era 3 e 1,4). Quem estava no padrão antigo passa para o novo; medida escolhida e Meus modelos não mudam.
- **Configuração "Chaveiro liso"** dentro do .3mf (`CFG_CHAVEIRO`, em `motor.js`): a aprovada na Kobra X. A tela diz que nas outras impressoras é ponto de partida.
- **Conferido fatiando no OrcaSlicer 2.5.5 com o perfil da Kobra X:** por peça o fatiador aceita paredes, Arachne, larguras de linha, velocidades e aceleração da parede externa. Ignora tudo da primeira camada (altura, linha e velocidade) e "Evitar atravessar paredes". Essas, mais temperatura, retração e purga, aparecem em "O que ajustar no fatiador", na janela de salvar. Falta conferir no Anycubic Slicer Next.
- **Menos trocas de cor:** no chaveiro liso, o relevo passa a começar em cima da base. Antes ele entrava 0,6 mm e deixava 3 camadas a mais com duas cores. Com verso: de 6 para 4 trocas e de 13min36 para 11min33 (estimativa do fatiador, 1 peça de 60 × 26 mm, sem torre de purga).
- Depois: escolher a cor de cada parte também nas imagens a mais (hoje é a cor do desenho ou uma cor só).

## Resumo de visitas para o Aurora One Hub (02/01/2027, autorizado pelo dono)
- O hub é o painel único dos projetos do dono (repositório `aurora-one-hub`). Ele busca as visitas por dia na função `resumo-hub`, que só lê `visitas_dia` e só responde com a chave do hub. Nada sobre pessoas sai daqui.
- Migração `20270102040000_resumo_hub.sql`, aplicada: leitura de `visitas_dia` só para o servidor. O app não mudou e não precisa de deploy.
- Regras em `supabase/functions/_shared/resumoHub.ts`, com testes. Se o hub cair, o Maker Custo não sente.
