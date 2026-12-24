# Frentes de trabalho (vários chats na mesma main)

O dono usa mais de um chat ao mesmo tempo, todos na `main` (o link de teste é um só). Para um não atropelar o outro:

1. Antes de começar e antes de cada push: `git pull --rebase` e olhar "Recados entre frentes" no fim deste arquivo. Se o rebase der conflito em arquivo de outra frente, manter a versão dela e refazer só a sua parte.
2. Cada frente mexe nos seus arquivos. Nos arquivos compartilhados, mudança pequena e dita na mensagem do commit.
3. Commit começa com o nome da frente: "Dicas: ...", "App: ...".
4. Chat novo de uma frente: ler este arquivo, o `AGENTS.md` e as últimas entradas da frente em `docs/DECISOES.md`.

## Frente Dicas (conteúdo, Google e afiliados)
Dicas, sites úteis, páginas públicas para o Google, convites para a calculadora, afiliados, tarefas do dono e o plano do super admin.
- Arquivos: `src/dicas.ts`, `src/links.ts`, `src/Dicas.tsx`, `src/Dicas.test.tsx`, `src/seo/*`, `scripts/gerar-paginas.mjs`, `docs/TAREFAS.md`, `docs/PLANO_ADMIN.md`, `public/dicas/*`, migração `supabase/migrations/*dicas*`.
- Também mexeu (compartilhados): `src/TesteGuiado.tsx` (aba Tarefas), `src/Abas.tsx` (opção `rolar`), `src/cloud.ts` (bloco `dicas`), o bloco "Dicas" e "Páginas públicas" de `src/styles.css`, a rota `dicas` e `qa` em `src/App.tsx`, o script `build` do `package.json`.

## Frente App (sistema)
Calculadora, produto, pedidos, produção, financeiro, cadastros, planos e o resto do app.
- Arquivos: todo o resto de `src/`, `supabase/`, `docs/QA.md` e os demais planos.

## Frente Laboratório (sócio, desde 21/12/2026)
Versão nova das telas, para o app poder ser vendido a quem não é técnico. Abre em `#/laboratorio`, só para o dono e quem ele liberar (tabela `lab_acesso`).
- Arquivos: só `src/lab/`. Branch: `socio/ui`. Guia do sócio: `docs/ONBOARDING_SOCIO.md`.
- São da frente App: `src/Laboratorio.tsx` (faixa do topo e proteção contra erro), `src/contratoLab.ts` (dados entregues ao Laboratório), `src/lab.regras.test.tsx` (limites) e `scripts/conferir-lab.mjs`.
- Mudou um cálculo ou um dado do app: as telas do Laboratório acompanham, porque usam as mesmas funções. Não copiar lógica para `src/lab`.

**Trazer uma entrega para a `main` (agente do dono):**
1. `git fetch` e, na `socio/ui`, juntar a `origin/main` e rodar `npm run lab:conferir`.
2. Passou: ler a diferença, juntar na `main`, `git push` e atualizar a `socio/ui`. O dono autorizou em 21/12/2026 fazer isso sem perguntar, só nesse caso.
3. Mudou algo fora de `src/lab` ou falhou: não juntar. Explicar ao dono.
4. Ler "Pedidos para o app" em `src/lab/NOTAS.md` e contar ao dono o que foi pedido.
O deploy continua manual, feito pelo dono.

## Frente Oficina (desde 24/12/2026, dentro do projeto MakerCusto; antes, projeto Vovô do 3D)
Impressão do dono (preparo de arquivos, fatiador, Kobra X). O problema resolvido aqui vira artigo em Dicas, no formato caso real.
- Ao resolver um problema: registrar o caso na fila, com valores reais, sem esperar o dono pedir. Antes, procurar em `src/dicas.ts` se já existe dica do assunto, para complementar em vez de repetir.
- Arquivo: só `docs/DICAS_DA_OFICINA.md` (fila). Não mexe em `src/`.
- A frente Dicas lê a fila, transforma em dica "A testar" e apaga a entrada.

## Compartilhados (cuidado)
`src/App.tsx`, `src/styles.css`, `src/cloud.ts`, `package.json`, `docs/DECISOES.md`, `docs/PADROES.md`, `AGENTS.md`.

## Recados entre frentes
Pedido de uma frente para a outra. Quem resolver apaga a linha e cita no commit.
- App → Dicas (21/12/2026, dono: "as dicas não estão muito corretas"): nas dicas "superficie-lisa-relevo" e "topo-liso-ironing", conferir com o que o dono aprovou na impressão em `logos-flamengo-v1-teste.3mf` (clones, Kobra X): Ironing type "Top surfaces" (`top`, não "All top surfaces"), fluxo 10%, espaçamento 0,2 mm, velocidade 60 mm/s; Interface shells ligado; topo 5 camadas / 1 mm; uma parede só no topo; camada 0,18 mm; parede interna 150 e externa 60 mm/s. Valores completos em `docs/PLANO_PERSONALIZADOR.md` (fase 3).
- App → Dicas (24/12/2026): sugestão nova no fim de `docs/DICAS_DA_OFICINA.md` (Claude 3D Builds), a testar pelo dono. Não publicar antes.
- Oficina → Dicas (22/12/2026): 5 entradas novas em `docs/DICAS_DA_OFICINA.md` (IA como especialista em preparo, encaixe com nervuras, branco por cima, torre colada, PETG com fluxo baixo). Só virar dica as aprovadas; as "a testar" esperam o dono.
- App → Oficina (24/12/2026): a pasta `Aurora One 3d - STL` mudou de organização. As peças da caneca estão em `1 À venda/🍺 Canecas e porta-latas/Flamengo, arquivos de trabalho`, os pedidos em `4 Clientes e pedidos`. O lugar antigo de cada arquivo está em `6 Arquivo/Onde cada arquivo estava, 24-12-2026.csv`.
