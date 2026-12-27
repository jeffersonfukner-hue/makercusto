# Padrões do MakerCusto: um organismo, não uma colcha de retalhos

Regra do projeto: **cada coisa existe em um lugar só.** Mudou ali, muda em tudo que usa. Antes de criar algo novo, procurar aqui se já existe.

## O que já é compartilhado
| Padrão | Onde mora | Quem usa |
|---|---|---|
| Campo com etiqueta, "i", "+", unidade e laranja de pendente | `Campos.tsx` (`Fld`, `Label`, `Info`) | todas as telas |
| Cadastro rápido em janela | `Campos.tsx` (`QuickForm`) e `Rapido.tsx` | Calculadora, Produto |
| Textos de ajuda | `ajuda.ts` | todas as telas |
| Cálculo de custo e de produto | `domain/` (funções puras, com teste) | Calculadora, Produto, Painel |
| Histórico por nome | `domain/versions.ts` | Produto, Painel |
| Histórico de produções (nuvem ou aparelho) | `useRegistros.ts` | Painel (Produção) |
| O que falta + busca de campo | `Pendencias.tsx` (`Pendencias`, `ListaFaltas`, `useConferir`, `irParaCampo`) e `domain/faltas.ts` | Produto, Calculadora, todos os cadastros e janelas de cadastro rápido |
| Teste guiado (QA) e Tarefas do dono | `TesteGuiado.tsx` (`AreaDono`, `TesteGuiado` com `md` e `textos`), `domain/qa.ts`; roteiros em `docs/QA.md` e `docs/TAREFAS.md` | tela #/qa (Área do dono) |
| Páginas públicas das dicas (Google) | `seo/paginas.tsx` + `scripts/gerar-paginas.mjs` (no build), reaproveitam `CardDica` | `/dicas/` e `/dicas/<id>/` |
| Números do topo de uma tela | `Numeros.tsx` | QA, Pedidos, Produtos prontos |
| Tab de campo em campo | `Teclado.ts` (`useTabEntreCampos`) | o app inteiro |
| Preço que vale por cor | `domain/consumo.ts` (`roloVigente`, `vigencias`) | Filamentos, Escolher, Produto, Painel |
| Cores, sombras, bordas | `styles.css` (variáveis de cor no `:root`; nenhuma tela usa cor solta) | tudo |
| Plano e o que ele libera | `domain/planos.ts` (`pode`, `LIMITES`, `PLANO_MINIMO`, `TABELA_PLANOS`) e gatilhos no banco | App (rotas), Produto, Calculadora, Painel, tela Planos |
| Fundadores (vagas, lista, selo) | banco `20261130130000_fundadores.sql`; tela `Planos.tsx` (`Fundadores`); texto `domain/fundadores.ts` | Planos, menu da conta |
| Ações de linha com ícone (editar, excluir, abrir, duplicar, mais, menos, mensagem, mapa, desfazer, caixa, dinheiro) | `Icones.tsx` (`ICONES`, `Acao`, `AcaoLink`); `BotaoConfirmar` com `icone`; `BotaoExcluir` já usa a lixeira | todas as listas, tabelas e cartões |
| Logo e ícone da marca | `Logo.tsx` (`Logo`, `IconeMarca`); arquivos fixos em `public/marca/` e `public/favicon.svg` | menu, aba do navegador, ícone do celular |
| Tela travada (sem conta ou sem plano) | `SemConta.tsx` (`TelaBloqueada` com `plano`) | todas as áreas travadas |
| Menu principal (lateral grafite no computador; barra de baixo com Lançar e Mais no celular) | itens e folhas em `Menu.tsx` (`MENU_PRINCIPAL`, `MENU_MAIS`, `BARRA`, `LANCAR`, `MenuPrincipal`, `FolhaLancar`, `FolhaMais`); `App.tsx` (`Nav`) só monta; ícones em `Icones.tsx`; estilo no bloco "Navegação simplificada" de `styles.css` | todas as telas |
| Quanto sobra em cada canal (um preço, todos os canais) | `SobraCanais.tsx` sobre `matrizProdutos` (`domain/canais.ts`) | Calculadora |
| Peças da ficha (topo, cartões de resumo, blocos, painel "Espiar") | `FichaBase.tsx`; a `Ficha` de `FormLista.tsx` usa o topo e os cartões; estilo no bloco "Ficha do produto" de `styles.css` | todas as fichas (cartões: Produto, Pedido, Cliente) |
| Ler o texto do banco (forma, quem, CPF/CNPJ) e classificar a linha | `domain/conciliacao/lerDescricao.ts` e `classificar.ts` | Conferir extrato (lançar e aprovar tudo) |
| DRE, plano de contas e relatórios por quem, forma e categoria | `domain/dre.ts` (contas e planilha) e `Relatorios.tsx` (tela) | Financeiro > Relatórios |
| Alertas do dia | `App.tsx` (`alertasDoDia`) + `AlertasPainel.tsx` | Painel e Início |
| Acabamento (cantos e espaço) | variáveis `--raio`, `--raio-campo` e `--espaco` no `:root` (bloco "Navegação simplificada" de `styles.css`) | todas as telas |
| Cadastro completo: documento (CPF ou CNPJ), contato, endereço com CEP automático | `CamposCadastro.tsx` (`CampoDocumento`, `CamposContato`, `CamposEndereco`, `CamposEmpresa`); regras em `domain/endereco.ts`, `domain/documento.ts`, `domain/cadastro.ts` | Clientes, Fornecedores, Canais (loja física) |
| Campo em reais (texto para centavos e volta) | `format.ts` (`paraCentavos`, `centavosTexto`) | Financeiro; as telas antigas migram quando forem mexidas |
| Extrato (rótulo e valor, com linhas de total) | classe `.extrato` em `styles.css` | Financeiro (resultado do mês) |
| Card de site útil (`CardLink`) e publicação pelo dono (dicas e sites, tabela `dicas_publicadas`) | `Dicas.tsx`, dados em `links.ts` | tela Dicas |
| Prompt pronto para IA (texto com [colchetes] marcados, Copiar e botão extra) | `Dicas.tsx` (`PromptDica` com `acao`) | Dicas "Criar e vender com IA" e Anúncios |
| Prévia do anúncio por canal (aberto e na busca) | `PreviaAnuncio.tsx`; cores fixas do canal só dentro de `.previa` | Anúncios |
| Aviso de sugestão, sem garantia de venda | `AvisoSugestao` (`HistoricoAnuncios.tsx`) | Anúncios |
| Fotos (reduzir, enviar, mostrar, baixar várias) | `fotosAnuncio.ts` (`prepararFoto`, `useFotos`), `cloud.fotosAnuncio`, `baixarArquivos` | Anúncios |
| Botões de canal com outro primeiro botão ("Todos" ou "Ficha") | `PainelCanais.tsx` (`BotoesCanal` com `primeiro`) | Canais de venda e Anúncios |
| Card de configuração (checklist de ajustes, Limpar, Ver por quê, Ver prints, variações por fatiador) | `Dicas.tsx` (`CardDica`), dados em `dicas.ts` | tela Dicas |
| Formulário + lista (lado a lado no computador, lista do tamanho do formulário com rolagem própria; clique abre ficha em leitura com "Editar"; pergunta antes de descartar alteração; item salvo pisca na lista) | `FormLista.tsx` (`useFormLista` junta tudo: modo, conferência, salvar, abrir, editar, pergunta e destaque; `FormComLista` com `larga` para formulário grande, `ListaLateral`, `Ficha`, `AcoesFicha`, `TituloLista`); estilo no bloco "Formulário + lista" de `styles.css` | Lançamentos, Compras, Contas fixas, Bancos e cartões, Sócios, Filamentos, Estoque, Impressoras, Fornecedores, Cores, Tipos, Marcas, Clientes, Canais, Achados, Produtos prontos, Pedidos, Consignação, Produção (filtros ficam em cima da lista) e Produto (sem produto aberto: cadastro + produtos; aberto: seção + lista de seções) |
| Parte reaproveitada no produto | `comPartesAtuais` (`domain/trabalhos.ts`), aviso em `AvisoPartes.tsx` | Item "Parte: X" usa sempre o custo da versão mais nova da parte; o aviso mostra a mudança de custo e de margem (Produto e Painel) |
| Texto comprido em lista | `TextoLongo.tsx`: uma linha com "…", toque abre | Conferir extrato |
| Alertas em faixa compacta | `AlertasPainel.tsx`: cartão pequeno com número e resumo; toque abre a lista. Novo alerta do Painel entra como mais um cartão | Painel |
| Área administrativa | `AreaAdmin.tsx`, `domain/admin.ts`, `cloud.admin`, `configSistema.ts` (`useConfigSistema`), `registro.ts` (`registrar`) | Mais > Área administrativa |
| Ajuda e versão | `docs/AJUDA.md` + `Ajuda.tsx` (`linkAjuda`), `VersaoApp.tsx`, `BotaoAtualizar.tsx` | Mais > Ajuda, menu, topo |
| Baixar arquivo | `baixarArquivo.ts` (celular: compartilhar; computador: download). Nunca `<a download>` direto: prende o app instalado no iPhone | Calculadora, Conferir extrato |
| Financeiro: abas e lançar | Resumo, Movimentos, A pagar, Bancos e cartões, Sócios. Lançar sempre pelos botões de Movimentos (um só lugar); compra de material abre `Compras.tsx` dentro de Movimentos | Financeiro |
| Conferência de extrato (OFX, conta reconhecida, vínculo, alertas) | `domain/conciliacao/*` (`analise.ts` junta o motor com o banco), `ConferirExtrato.tsx`, `cloud.extrato`; regras em `docs/CONCILIACAO.md` | Financeiro > Conferir extrato |
| Layout palco e clássico | `Layout.tsx` (`usePalco`, `trocarLayout`), `Palco.tsx`, `domain/palco.ts`, `palco.css`; menu em `Menu.tsx` (`MenuPalco`, `TOPO`) | o app inteiro. Mudança de tela vale nos dois: o palco só troca a arrumação |
| Tema claro e escuro (botão lua/sol) | `Temas.tsx` + bloco `:root[data-tema="oficina"]` em `styles.css` | o app inteiro |

## Checklist de todo formulário novo (conferir ANTES de entregar)
Campo novo nunca nasce solto. Para cada campo, usar o componente da lista abaixo; se não houver, criar o componente aqui e registrar.
| Campo | Componente | Regra |
|---|---|---|
| Cor | `CampoLista tipo="cor"` (`CampoLista.tsx`; `CampoCor` é o mesmo) | Uma tabela só (`cores`). Lista pronta do app (não se altera) + cores da pessoa, com "+ Cadastrar" |
| Tipo de filamento (material) | `CampoLista tipo="material"` | Tabela `materiais`. Lista pronta (PLA, PETG...) + tipos da pessoa, com "+" |
| Marca | `CampoLista tipo="marca"` | Tabela `marcas`. Lista pronta + da pessoa, com "+" |
| Fornecedor | `CampoLista tipo="fornecedor"` | Tabela `fornecedores`, com "+" |
| Categoria do estoque | `CampoLista tipo="categoriaEstoque"` | Lista pronta (`CATEGORIAS_ESTOQUE`, `domain/supply.ts`) + as usadas no estoque, com "+" |
| Categoria de despesa | `CampoLista tipo="categoriaDespesa"` | Lista pronta (`CATEGORIAS`, `domain/financeiro.ts`) + as usadas em lançamentos e contas, com "+". Lançamentos, contas fixas e itens "Outro" da compra |
| Insumo (nome) | `CampoLista tipo="insumo"` | Nomes do estoque, com "+". O novo entra no estoque ao salvar a compra |
| Data | `DateParts` (`Campos.tsx`); em janela, `QuickForm` com `kind: 'date'` | Campo DD/MM/AAAA + calendário com mês e ano. Nunca `type="date"` |
| Escolher filamento ou impressora cadastrados | `Escolher.tsx` | Primeira opção "Escolher da lista (opcional)": o valor continua digitável no campo ao lado |
| Lista que cresce dentro do formulário | "caixa de loja" (`Itens.tsx` `SecaoItens`, `MaterialCalc.tsx`): busca + números pequenos + "+" em cima, lista com editar, remover e total embaixo | Itens comprados, material por cor. Blocos com lixeira no topo e "+ Adicionar" tracejado (`Repetir.tsx`) onde a caixa não couber |
| Gráfico (barra de proporção, colunas por mês) | `Barra` e `GraficoMeses` (`Grafico.tsx`) | Análises e Painel de canais; lista em texto para leitor de tela |
| Maiúsculas e minúsculas (botão "Aa") | `Fld` com `caixa` (`CaixaTexto`, `Campos.tsx`); regra em `mudarCaixa` (`domain/texto.ts`) | Todo texto livre (nome na peça, descrição, apelido). No texto longo já vem ligado. Não usar em link, e-mail, documento nem em nome de cadastro, que o app já arruma ao salvar. Fora do React: `montarCaixa` (`caixa.ts`), usado pelo MakerMolde |
| Texto longo (observação) | `Fld` com `<textarea>` dentro | Estilo único (`.field .input textarea`); Pedidos e Achados |
| Duas ou três opções (Tipo, Total/Por cor) | `Segmentos` (`Campos.tsx`) | Altura de um campo; explicação no "i", nunca texto solto embaixo |
| Abas | `Abas.tsx` | Mesmo desenho do Financeiro, grudadas no conteúdo. Aba = seção da tela; pílula = filtro da lista |
| Ler planilha .xlsx | `lerPlanilha` (`domain/xlsxLer.ts`) | Importar ML; serve para outras planilhas (extrato, estoque) |
| Feedback de salvamento | `salvando(titulo, async (passo) => ...)` e `passo(texto)` (`salvamento.ts`), `PainelSalvamento.tsx` (montado no `main.tsx`) | Já está no `useList` (add, update, remove): toda gravação nova passa por ele. Gravação fora do `useList`: envolver com `salvando` |
| Só consulta | `fieldset.semborda disabled` + aviso `.consulta` com botão Editar | Calculadora e Produto: o que foi salvo abre travado |
| Resumo do cálculo (WhatsApp, CSV, planilha) | `domain/resumoCalculo.ts`, `domain/xlsx.ts` (`planilha`), `CompartilharCalculo.tsx` | Calculadora; para exportar outra tabela em .xlsx, monte as linhas `Cel[][]` e use `planilha` |
| Análises | `domain/analises.ts` (`ultimosMeses`, `lucroPorProduto`, `lucroPorCanal`, `destaques`, `horasPorImpressora`, `consumoPorCor`, `analiseClientes`), `Analises.tsx` | Aba Análises do Painel |
| Cliente e fornecedor ao mesmo tempo | `domain/contatos.ts` (`fornecedorDe`, `clienteDe`, pares), `TambemE.tsx` (`linhaTambem`, `BotaoTambem`, `useAbrirCadastro`) | Clientes e Fornecedores; abrir cadastro de outra tela com `ABRIR_CADASTRO` |
| Recibo e orçamento | `docPedido`, `textoDoc` (`domain/recibo.ts`), `ReciboPedido.tsx` | Ficha do pedido; impressão pela classe `imprimir-doc` no body (sai só o `.docpedido`) |
| Entregas perto e relatório de pedidos | `entregasPerto`, `relatorioPedidos` (`domain/pedidos.ts`), `EntregasPainel.tsx` | Painel e Pedidos; abrir pedido de outra tela com `ABRIR_PEDIDO` (`domain/avisos.ts`) |
| Sugestão de compra | `compraSugerida` (`domain/compraSugerida.ts`), `CompraSugeridaPainel.tsx` | Painel; usa `faltaImprimir` e `usosDoItem` da fila e `candidatos` dos rolos |
| Avisos do Painel | `avisosDoPainel` (`domain/avisos.ts`), `AvisosPainel.tsx` | Contas, faturas e sócios vencendo em 7 dias; clique abre o Financeiro na aba certa |
| Janela | `Modal` (`Janela.tsx`) | Abre no `<body>`: pode ter formulário dentro de formulário sem recarregar a página |
| Janela com chamada | `Modal` + topo `.janela-topo` (ícone ou marca, `.janela-chamada`, `.janela-vantagens`), escolhas em `Abas`, campos com `Fld`, ações no rodapé `.rowacts.modalacts` (Fechar, depois as outras) | Instalar app, Pedir ajuda e Sugestões do Personalizador (`PedirAjuda` com `assunto`) |
| Botões grandes de escolha ("o que você quer fazer?") | `GradeAtalhos` (`GradeAtalhos.tsx`) | Início e entrada do Personalizador. `destaque` = atalho principal (fundo cheio); `largo` = linha inteira com fundo suave, para novidade |
| Link com cara de botão | `a.botao` | Mesmo visual do `button` em qualquer lugar (WhatsApp, e-mail) |
| Explicação | "i" (`Info`) ao lado da etiqueta ou do título | Nada de texto de apoio repetindo o "i" |
| Aviso com detalhes | `AvisoDetalhe.tsx` | Uma linha em destaque; a explicação abre ao clicar. Para limite que a pessoa precisa saber, sem texto grande na tela |
| Botão de salvar no fim | `button.primary.salvarfim` | Largura toda, com ícone |
| Valor digitado novo em lista (ex.: loja, marca, cor na compra) | ao salvar, entra na lista da pessoa | As listas do app nunca mudam (no máximo são copiadas) |
| Lista que nasce do uso (categorias, insumo) | `definirListaDoUso` (`CampoLista.tsx`), chamado no `App` | Sem tabela própria: a lista da pessoa é o que já foi salvo; o "+" guarda o nome até salvar o registro |
| Copiar da lista pronta do app | `ListaPronta` + `copiarParaCampo` (`ListaItens.tsx`) | Fechada até buscar ou "Ver todas"; copiar leva o nome ao formulário. Cores, tipos de filamento e marcas |
| Anexar comprovante num formulário | `AnexoComprovante` (`Comprovantes.tsx`); leitura em `lerArquivo.ts` (`textoDoComprovante`) | Nova compra à vista; a fila de Comprovantes usa a mesma leitura |

## Unificações feitas (lista antiga de repetições, conferida em 29/11/2026)
- Janela e confirmação: `Janela.tsx` (`Modal`, `BotaoExcluir`, `BotaoConfirmar`). Nenhuma tela usa `confirm()` nem fundo de janela próprio.
- Listas e tabelas: `ListaItens.tsx` e `Tabela.tsx` (vira cartão no celular).
- Escolher filamento e impressora: `Escolher.tsx`. Abas: `Abas.tsx` (opção `rolar`: no celular, uma linha com rolagem lateral). Avisos: `Aviso.tsx`.
- Dinheiro e data: `format.ts`. Nenhuma tela usa `toLocaleString` direto.
- O que falta e busca de campo: `Pendencias.tsx` em todas as telas.
- Ainda só no Produto: a barra de resumo do rodapé (`SummaryBar`). Vira componente quando outra tela precisar.

## Como mudar um padrão
Alterar o componente ou a variável de CSS. As telas não repetem estilo próprio. Se uma tela precisa de uma exceção, a exceção vira uma opção do componente, não uma cópia.

## Cores e tema escuro
- O app tem só claro e escuro (decisão do dono). Para ajustar o escuro, trocar as variáveis no bloco `:root[data-tema="oficina"]` de `styles.css` (`--bg`, `--panel`, `--ink`, `--main`, `--hero-bg`...).
- Regra: **nenhuma cor escrita direto em componente ou tela**, só variáveis. E só variáveis que existem (`--panel`, `--main`, `--warn`...): variável inventada cai no valor de reserva e quebra o tema escuro (o teste em `padroes.test.ts` barra). Assim os dois temas valem para todas as telas, atuais e futuras.

## Tela organizada (padrão do dono, 08/12/2026; começou em Canais de venda)
Modelo: calculadora de preço de MDF que o dono aprovou. Valer para o app todo, tela por tela.
1. **Uma pergunta por bloco, na ordem em que a pessoa pensa** (ex.: produto → taxas do canal → resultado → faixas de preço).
2. **Resumo sempre à vista:** os 3 números que importam numa faixa fixa no topo (`.hero.resumo3`). Mexeu embaixo, muda em cima.
3. **Escolher em cima, mudar embaixo:** botões de escolha (`BotoesCanal`) no topo; a escolha vale para todas as abas e só troca as informações. Ninguém sai da tela.
4. **Só aparece o que vale para a escolha atual** (ex.: coluna Frete só se o canal cobra frete).
5. **Destaque só no que importa agora** (ex.: a faixa de taxa em que o preço cai fica marcada; o resto é referência).
Peças prontas: `.cascata` (preço menos cada parte, chip de %, lucro no fim), `.faixaspreco` (piso, alvo, mercado), `.faixastab` (tabela com a linha atual marcada).
- Aviso de versão nova (11/12/2026): a bolinha do botão de atualizar no topo pisca (`pontonovo-pisca`); com "reduzir movimento" ligado no aparelho, fica parada.
- Painéis flutuantes do topo (calculadora e notas rápidas) usam a mesma classe `calcrapida`; só um aberto por vez.
- Espaço entre o menu lateral e o conteúdo = `--espaco`, o mesmo entre as seções.
- Topo, da esquerda para a direita: Instalar app (só no navegador), atualizar, calculadora, notas, tema, foto. Botão que aparece e some fica na ponta esquerda, para não mudar a posição dos fixos.
