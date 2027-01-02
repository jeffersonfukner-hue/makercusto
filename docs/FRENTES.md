# Frentes de trabalho (várias threads na mesma main)

Desde 01/01/2027 o dono fala num lugar só: um projeto do Claude com coordenador, que abre uma thread por frente (1 a 7) e reaproveita a que já existe. A frente 1 entrou em 02/01/2027: quando precisa dos arquivos de impressão, a thread dela roda no Mac do dono. O chat antigo dela fica só para consulta, até o coordenador avisar que não precisa mais (critérios no arquivo de passagem, no Context do projeto). Todos trabalham na `main`, sem pull request (o link de teste é um só). Para um não atropelar o outro:

1. Antes de começar e antes de cada push: `git pull --rebase` e olhar "Recados entre frentes" no fim deste arquivo. Se o rebase der conflito em arquivo de outra frente, manter a versão dela e refazer só a sua parte.
2. Cada frente mexe nos seus arquivos. Nos arquivos compartilhados, mudança pequena e dita na mensagem do commit.
3. Commit começa com o nome da frente: "Peças: ...", "Dicas: ...", "Financeiro: ...", "App: ...", "MakerMolde: ...", "Vendas: ...", "Central: ...".
4. Thread ou chat novo de uma frente: ler este arquivo, o `AGENTS.md` e as últimas entradas da frente em `docs/DECISOES.md`.
5. Uma thread por frente, com o título da frente, e no máximo 2 trabalhando ao mesmo tempo. Ficou longa: abrir outra com o mesmo título. O que vale fica nos documentos, nunca só na conversa.
   Os chats antigos não recebem trabalho novo. Recado de uma frente para outra: no fim deste arquivo.
6. Cada frente cuida também dos testes dos seus arquivos. Arquivo que não aparece em nenhuma lista é da frente 4.

Desde 26/12/2026 são 7 frentes, mais o Laboratório do sócio. A antiga "App" foi dividida em 3, 4, 5 e 6; a antiga "Oficina" é a 1.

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
