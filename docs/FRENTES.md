# Frentes de trabalho (vários chats na mesma main)

O dono usa mais de um chat ao mesmo tempo, todos na `main` (o link de teste é um só). Para um não atropelar o outro:

1. Antes de começar e antes de cada push: `git pull --rebase` e olhar "Recados entre frentes" no fim deste arquivo. Se o rebase der conflito em arquivo de outra frente, manter a versão dela e refazer só a sua parte.
2. Cada frente mexe nos seus arquivos. Nos arquivos compartilhados, mudança pequena e dita na mensagem do commit.
3. Commit começa com o nome da frente: "Peças: ...", "Dicas: ...", "Financeiro: ...", "App: ...", "MakerMolde: ...", "Vendas: ...", "Central: ...".
4. Chat novo de uma frente: ler este arquivo, o `AGENTS.md` e as últimas entradas da frente em `docs/DECISOES.md`.
5. Um chat por frente, com o título da frente. Ficou longo: abrir outro com o mesmo título. O que vale fica nos documentos, nunca só no chat.
6. Cada frente cuida também dos testes dos seus arquivos. Arquivo que não aparece em nenhuma lista é da frente 4.

Desde 26/12/2026 são 7 frentes de chat, mais o Laboratório do sócio. A antiga "App" foi dividida em 3, 4, 5 e 6; a antiga "Oficina" é a 1.

## 1. Criação de Peças 3D (antes "Oficina")
Peças do dono e de clientes: desenho, preparo de arquivos, fatiador, impressão. O problema resolvido aqui vira artigo em Dicas, no formato caso real.
- Ao resolver um problema: registrar o caso na fila, com valores reais, sem esperar o dono pedir. Antes, procurar em `src/dicas.ts` se já existe dica do assunto, para complementar em vez de repetir.
- Arquivo: só `docs/DICAS_DA_OFICINA.md` (fila). Não mexe em `src/`.
- A frente Dicas lê a fila, transforma em dica "A testar" e apaga a entrada.

## 2. Dicas e SEO
Dicas, sites úteis, páginas públicas para o Google, domínio, convites para a calculadora, afiliados e tarefas do dono.
- Arquivos: `src/dicas.ts`, `src/links.ts`, `src/Dicas.tsx`, `src/seo/*`, `scripts/gerar-paginas.mjs`, `docs/TAREFAS.md`, `docs/PLANO_ADMIN.md`, `public/dicas/*`, migração `supabase/migrations/*dicas*`.
- Também mexeu (compartilhados): `src/TesteGuiado.tsx` (aba Tarefas), `src/Abas.tsx` (opção `rolar`), `src/cloud.ts` (bloco `dicas`), o bloco "Dicas" e "Páginas públicas" de `src/styles.css`, a rota `dicas` e `qa` em `src/App.tsx`, o script `build` do `package.json`.

## 3. Financeiro
Movimentos, compras, extrato, contas, relatórios e sócios.
- Arquivos: `src/Financeiro.tsx`, `src/Compras.tsx`, `src/ItensCompra.tsx`, `src/Comprovantes.tsx`, `src/ConferirExtrato.tsx`, `src/ContasFin.tsx`, `src/Relatorios.tsx`, `src/caixa.ts`; em `src/domain/`: `financeiro`, `compras`, `editarCompra`, `comprovante`, `notaFiscal`, `conciliacao/`, `contasFin`, `dre`, `socios`; `docs/PLANO_FINANCEIRO.md`, `docs/CONCILIACAO.md`.

## 4. App e Layout
Calculadora, produto, pedidos, produção, cadastros, estoque, G-code, planos e o visual do app inteiro. Dona dos componentes compartilhados (`FormLista`, `FichaBase`, `Tabela`, `Abas`, `Campos`, `Menu`, `Janela`, `GradeAtalhos` e os demais) e de `docs/PADROES.md`.
- Outra frente precisa de componente novo ou diferente: pede em "Recados entre frentes" ou faz mudança pequena, dita no commit. Não cria uma cópia.
- Arquivos: todo o resto de `src/`, `supabase/`, `docs/QA.md` e os demais planos.

## 5. MakerMolde
A ferramenta de personalizar (antes "Personalizador"). Criar uma peça com ela é da frente 1; mudar a ferramenta é daqui.
- Arquivos: `public/ferramentas/`, `src/Personalizador.tsx`, `src/domain/perfisPersonalizador.ts`, `src/makermolde.*.test.js`, `docs/PLANO_PERSONALIZADOR.md`, `docs/FILA.md`.

## 6. Marketplaces e Anúncios
Achados, canais de venda, preço por canal, anúncios e Mercado Livre.
- Arquivos: `src/Achados.tsx`, `src/Canais.tsx`, `src/PainelCanais.tsx`, `src/PrecoCanal.tsx`, `src/SobraCanais.tsx`, `src/Anuncios.tsx`, `src/ImportarML.tsx`; em `src/domain/`: `achados`, `anuncios`, `atalhoML`, `canais`, `mercadoLivre`, `precoCanal`; `supabase/functions/ler-anuncio`, `ml-conectar`, `ml-retorno`; `docs/PLANO_MARKETPLACE.md`, `docs/PLANO_CANAIS.md`, `docs/PLANO_ESTUDIO.md`.

## 7. Central: Planejamento e Venda
Prioridades, planos, preço, cobrança e lançamento. Decide e escreve; não mexe em `src/`. O código de planos e cobrança é feito pela frente 4.
- Arquivos: `docs/FRENTES.md`, `docs/PONTAS.md`, `docs/PLANO_COBRANCA.md`, `docs/MARKETING.md` (as outras frentes também anotam nos três últimos).

## Frente Laboratório (sócio, desde 21/12/2026)
Versão nova das telas, para o app poder ser vendido a quem não é técnico. Abre em `#/laboratorio`, só para o dono e quem ele liberar (tabela `lab_acesso`).
- Arquivos: só `src/lab/`. Branch: `socio/ui`. Guia do sócio: `docs/ONBOARDING_SOCIO.md`.
- São da frente 4 (App e Layout): `src/Laboratorio.tsx` (faixa do topo e proteção contra erro), `src/contratoLab.ts` (dados entregues ao Laboratório), `src/lab.regras.test.tsx` (limites) e `scripts/conferir-lab.mjs`.
- Mudou um cálculo ou um dado do app: as telas do Laboratório acompanham, porque usam as mesmas funções. Não copiar lógica para `src/lab`.

**Trazer uma entrega para a `main` (agente do dono):**
1. `git fetch` e, na `socio/ui`, juntar a `origin/main` e rodar `npm run lab:conferir`.
2. Passou: ler a diferença, juntar na `main`, `git push` e atualizar a `socio/ui`. O dono autorizou em 21/12/2026 fazer isso sem perguntar, só nesse caso.
3. Mudou algo fora de `src/lab` ou falhou: não juntar. Explicar ao dono.
4. Ler "Pedidos para o app" em `src/lab/NOTAS.md` e contar ao dono o que foi pedido.
O deploy continua manual, feito pelo dono.

## Compartilhados (cuidado)
`src/App.tsx`, `src/styles.css`, `src/cloud.ts`, `package.json`, `docs/DECISOES.md`, `docs/PADROES.md`, `AGENTS.md`.

## Recados entre frentes
Pedido de uma frente para a outra. Quem resolver apaga a linha e cita no commit. Nos recados até 24/12/2026, "Oficina" é a frente 1 e "App" é a divisão antiga.
- App → Dicas (24/12/2026): sugestão nova no fim de `docs/DICAS_DA_OFICINA.md` (Claude 3D Builds), a testar pelo dono. Não publicar antes.
- Oficina → Dicas (22/12/2026): 5 entradas novas em `docs/DICAS_DA_OFICINA.md` (IA como especialista em preparo, encaixe com nervuras, branco por cima, torre colada, PETG com fluxo baixo). Só virar dica as aprovadas; as "a testar" esperam o dono.
- App → Oficina (24/12/2026): a pasta `Aurora One 3d - STL` mudou de organização. As peças da caneca estão em `1 À venda/🍺 Canecas e porta-latas/Flamengo, arquivos de trabalho`, os pedidos em `4 Clientes e pedidos`. O lugar antigo de cada arquivo está em `6 Arquivo/Onde cada arquivo estava, 24-12-2026.csv`.
- Oficina → MakerMolde (29/12/2026, pedido do dono): **Aro otimizado como padrão**, ainda aberto. A sugestão do aro é camada 0,18; medido no aro de duas cores do dono, 0,24 baixa de 56 para 42 trocas e de 2h20 para 1h49. Trocar o padrão só depois de o dono aprovar a peça impressa, e manter "Mais detalhe" (0,18) como opção. (A caneca completa foi feita em 29/12/2026, ver DECISOES.)
- Oficina → Dicas (01/01/2027, **pedido do dono**): artigo completo "Chaveiro com verso chapado e frente em 3D leve". Todos os valores e os porquês estão na última entrada de `docs/DICAS_DA_OFICINA.md`. Escrever já; publicar só com a foto.
- Oficina → MakerMolde (01/01/2027, **pedido do dono**): **área só para criar chaveiros.** O modelo `chaveiro` já tem texto, linhas, formas, furo, imagem ao lado do nome e peça no formato da imagem: reaproveitar. O que o dono quer:
  1. Entrada própria de chaveiros, com dois caminhos: **montar** (texto e imagens juntos, mais de uma imagem) ou **só importar a logo** e ela vira o chaveiro, como no MakerWorld (hoje sem texto ainda é preciso achar "Formato da peça" na aba Imagem).
  2. **Verso** com texto ou logo rente na segunda cor: 0,4 mm (2 camadas), espelhado, encaixado na base. Não gravado. A base hoje tem chanfro de 0,4 mm embaixo: o texto do verso tem que ficar para dentro dele. Avisar traço abaixo de 1 mm.
  3. **Frente em 3D leve** como padrão: base de 2 mm e relevo de 0,6 mm (hoje 3 e 1,4). Deixar aumentar.
  4. **Configuração padrão do chaveiro liso** (aprovada na Kobra X, hoje a sugerida é 0,18): camada 0,2; 3 paredes; topo 5; 15%; ferro 60 mm/s, passo 0,2, fluxo 10%; Arachne; linha externa 0,3, internas 0,45, topo 0,42; velocidade externa 60, interna 150, topo 150; cascas de interface; primeira camada 20 mm/s; evitar atravessar paredes. Lista inteira em `docs/DICAS_DA_OFICINA.md`. Conferir quais dessas o fatiador aceita por objeto; as que não aceitar, mais temperatura e recuo, mostrar como orientação na tela de salvar.
  5. Dizer na tela que foi aprovada na Kobra X com PLA; nas outras é ponto de partida. Com "Uma cor só", o verso rente some: avisar.
  Pronto quando o dono imprimir um de cada caminho.
