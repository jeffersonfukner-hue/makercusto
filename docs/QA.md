# Roteiro de teste guiado (Q&A)

Também dá para responder no próprio app: menu Área do dono (tarefas e QA), com a conta Google. Lá você marca e escreve, e o Claude lê.

Como usar: abra o preview no iPad (Chrome) e no computador. Siga cada bloco na ordem. Marque OK ou anote o que viu de diferente. Use dados de teste.
Cada item tem a pergunta e o resultado esperado. Rodar uma vez sem conta e outra com conta Google.

## 1. Sem conta
- [ ] Abrir o app sem entrar (janela anônima). Abre a calculadora com o aviso "Sem conta, você usa a calculadora para um cálculo rápido"? O X fecha o aviso?
- [ ] Na calculadora sem conta: não aparece "Importar G-code" nem "Salvar". No lugar do salvar aparece "Quer guardar este cálculo?" com o botão de entrar?
- [ ] O modo Avançado funciona sem conta (tempos, energia, falhas)? No Básico, aparece o quadro "No Avançado você vê também" com o botão Usar o Avançado?
- [ ] Pedidos, Produto, Painel, Canais e os Cadastros mostram a tela com o exemplo e o botão de entrar, sem nenhum dado seu? Produto mostra produtos salvos de exemplo, com o aviso de que é só demonstração?
- [ ] Dicas abre normalmente sem conta?
- [ ] Faça um cálculo sem conta e entre com Google. O cálculo continua lá, e não aparece por um instante o aviso de "entre na conta"?

## 2. Conta e tema
- [ ] Entrar com Google. O nome aparece no menu da conta?
- [ ] No iPad: o botão lua/sol troca entre claro e escuro na hora?
- [ ] O escuro fica confortável por muito tempo? O claro fica legível no sol?
- [ ] No iPad: Sair da conta. Sai de fato?
- [ ] Trocar o tema no computador. No iPad, ao recarregar, o tema acompanha a conta?
- [ ] Os dois temas estão legíveis em Painel, Dicas e Cadastros?

## 3. Cadastros
Para cada tela (Filamentos, Marcas, Cores, Fornecedores, Estoque, Impressoras):
- [ ] Cadastrar um item novo. Aparece na lista?
- [ ] O nome fica em "Título" (primeira letra maiúscula)?
- [ ] Excluir pede confirmação e remove?
- [ ] O "i" explica o campo. O "+" no fim do campo faz cadastro rápido e já seleciona?
- [ ] Filamentos: mudar o status do rolo (Novo, Em uso, Reserva, Acabou). Rolo "Acabou" some da escolha na Calculadora e no Produto?
- [ ] Filamentos: editar o "Restante" em gramas. Zero vira "Acabou"?
- [ ] Telas de 320 px (celular) sem rolagem horizontal?

## 4. Calculadora
- [ ] Preencher gramas, horas, impressora e quantidade. O resultado aparece e bate com a conta feita à mão?
- [ ] Deixar um campo obrigatório vazio. Ele fica em laranja e a lista "Corrija para ver o resultado" mostra o item?
- [ ] Tocar no item da lista leva ao campo (abre "Ajustes da oficina" no Básico, rola e seleciona)? No celular a lista aparece logo abaixo do nome e tipo?
- [ ] Salvar como Parte e como Produto final. Aparecem no Painel e no catálogo?
- [ ] Abrir um cálculo salvo. Os campos voltam como estavam?
- [ ] O resultado mostra custo, preço sugerido e, embaixo, a linha de lucro e o tempo de impressão? Os números batem com a sua conta?
- [ ] "Importar G-code" aparece como botão grande tracejado no topo, e o quadro do Avançado vem curto, depois do formulário?
- [ ] O "i" ao lado do título explica a tela, sem texto solto ocupando espaço?

## 5. Produto
- [ ] Criar produto com 2 partes e 2 cores. Importar um .gcode/.3mf preenche os pesos?
- [ ] Importar uma placa com objetos diferentes (ex.: 2 emblemas do Remo e 1 da Adidas): a janela mostra "2 × ... , 1 × ..." e "Separar em 2 partes" cria as partes com as peças por impressão certas?
- [ ] Na Calculadora, a mesma placa pede para escolher o objeto e preenche peso, tempo e peças?
- [ ] "Como nomear no fatiador" abre e explica com clareza?
- [ ] "Importar G-code" é a primeira coisa da aba Partes e da Calculadora, e o "i" explica o que é G-code?
- [ ] Importar um .gcode.3mf (projeto fatiado) traz uma parte por placa?
- [ ] Se tiver: importar .gcode do Bambu Studio, PrusaSlicer, Cura ou Creality Print traz tempo e gramas certos?
- [ ] Campos obrigatórios vazios ficam em laranja. "Ver o que falta" lista e leva ao campo?
- [ ] Preço único para várias cores: aparece quando faltam 2 ou mais preços?
- [ ] Salvar com nome repetido cria "versão 2" e mantém a anterior?
- [ ] Escolher Parte ou Produto final ao salvar.
- [ ] Nomes de partes, cores e itens comprados ficam em "Título" depois de salvar?
- [ ] A busca de campo (lupa) leva ao campo, mesmo em outra aba?

## 5b. Cadastros (Filamentos, Estoque, Fornecedores, Marcas, Cores, Impressoras)
- [ ] Salvar com campo obrigatório vazio: o campo fica em laranja, a lista "Falta" aparece acima do botão e o cursor já vai para o campo?
- [ ] Corrigir o campo: a lista some sozinha?
- [ ] Cadastro rápido em janela (o "+"): salvar vazio mostra o laranja e a lista dentro da janela, e o cursor vai ao primeiro campo?
- [ ] Filamentos: coluna "Preço vale" mostra "Vale agora" no rolo que está sendo gasto em cada cor e "Vale depois" no próximo?
- [ ] Na Calculadora e no Produto, o rolo que vale agora aparece com "· vale agora" na lista de filamentos?
- [ ] Produto: importar .gcode usa o preço do rolo que vale agora (não o da compra mais recente)?
- [ ] CEP no fornecedor: digitar o CEP preenche rua, bairro, cidade e estado e leva o cursor ao Número? CEP inexistente avisa para preencher à mão?
- [ ] CNPJ no fornecedor: com um número errado aparece em laranja ("CNPJ inválido")? Um CPF certo aceita e mostra "Pessoa física"?
- [ ] Lápis do fornecedor: edita e salva? Fornecedor antigo mostra o contato de antes como Responsável?
- [ ] O "+" de fornecedor no Filamento e no Estoque continua pedindo só o nome?

## 5c. Clientes, pedidos e produtos prontos
- [ ] Clientes: cadastrar com WhatsApp. O botão WhatsApp abre a conversa certa? Editar troca os dados?
- [ ] CPF e endereço do cliente pelo CEP. A lista mostra o endereço numa linha e o ícone de mapa abre o lugar certo?
- [ ] Antigo cliente (só com cidade): ao editar, a cidade aparece no endereço?
- [ ] Cliente no exterior: em País, escolher "Estados Unidos". Os campos mudam para endereço em linhas, cidade, estado ou região e código postal (ZIP)? A lista mostra o país no endereço?
- [ ] Pedido com frete: aparece "Quem paga o frete?". "Grátis para o cliente" tira o frete do total, mostra quanto sai do lucro e o valor aparece no Financeiro como "Frete grátis (pedidos)"?
- [ ] Pedido em dólar: escolher Moeda "Dólar", valor combinado e cotação. Aparece a estimativa em reais? Depois de converter, preencher "Valor final em reais": o total vira esse valor e aparece a "Diferença do câmbio"?
- [ ] Item de pedido digitado (sem produto salvo) e sem custo: aparece o aviso de que o lucro vai parecer maior?
- [ ] Produto > Produtos: o item digitado no pedido aparece em "Dos pedidos, ainda sem custo"? "Calcular custo" abre a Calculadora com o mesmo nome e, ao salvar, ele sai dessa lista e vira produto?
- [ ] Tentar excluir um produto que está num pedido (ou em produtos prontos ou consignação). Aparece o aviso dizendo onde ele está, e nada é excluído?
- [ ] O "+" de cliente no Pedido continua pedindo só o essencial?
- [ ] Pedidos: novo pedido com cliente da lista e com o + (cliente novo). Escolher um produto salvo preenche preço e custo?
- [ ] O total, o lucro e o a receber batem com a conta feita à mão (com desconto, frete e sinal)?
- [ ] "Avançar para..." passa pelas etapas até Entregue. Ao entregar, oferece tirar do estoque de prontos?
- [ ] Pedido com entrega vencida aparece como atrasado (em vermelho e no número do topo)?
- [ ] "Recebi tudo" zera o a receber? O WhatsApp do pedido vem com a mensagem pronta?
- [ ] Cancelar um pedido que tirou peças do estoque devolve as peças?
- [ ] Produtos prontos: cadastrar a partir de um produto salvo. +1, -1 e +10 funcionam? O aviso de estoque baixo aparece?
- [ ] Painel > Produção > Registrei esta produção: as peças entram em Produtos prontos e os itens comprados saem do Estoque de insumos? Desfazer volta tudo?

## 5d. Canais de venda
- [ ] Canais de venda > Onde vender: escolher um produto. O preço de cada canal faz sentido? O "Mínimo sem prejuízo" bate com a sua conta?
- [ ] Testar o preço R$ 82: a Shopee e o Mercado Livre avisam a zona morta?
- [ ] Meus canais: "Adicionar os sugeridos", editar a taxa de um canal com os valores do seu painel de vendedor e salvar.
- [ ] Pedido na Shopee: as taxas aparecem no resumo e saem do lucro? Com produto salvo, o preço já vem ajustado ao canal?
- [ ] Venda direta: escolher a origem (WhatsApp, Instagram). Aparece no cartão do pedido?
- [ ] "Por canal neste mês" mostra vendido, taxas e lucro por canal?
- [ ] Meus canais: editar a loja de consignação (tipo Loja física). Aparecem CNPJ, responsável, contato e endereço? Em Marketplace eles não aparecem?
- [ ] Imposto: trocar para ME (Simples) com 6%. O imposto entra no lucro dos pedidos novos?

## 5e. Consignação
- [ ] Consignação > Nova remessa: o "+" cria uma loja com a comissão. As peças saem de Produtos prontos?
- [ ] Fazer acerto: vendidas e devolvidas. O "Você recebe" bate (preço menos a comissão da loja)? As devolvidas voltam ao estoque?
- [ ] O acerto aparece como pedido entregue em Pedidos, no canal da loja, com a comissão nas taxas?
- [ ] Remessa com o acerto vencido aparece em vermelho e no número do topo?
- [ ] Excluir uma remessa devolve ao estoque o que ainda estava na loja?

## 5f. Planos
- [ ] Menu da conta > Planos mostra seu plano (Pro, a conta do dono) e a tabela do que cada plano libera, legível em 320 px?
- [ ] Conta nova (outro Google): aparece no topo "Teste do plano Comunidade: faltam 7 dias"? Pedidos e Clientes mostram "Disponível no plano Pro"? O link abre Planos?
- [ ] No plano Grátis (sem teste): ao salvar o 11º produto diferente, aparece a mensagem do limite? Salvar uma nova versão de um produto que já existe continua funcionando?
- [ ] No plano Grátis: Pedidos, Canais e Estoque mostram "Disponível no plano ..." com o link Ver planos? O Painel mostra só o Resumo?
- [ ] No plano Grátis: o Produto mostra o aviso de que importar G-code é do Comunidade?
- [ ] Planos mostra "Fundadores do Pro" com R$ 19,90 por mês, as vagas restantes e o botão da lista de espera?
- [ ] Com a outra conta (jffrsnfcknr): entrar na lista mostra a posição; sair da lista volta ao normal? O menu dessa conta não mostra Teste guiado (QA)?
- [ ] Tela Planos, na sua conta (Pro sem prazo): aparece "Sem prazo de validade" e nenhum aviso de cobrança no topo?

## 5g. Financeiro (Pro)
- [ ] Menu Financeiro abre no mês atual. As setas trocam o mês e "Voltar para este mês" volta?
- [ ] Lançar uma despesa (Embalagem, R$ 45,90). Ela aparece em Lançamentos e no Resultado, em "Saiu"?
- [ ] Digitar uma categoria nova (ex.: Cursos). Ela aparece como sugestão no próximo lançamento?
- [ ] Lançar uma retirada. Ela não entra em "Saiu", mas em "Você retirou" e "Ficou no negócio"?
- [ ] Um rolo de filamento comprado neste mês aparece sozinho em Lançamentos e no Resultado como "Filamento (compras)"?
- [ ] Pedido com sinal recebido: o valor entra em "Entrou"? Pedido da Shopee pago: a taxa aparece descontada?
- [ ] Contas: cadastrar a conta de luz com vencimento. Ela aparece no mês com "A pagar"? Depois do vencimento, "Atrasada" em vermelho?
- [ ] "Paguei" abre a janela com o valor previsto; mudar o valor e salvar. A conta fica "Paga em" e o valor entra no Resultado?
- [ ] Desfazer o pagamento volta a conta para "A pagar"?
- [ ] Editar a conta e desmarcar "Conta ativa": ela some dos próximos meses?
- [ ] Conta Comunidade: a tela Financeiro mostra o aviso de plano Pro?

## 6. Painel
- [ ] O Painel abre na aba Geral com 4 números do mês (vendido, lucro sem taxas, a receber com atrasados, lucro por hora de máquina)? Eles batem com os seus pedidos?
- [ ] Margem dos produtos (barras) e Rolos em uso (quanto resta e aviso de rolo acabando) fazem sentido?
- [ ] Os botões Registrar produção e Novo pedido, no topo, abrem a tela certa?
- [ ] Aba Resumo: últimos cálculos e custo por peça. Abrir e excluir um trabalho funciona?
- [ ] Aba Produção: mudar quantidade, prazo, horas por dia e impressoras. As 8 respostas se atualizam?
- [ ] O campo "Entrega até" muda o prazo em dias, e o prazo muda a data?
- [ ] "Ver detalhes" mostra a conta e ela confere?
- [ ] Registrar produção: a janela mostra quanto sai de cada rolo. Confirmar desconta no Filamentos (coluna Restante)?
- [ ] Rolo que zera vira "Acabou" e o próximo da mesma cor assume?
- [ ] Quando um rolo acaba, a janela avisa qual rolo assume e o novo preço por kg (ou que não há outro rolo da cor)?
- [ ] Cor sem rolo: aparece o aviso e nada é descontado dela?
- [ ] "Produções registradas" mostra o histórico. Desfazer devolve os gramas e o status?
- [ ] Com conta: registrar uma produção no iPad e ver o mesmo registro no computador (e desfazer de lá)?
- [ ] Aba Margens: destaques, lucro por hora, margem bruta e preço praticado fazem sentido?

## 7. Dicas
- [ ] A dica abre com título e resumo. "Ver passo a passo" mostra os 2 passos com imagem?
- [ ] As imagens aparecem no iPad e ficam legíveis?

- [ ] Contas: o DAS (dia 20, com "próximo dia útil" marcado) aparece vencendo em 21/12/2026, porque dia 20 é domingo?

## 7a. Compras (Financeiro)
- [ ] Financeiro > Compras: lançar a compra de filamentos do sócio (loja, "Cartão de crédito", parcelas, vencimento da fatura, "Pago por" o sócio, "Sim, devolver"). Os rolos aparecem em Cadastros > Filamentos com a loja e a marca?
- [ ] Lançar uma compra sua no cartão, em 3x, pela empresa. As 3 parcelas aparecem em Contas > "Compras a pagar", com as datas certas? O "Saiu" do mês não muda até o "Paguei"?
- [ ] Marcar "Paguei" numa parcela. Ela sai da lista e entra no "Saiu" do mês do pagamento?
- [ ] Comprar um insumo que já existe no estoque (ex.: argola). A quantidade soma e o preço atualiza?
- [ ] "Onde comprou": escolher Marketplace, Loja física, Loja online ou Direto com o vendedor. O campo seguinte muda (qual marketplace, nome da loja, site, vendedor)? No marketplace aparece "Loja no ..."? O "Link da compra" fica na lista de compras?
- [ ] Kit: insumo com quantidade 1 e "Unidades em cada" 10 (ex.: kit de 10 copos por R$ 119,99). Entram 10 no estoque a R$ 12,00 cada?
- [ ] Parcelado com juros: 12x e "Total pago com juros" R$ 127,08. Aparecem "Juros do parcelamento" R$ 7,09 e 12 parcelas de R$ 10,59 em Contas?
- [ ] "Salvar compra" mostra "Confira antes de salvar" com o resumo; "Confirmar e salvar" mostra a mensagem verde de compra salva (ou o erro em vermelho)?
- [ ] Marca e cor do filamento na compra vêm das listas prontas (com busca)? Uma marca ou cor nova digitada entra em Cadastros > Marcas ou Cores ao salvar?
- [ ] Lançar de novo um filamento da mesma marca e cor. Aparece "Última compra deste filamento" com a loja e o preço (e o link, se você colou)?
- [ ] Excluir uma compra de teste. Somem os lançamentos e os rolos não usados, e o estoque volta?

## 7b. Sócios (Financeiro)
- [ ] Financeiro > Sócios: cadastrar você e o seu sócio com 50% cada. A tabela mostra os dois e não aparece aviso de soma diferente de 100%?
- [ ] Lançamentos > "Sócio colocou": lançar os filamentos que o sócio comprou no cartão, "O que entrou: Material", "Sim, devolver", com a data do cartão. Aparece em Sócios > A devolver, com a data?
- [ ] Lançar a impressora do sócio: "Sócio colocou", "Equipamento", "Não, fica como investimento". Aparece em Investido e o "Sobrou" do mês não muda?
- [ ] Lançar as canecas como "Despesa do negócio", "Pago por: você", "Não, fica como investimento". A despesa entra no "Saiu" e o valor aparece no seu Investido?
- [ ] Em A devolver, o botão de dinheiro ("Devolvi"): devolver uma parte. O que falta continua lá, e o "Saiu" do mês não aumenta?
- [ ] Lançar uma Retirada do tipo Pró-labore para você. A Divisão do lucro do mês desconta o pró-labore e divide o resto meio a meio?
- [ ] Os textos explicam bem a diferença entre "volta" e "fica"? Algo que um sócio de outra empresa não entenderia?
- [ ] Divisão do lucro: com produções registradas no mês, aparece "Repor o material usado" com o valor do filamento gasto? A reserva (10%) e o "Para dividir" fazem sentido?
- [ ] Mudar a reserva (ex.: 20%) e clicar em "Usar esta reserva". No iPad, com a mesma conta, aparece o mesmo número?

## 7d. Bancos e cartões (Financeiro)
- [ ] Cadastrar a conta da empresa com o saldo de um dia. O "Saldo hoje" aparece igual ao informado?
- [ ] Cadastrar um cartão (só os 4 últimos números) com fechamento e vencimento. Aparece em "Cartões de crédito"?
- [ ] Nova compra com "Pago com" no cartão: a forma vira cartão de crédito e o vencimento da fatura é preenchido certo (antes do fechamento: fatura do mês; no dia ou depois: a seguinte)?
- [ ] Duas compras no mesmo cartão: em Contas aparece uma linha "Fatura ..." somando as parcelas do mesmo vencimento?
- [ ] "Paguei" na fatura escolhendo a conta: o saldo da conta cai o valor da fatura?
- [ ] Pedido com "Recebido na conta": o saldo sobe o valor recebido?
- [ ] "Conferir" com o saldo do banco: mostra se bateu ou a diferença?
- [ ] Compra no cartão de um sócio: entra como paga por ele (Sócios), sem fatura em Contas?

## 7i. Conferir extrato (Financeiro)
- [ ] Em Bancos e cartões, ao escolher o banco, o código aparece sozinho? Agência e conta salvam e aparecem na ficha?
- [ ] Em Conferir extrato, "Baixar extrato de exemplo" e depois "Importar extrato" com ele: entra e mostra quantas linhas são novas?
- [ ] Importar o mesmo arquivo de novo diz que as linhas já estavam no app (nada repete)?
- [ ] Um pedido recebido ou uma despesa com o mesmo valor e a mesma conta aparece em Conferidas sozinho?
- [ ] "Escolher o lançamento" soma e só deixa conferir quando bate com o banco?
- [ ] "Não precisa lançar" pede o motivo e a linha vai para Justificadas?
- [ ] A aba Alertas mostra a cobrança de R$ 1,99 e a duplicada de R$ 85,00? "É nossa" e "Contestar" pedem anotação?
- [ ] Desfazer conferência e Desfazer importação funcionam?
- [ ] No tema escuro, o aviso de salvamento do canto fica legível (fundo escuro, letra clara)?

## 7j. Financeiro simplificado (07/12)
- [ ] As abas agora são Resumo, Movimentos, A pagar, Bancos e cartões e Sócios. Ficou mais claro?
- [ ] Em Movimentos, os botões "Comprei material", "Paguei uma despesa", "Entrou dinheiro" e "Movimento de sócio" abrem o formulário certo?
- [ ] "Entrou dinheiro" (ex.: venda na feira, R$ 50,00, na conta Nubank) soma no "entrou" do mês e no saldo da conta?
- [ ] Os filtros Tudo, Entradas, Saídas e Compras de material mostram o que se espera?
- [ ] Num movimento que veio de uma compra, "Abrir a compra" leva direto para a compra?
- [ ] Em Bancos e cartões, o Conferir extrato aparece embaixo das contas?
- [ ] Em Conferir extrato, "Lançar" numa linha cria o movimento já conferido? Na próxima linha parecida, a categoria vem escolhida?
- [ ] "Aprovar tudo" (botão flutuante) confere tudo de uma vez? O que o app não sabia aparece em Movimentos como "A classificar"?
- [ ] Importar extrato de uma conta que não está cadastrada pergunta antes de gravar?

## 7k. Ajuda, versão e atualizar (07/12)
- [ ] Mais > Ajuda abre as perguntas, e a busca "desfazer" acha como desfazer a importação?
- [ ] A versão aparece ao lado do Sair (computador) e no fim do menu Mais (celular)?
- [ ] No app da tela de início, o botão de atualizar aparece no topo e traz a versão nova?
- [ ] Na lista do extrato, o Pix comprido aparece resumido com "…" e abre ao tocar?

## 7l. Personalização no pedido (07/12)
- [ ] No pedido, o campo "Personalização" do item guarda o nome que vai na caneca?
- [ ] A ficha mostra "A montar" com o botão "Marcar montado", e depois "Marcar impresso"? A seta volta uma etapa?
- [ ] Produção mostra o quadro "Personalizar" com o que falta, e o filtro "Personalizar" de Pedidos funciona?
- [ ] No Mac, o Chrome mostra o ícone de instalar na barra de endereço?

## 7m. Área administrativa (07/12)
- [ ] Mais > Área administrativa abre com Resumo, Usuários, Ajuda, Configurações, Tarefas e Teste guiado?
- [ ] Depois de usar o app um pouco, o Resumo mostra você em "usaram nos últimos 7 dias" e as áreas que abriu?
- [ ] Em Usuários, aparecem as contas e "Baixar planilha" abre no Excel?
- [ ] Tocar na versão, escrever um problema e "Enviar pelo app": aparece na aba Ajuda? Dá para marcar Resolvido?
- [ ] Em Configurações, escrever um aviso e salvar: a faixa aparece no topo para todos? "Fechar" some com ela?
- [ ] Trocar o WhatsApp do suporte em Configurações muda o número do botão WhatsApp em "Pedir ajuda"?

## 7c. Demonstração
- [ ] Abrir makercusto-preview.pages.dev/#/demo numa janela anônima. Abre o Painel com a oficina de exemplo e a faixa amarela "Demonstração"?
- [ ] Na demo, as telas (Produto, Pedidos, Financeiro > Sócios, Filamentos) aparecem cheias e fazem sentido para quem nunca viu o app?
- [ ] Mexer em algo na demo e recarregar a página. Volta ao exemplo? Os seus dados de verdade (na sua aba normal) continuam intactos?
- [ ] "Sair da demonstração" volta ao app normal? Sem conta, o aviso amarelo da calculadora tem o link "veja a demonstração"?

## 8. Geral
- [ ] Celular: a barra de baixo (Calcular, Produto, Pedidos, Painel, Mais) aparece em todas as telas e não cobre botão nenhum? Mais abre Dicas e os cadastros?
- [ ] Computador e iPad deitado: o menu fica na lateral, com tema e conta embaixo? Cadastros abre a lista ali mesmo?
- [ ] Botão claro/escuro (lua e sol): troca o app inteiro? No escuro, textos legíveis e botões visíveis em todas as telas? Fica guardado na conta?
- [ ] Foco visível ao navegar pelo teclado.
- [ ] Option+I (Mac) ou Alt+I num campo abre e fecha a ajuda dele?
- [ ] Tab num campo vai direto ao próximo campo (sem parar no "i" e no "+"), e depois do último chega ao Salvar? Shift+Tab volta?
- [ ] Nenhuma tela com rolagem horizontal em 320 px.
- [ ] Todas as datas do app (compra, vencimento, pedido, entrega, lançamento, acerto, "Paguei") abrem o calendário do app (mês e ano em listas, setas, dias da semana) e aceitam digitar DD/MM/AAAA?
- [ ] Computador com tela baixa: abrir Cadastros no menu lateral. A lista fica embaixo, na mesma coluna, e o menu rola (nada pula para o lado da logo nem fica cortado)?
- [ ] Logo: aparece inteiro no menu lateral e o ícone no cabeçalho do celular, na aba do navegador e ao adicionar à tela inicial do iPad?
- [ ] Textos em linguagem simples, sem termo técnico solto.
- [ ] Com conta: criar dados no iPad e abrir no computador. Os mesmos dados aparecem?

## 5e. Achados (links de anúncios)
- [ ] Cadastros > Achados: colar só o link do Mercado Livre e guardar. Aparece na lista com "Mercado Livre" e o código MLB?
- [ ] Colar só o link do MakerWorld (ou Printables) e guardar. Aparece "STL no MakerWorld"?
- [ ] Colar o link de compartilhar do Mercado Livre (meli.la/...): em 1 a 3 segundos aparecem foto, nome, preço e vendidos?
- [ ] No achado antigo, abrir e tocar "Buscar dados do anúncio". Foto, preço e vendidos aparecem na ficha e na lista?
- [ ] Guardar sem nenhum link: o app pede pelo menos um?
- [ ] Colar de novo o mesmo anúncio (mesmo vindo de outra busca): o app avisa que já está na lista?
- [ ] Abrir um achado: os links abrem o anúncio e o STL em outra aba? Trocar a situação para "Vale produzir" e usar o filtro.
- [ ] Pelo celular da equipe (convidado em Meu perfil > Equipe): guardar um link. Ele aparece na sua lista?

## 5e2. Anúncios com prévia (Ovo Porta-Cascas)
- [ ] Mais > Anúncios > Ovo Porta-Cascas: abre no Mercado Livre, com o preço e a sobra?
- [ ] Enviar 2 ou 3 fotos da peça impressa (também pelo iPad): aparecem na prévia? Sair e voltar: continuam lá?
- [ ] "Como tirar as fotos": abre ao lado (no celular, de baixo)? Dá para marcar as fotos já tiradas e seguir o passo a passo?
- [ ] Tocar numa foto e "Usar como capa": muda na prévia e na busca? Na Shopee a ordem continua a de antes?
- [ ] Arrastar a margem e tocar em "Meta": o preço muda na prévia?
- [ ] Escrever título e descrição, trocar para a Shopee sem salvar e voltar: o texto continua lá?
- [ ] Preencher medidas e material na Ficha: aparecem nas características?
- [ ] Copiar título, preço e descrição e baixar as fotos: dá para montar o anúncio no Mercado Livre só com isso?
- [ ] O aviso de que são sugestões, sem garantia de venda, está fácil de ver?
- [ ] Depois de publicar no canal, tocar em "Publiquei este anúncio": aparece no histórico do produto?
- [ ] Abrir o item do histórico, marcar o resultado e salvar: aparece também na lista geral, na entrada de Anúncios?
- [ ] As vendas contadas batem com os seus pedidos desse canal?
- [ ] Comparar a prévia com o anúncio publicado: o que ficou diferente e faz falta?

## 5f. Painel de canais
- [ ] Canais de venda abre na aba Painel? Aparece um botão para cada canal (com a cor da marca) e "Todos"?
- [ ] Em "Todos": os números batem com Painel > Análises (lucro por canal) no mesmo período?
- [ ] Tocar num canal: números, colunas dos 6 meses e os produtos que mais dão lucro nele. Faz sentido?
- [ ] No celular (320 px): os botões de canal rolam para o lado sem quebrar a tela?

## 5g. Todos os produtos em cada canal
- [ ] Canais > Onde vender: embaixo aparece a tabela com cada produto em cada canal, em verde, amarelo ou vermelho?
- [ ] Mudar a meta para 40%: as cores e o "X de Y produtos batem" mudam? Ao voltar para a tela, a meta continua 40%?
- [ ] Tocar no nome de um produto: sobe para o detalhe com aquele produto escolhido?

## 5h. Vale produzir? (Achados)
- [ ] Editar um achado do Mercado Livre e pôr gramas e horas de uma peça: aparece o cartão com taxa, custo, sobra e a cor certa?
- [ ] Trocar para "Ou um produto parecido": o custo passa a ser o do produto escolhido?
- [ ] O custo bate com a calculadora usando as mesmas gramas e horas (quantidade 1)?
- [ ] Na lista, o valor colorido de cada achado é o quanto sobra por peça?

## Como reportar
Para cada falha: tela, o que fez, o que esperava, o que aconteceu e, se possível, um print.

## 7h. Comprovantes de pagamento
- [ ] Em Financeiro > Lançamentos, importar o PDF ou a foto de um comprovante Pix lê valor, data e destino?
- [ ] A conta de onde saiu (ex.: Nubank) aparece certa?
- [ ] Ele sugere o lançamento de mesmo valor? Ligar marca como pago?
- [ ] Importar o mesmo comprovante de novo avisa que já foi importado?

## 7g. Importar nota fiscal
- [ ] Em Financeiro > Compras, "Importar nota fiscal" com o PDF de uma nota do Mercado Livre preenche loja, data, frete e itens?
- [ ] Item sem cor na nota já aparece aberto para completar?
- [ ] Escolhendo várias notas, ao salvar uma a próxima entra sozinha?
- [ ] Importar de novo uma nota já lançada avisa que ela já foi lançada?

## 7f. Nova compra com vários itens
- [ ] Lançar uma nota com 2 rolos e 1 insumo: cada item entra na lista de baixo com o total certo?
- [ ] Editar um item da lista (lápis) e remover outro (lixeira) funcionam?
- [ ] Ao salvar, os rolos aparecem em Filamentos e o insumo no Estoque?

## 7e. Padrões de campo
- [ ] Em Filamentos, Nova compra e Calculadora (Avançado por cor), o campo de cor mostra a mesma lista e deixa cadastrar uma cor nova?
- [ ] O tipo de filamento (PLA, PETG...) deixa cadastrar um tipo novo, e ele aparece nas outras telas e em Cadastros > Cores e tipos?
- [ ] Salvar um cadastro rápido (cor, item de estoque) aberto de dentro da Calculadora não recarrega a página?

## 7i. Botão "Aa" (maiúsculas e minúsculas)
- [ ] Em Pedidos, digitar um nome todo torto em Personalização e escolher "Todas Iniciais Maiúsculas" no "Aa": o nome fica certo e é salvo assim?
- [ ] Na Caneca do MakerMolde, o "Aa" muda o nome na prévia 3D?
- [ ] Em "Fazer vários nomes de uma vez", o "Aa" arruma a lista inteira?
- [ ] "Voltar como estava" traz de volta o que foi digitado?
- [ ] No iPad, a lista de opções abre e fecha sem travar?

## 7j. Aro no diâmetro do corpo (MakerMolde > Caneca)
- [ ] Escolhendo "Corpo a 94%", o rodapé mostra Ø 93,4 mm e o furo continua o mesmo?
- [ ] O anel de teste da base fica rente ao corpo, sem degrau para fora?

## 7k. Caneca completa (MakerMolde > Caneca)
- [ ] Escolhendo o caneca-<time>.3mf, a caneca aparece montada, com as cores do time?
- [ ] No Anycubic Slicer Next, o arquivo abre com 3 mesas (Base, Corpo, Aro) e as cores certas?
- [ ] Fatiando, o corpo e a base ficam com 0,24 e 3 paredes, e o tempo fica perto do que você já conhece?
- [ ] Em "Ver o fundo da base", aparece Vovô do 3D no lugar da marca antiga?
- [ ] Impressa: o aro fica rente ao corpo e a base entra sem forçar? A marca no fundo dá para ler, e o copo assenta reto?
- [ ] Em "Encaixe da logo", escolhendo o logos-<time>.3mf, aparecem o emblema nos dois lados e o patrocinador na frente? Trocando Padrão, Branca e Remo, as logos trocam junto?
- [ ] Impressa: a logo entra no rebaixo sem forçar e sem sambar? O lugar está certo? (Ajuste no Avançado: folga, fundo e posição.)
