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

## Compartilhados (cuidado)
`src/App.tsx`, `src/styles.css`, `src/cloud.ts`, `package.json`, `docs/DECISOES.md`, `docs/PADROES.md`, `AGENTS.md`.

## Recados entre frentes
Pedido de uma frente para a outra. Quem resolver apaga a linha e cita no commit.
- App → Dicas (21/12/2026, dono: "as dicas não estão muito corretas"): nas dicas "superficie-lisa-relevo" e "topo-liso-ironing", conferir com o que o dono aprovou na impressão em `logos-flamengo-v1-teste.3mf` (clones, Kobra X): Ironing type "Top surfaces" (`top`, não "All top surfaces"), fluxo 10%, espaçamento 0,2 mm, velocidade 60 mm/s; Interface shells ligado; topo 5 camadas / 1 mm; uma parede só no topo; camada 0,18 mm; parede interna 150 e externa 60 mm/s. Valores completos em `docs/PLANO_PERSONALIZADOR.md` (fase 3).
