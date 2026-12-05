# Pontas soltas (05/12/2026)

Ponto de partida para um chat novo: ler AGENTS.md, docs/PERFIL.md, docs/PADROES.md e este arquivo. Histórico completo em docs/DECISOES.md.

## Onde paramos (05/12, fim do chat longo)
- Main: Produto com ficha de leitura, variações e partes soltas; cálculo salvo abre travado; feedback de salvamento com log em todo o app; resumo do cálculo (WhatsApp, CSV, .xlsx); importar vendas do Mercado Livre; Análises; Equipe fase 1 (sócio pelo e-mail Google, migração aplicada).
- Branch feat/conciliacao-extrato: motor da conferência (leitor OFX, identificação, vínculo, alertas) com testes. Banco já aplicado (tabelas do extrato, recebimentos com data, tipo receita, ajustes de segurança). Falta: campos banco/agência/conta no cadastro de contas, tela "Conferir extrato" com abas e ações, extrato-demo.ofx, docs/CONCILIACAO.md. Referência: repo prefabcontrol, docs/CONCILIACAO.md.
- Equipe fase 2 (papéis) e fase 3 (pessoa física para empresa): docs/PLANO_EQUIPE.md.
- ML: "A caminho" entra como Pronto; o dono pode pedir um status "Enviado".

## Esperando o dono
- Notas que faltam do Jean (eram 15 rolos, vieram 10) e o comprovante da Kobra X (nº de parcelas e cartão do Jean). As 4 compras lançadas estão como crédito 1x provisório.
- Cor dos 2 rolos PLA+ da PGHB ("A Definir" em Filamentos).
- Teste guiado (docs/QA.md): seções 7d a 7h sem resposta.
- Fora do app: registrar o domínio makercusto.com.br, consultar a marca no INPI, confirmar a variação de logo com contorno.

## Para conversar (antes de implementar)
- Produto com partes no centro da calculadora (03/12/2026, ideia do dono): criar o produto (ex.: Troféu Microfone Antigo com Clave de Sol), registrar as partes que serão impressas (Microfone, Engate, Suporte, Clave de Sol), calcular cada parte e montar o produto final. Variações do mesmo produto (Presépio monocor x multicor) com custos próprios. "Calcular custo" vindo de um pedido sem custo deve cair nesse fluxo. Respostas do dono fechadas (04/12): impressora por parte, acabamento por parte + montagem (feito), parte reaproveitada atualiza sozinha com aviso (feito). Plano aprovado (docs/PLANO_PRODUTO.md); fases 1 e 2 feitas em 04/12; fase 5 feita em 04/12 (tabela da fila aplicada); fase 3 feita em 04/12 (falta só o suporte do G-code); G-codes do presépio para testar a leitura do suporte.
  - Respostas do dono (03/12): cada parte pode ter a sua impressora (ex.: logos na A1 Mini enquanto a caneca imprime na Kobra X), e a mesma peça pode ir para outra impressora.
  - Comparar variações lado a lado (inteiro x em partes, monocor x multicor) com insights: custo, lucro, tempo de máquina e filamento jogado fora (suporte, purga, torre). O leitor de G-code já identifica o tipo de cada trecho (;TYPE / ; FEATURE): dá para separar o suporte. Falta conferir com G-codes reais (Bambu, Orca, Cura).

## Feitos, mas só testados aqui (testar no uso)
- Variações do produto e comparação lado a lado (fase 3, sem o suporte do G-code).
- Equipamento fora do resultado do mês; um só "Nome do trabalho" na Calculadora.
- Produção por impressora (fase 5): falta imprimir dos pedidos, fila por máquina, avisos de cor, Imprimi desconta os rolos. Tabela `fila` já no Supabase.
- Produto novo: cadastro com partes nomeadas, partes "falta calcular", lista de seções ao lado e impressora por parte (fases 1 e 2 do PLANO_PRODUTO).
- Pedidos e Consignação no padrão formulário + lista.
- Acabamento por parte + montagem do produto; parte reaproveitada atualiza o produto e avisa a margem.
- Formulário + lista em todas as telas de cadastro (ficha em leitura, Editar, pergunta antes de descartar, item salvo piscando).
- Categorias (estoque e despesas) e nome do insumo na compra como lista com "+".
- Anexar comprovante direto na Nova compra (à vista).
- Copiar da lista do app em Cores, Tipos de filamento e Marcas.
- Leitura de comprovante por foto (baixa o leitor da internet na 1ª vez; aqui o download é bloqueado).
- Importar nota em XML (testado com XML de exemplo, não com um real).
- Contas e cartões, fatura do cartão e conferência com o banco.

## Próximos (combinados)
- Leitura do suporte no G-code (espera os G-codes do presépio, inteiro e em partes).

## Depois (ideias aprovadas, sem data)
- Análises, próximos blocos: comparar placas (peças por placa x purga x tempo), desperdício por configuração (esperam os G-codes do presépio para separar o suporte).
- Importar extrato do banco (OFX/CSV); levar para a nuvem contas e cartões guardados só no aparelho.
- Créditos de IA no Pro (ler notas e comprovantes difíceis), com compra de créditos extras.
- Cobrança (provedor e preço), biblioteca de fichas e catálogo de STL.
- Marketing: usar docs/MARKETING.md para landing page, tutorial e vídeo.
