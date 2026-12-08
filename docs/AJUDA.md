# Perguntas e respostas do MakerCusto

Aparece no app em Mais > Ajuda. Formato: `## Assunto`, `### Pergunta` e a resposta embaixo (parágrafos e listas com `- `; **negrito** vale).
Só entra aqui o que já funciona no app. O endereço de cada pergunta vem do texto dela: mudar o texto muda o link.

## Extrato do banco

### Como importo o extrato do banco?
No app ou site do banco, peça o extrato no formato **OFX** (às vezes chamado de Money ou Quicken). Depois, no MakerCusto:
- Vá em **Financeiro > Bancos e cartões** e desça até **Conferir extrato**.
- Toque em **Importar extrato (OFX)** e escolha o arquivo.
- O app reconhece a conta pelo banco, agência e número e confere cada linha com o que já foi lançado.

### Importei o extrato errado ou na conta errada. Como desfaço?
Vá em **Financeiro > Bancos e cartões > Conferir extrato**, escolha a conta e abra a aba **Importações**. Na linha do arquivo, toque em **Desfazer importação** e confirme.
- Saem só as linhas que entraram com aquele arquivo, com as conferências e justificativas delas.
- Os movimentos que você já tinha não mudam.
- Se você usou **Lançar** ou **Aprovar tudo** antes de desfazer, os movimentos criados continuam em Movimentos. Apague os que não servem lá.

### Se eu importar o mesmo extrato duas vezes, vai duplicar?
Não. O app guarda uma marca de cada linha do banco e só grava as novas. Ele avisa quantas linhas já estavam no app.

### O app perguntou se o extrato é desta conta. O que faço?
O arquivo é de uma conta que não está cadastrada (ou o cadastro está sem agência e número). Se for, por exemplo, sua conta pessoal, toque em **Cancelar**: ela não deve entrar na conta da empresa. Se for a conta certa, preencha banco, agência e conta em **Bancos e cartões** para o app reconhecer sozinho da próxima vez.

### O que faz o botão "Aprovar tudo"?
Serve para quem quer importar e corrigir depois. Ele pergunta uma vez e então:
- Confere as linhas que já têm um movimento sugerido.
- Cria um movimento para cada linha que sobrou, com a categoria que o app já conhece ou **A classificar**.
- Deixa os alertas abertos para você olhar.

### Como corrijo os movimentos "A classificar"?
Em **Financeiro > Movimentos**, use o filtro **Saídas** ou **Entradas**, abra o movimento e toque em **Editar**. Troque só a categoria e salve: a conferência com o banco continua. Mudar valor, data ou conta desfaz a conferência e a linha volta para A conferir.

### O que são os alertas do extrato?
São saídas sem lançamento que parecem estranhas: cobrança repetida que nunca foi lançada, duas cobranças iguais no mesmo dia, valor muito baixo (teste de cartão), compra no exterior ou tarifa. Confira no banco. Se conhece a cobrança, toque em **É nossa**. Se não reconhece, toque em **Contestar** e fale com o banco.

### Como pego o extrato OFX no Nubank?
No app do Nubank, toque no saldo da conta, depois em **Pedir extrato** ou **Exportar extrato**, escolha o período e confirme. O Nubank manda o extrato por e-mail em PDF, OFX e CSV. Use o arquivo **.ofx**.

### No iPhone, o arquivo .ofx aparece apagado ou o app ficou preso numa tela.
- Arquivo apagado: já foi corrigido. Feche e abra o app para carregar a versão nova.
- Preso numa tela sem voltar (app instalado na tela de início): deslize de baixo para cima, feche o MakerCusto e abra de novo. Os downloads agora abrem a tela de compartilhar do iPhone, sem prender o app.
- Para salvar o arquivo do e-mail: toque no anexo, depois em compartilhar e **Salvar em Arquivos**.

## Bancos e cartões

### Que saldo e que data coloco ao cadastrar a conta?
O saldo que a conta tinha no **Dia do saldo**. Para trazer o histórico pelo extrato, use o dia anterior ao primeiro movimento do extrato e o saldo daquele dia (em conta nova, quase sempre R$ 0,00). Assim o saldo de hoje sai da soma dos movimentos e bate com o banco.

### Cadastrei o saldo e ele apareceu negativo.
Abra a conta em **Bancos e cartões**, toque em **Editar** e, em **O saldo estava**, escolha **Positivo**. Negativo é só para conta no cheque especial.

## Movimentos

### Qual a diferença entre "Comprei material" e "Paguei uma despesa"?
**Comprei material** é para filamento e insumos: entra no estoque e no custo das peças. **Paguei uma despesa** é para o resto, como tarifa, frete, ferramenta ou assinatura.

### Entrou dinheiro sem pedido. Onde lanço?
Em **Financeiro > Movimentos > Entrou dinheiro**. Soma no "entrou" do mês e no saldo da conta escolhida. Venda de pedido não precisa: entra sozinha pelo pedido.

### Como mudo ou apago um movimento que veio de uma compra?
Abra o movimento e toque em **Abrir a compra**. A compra é corrigida ou excluída lá, e os movimentos dela acompanham.

## Pedidos

### Como anoto o nome ou texto que vai na peça (caneca personalizada, presente)?
No pedido, em cada item, preencha **Personalização**, por exemplo o nome que vai na caneca. Pode ser de outra pessoa, quando é presente. O item ganha as etapas **A montar**, **Montado** (o texto já está no arquivo da peça) e **Impresso**, com um botão para passar de uma para a outra.

### Onde vejo o que falta personalizar?
Em **Produção**, no quadro **Personalizar**, aparecem todas as peças com texto que ainda não foram impressas, com o botão da próxima etapa. Em **Pedidos**, o filtro **Personalizar** mostra os pedidos com peça a personalizar.

## A pagar

### O que aparece em "A pagar"?
As despesas fixas do mês (internet, energia, assinaturas), as faturas de cartão e as parcelas de compras a prazo. Quando pagar, toque em **Paguei**: aí o valor entra no "saiu" do mês.

## App e suporte

### Como deixo o MakerCusto como um app, com ícone?
No celular e no computador, o MakerCusto pode abrir como um app, numa janela própria e com ícone.
- **iPhone (Safari ou Chrome):** abra o MakerCusto, toque em compartilhar (o quadrado com a seta) e em **Adicionar à Tela de Início**.
- **Android (Chrome):** toque nos 3 pontinhos e em **Adicionar à tela inicial** (ou **Instalar app**).
- **Computador (Chrome, Mac ou Windows):** clique no ícone de instalar no fim da barra de endereço ou, pelos 3 pontinhos, em **Transmitir, salvar e compartilhar > Instalar página como app**. No Mac, para fixar: com o app aberto, clique com o botão direito no ícone do Dock e em **Opções > Manter no Dock**.
- **Mac com Safari:** menu **Arquivo > Adicionar ao Dock**.

### Como atualizo o app no celular?
Quando sai uma versão nova, aparece no topo o botão de **atualizar** (uma seta em círculo) com um ponto colorido. Toque nele: o app limpa o que estava guardado e abre a versão nova. No app instalado na tela de início, esse botão fica sempre no topo.

### Como peço ajuda e mostro qual versão estou usando?
A versão aparece no fim do menu lateral (no computador) ou no fim do menu **Mais** (no celular), por exemplo **v2026.12.07-0045**. Toque nela, escreva o que aconteceu e envie pelo app ou pelo WhatsApp. A versão, a tela e o aparelho vão junto.
