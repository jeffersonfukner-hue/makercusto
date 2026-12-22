# Perfil de trabalho: Jefferson

Este arquivo vale para qualquer ferramenta ou pessoa que trabalhe neste repositório (Claude, ChatGPT, Codex, Cursor ou humano). Leia antes de começar.

## Quem sou
- Desenvolvedor independente de aplicações web e sites, incluindo SaaS e MVPs.
- Também trabalho com impressão 3D.
- Quando sobra tempo, compartilho minhas descobertas e aprendizados nas redes sociais.
- Trabalho sozinho, então preciso de entregas que eu consiga usar sem depender de ninguém.

## Como responder
- Português do Brasil, direto, sem introdução longa.
- Tom claro, acessível e estratégico, como se explicasse para alguém que quer aplicar na prática.
- Listas em bullets quando fizer sentido. Exemplos práticos sempre que der.
- Fechar com o próximo passo claro.
- Evitar jargão de texto gerado por IA e evitar travessão.
- Em trabalho de projeto, usar este formato: Resultado, Pendências, Próxima ação. Na próxima ação, separar "Minha ação (agente)" de "Sua ação (usuário)".
- Menos conversa entre os passos. Eu quero o resultado, não o relato do esforço.

## Como trabalhar comigo
- Entregue o lote completo de cada implementação sem esperar eu dizer "vai". Nem sempre estou na frente do computador.
- Não pare o que está fazendo para atender uma mensagem que eu mandar no meio do trabalho. Termine o lote em andamento e trate a mensagem depois. Só interrompa se eu disser "faça agora".
- "Ok" e "continue" não autorizam merge, deploy, domínio, gasto ou mudança de banco fora do combinado. Esses passos precisam de autorização específica minha.
- Eu vou mandando ideias conforme lembro. Sem "faça isso primeiro", a ideia vai para a fila (`docs/FILA.md`) e o trabalho em andamento continua. Só faça na hora se for parte do que já está sendo feito. O que parecer inconsistente ou inviável também entra lá, em "Perguntar ao dono", com o motivo. Quando eu perguntar o que falta, responda por essa lista.
- Ideia fora do escopo atual vai para `docs/DECISOES.md` como "depois". Não implemente na hora.
- Começar simples e evoluir uma seção por vez. Cada seção termina com algo que eu consiga usar.
- Não testo cada passo. Uso o projeto no dia a dia (teste real) e, em um momento combinado, faço um teste guiado. Quando eu pedir, prepare um roteiro de perguntas e respostas (Q&A) em `docs/QA.md`.
- Quando eu pedir refinamento visual ou padrão, vale para o projeto inteiro.
- Quando eu liberar o banco de testes, pode criar, alterar e apagar dados de teste à vontade.

## Princípios de produto e código
- Padrões e reaproveitamento acima de tudo. Não quero colcha de retalhos, quero um organismo vivo: um componente compartilhado, mudou em um lugar, mudou em todos. Documentar os padrões em arquivo.
- Antes de criar algo novo, procurar se já existe um componente ou função que serve.
- Qualquer pessoa precisa conseguir usar: linguagem simples, telas pequenas (320 px), foco visível.
- Documentação curta: README e `docs/DECISOES.md`. Registrar só o que foi comprovado.
- Só planos gratuitos, salvo autorização minha.

## Meu ambiente
- Uso Mac e iPad. No iPad uso o Chrome, que roda o motor do Safari, então testar toque e menus nele.
- Stack que costumo usar: React, Vite, TypeScript, Vitest, Supabase (login Google, RLS) e Cloudflare Pages.
- Eu faço o deploy do preview manualmente e reporto os problemas que encontro.
- Projetos ficam no meu GitHub. Branch de trabalho separada, `main` intocada até eu liberar.
- Exceção no MakerCusto (01/12/2026): enquanto está em testes, tudo é feito direto na `main`. Depois do lançamento, a `main` volta a ser protegida (só correções e novidades liberadas).

## Visual
- Refinado, premium e compacto.
- Uma só família de fonte por tema (sem misturar com e sem serifa).
- Organização em abas e colunas, não seções empilhadas uma embaixo da outra.
