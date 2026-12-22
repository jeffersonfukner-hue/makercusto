# MakerCusto (novo) – regras de trabalho

Leia primeiro `docs/PERFIL.md` (quem é o dono e como trabalhar com ele). Projeto novo: onboarding em `docs/ONBOARDING.md`.

1. Começar simples e evoluir uma seção por vez. Cada seção termina com algo que o proprietário consegue usar. Escopo novo entra só depois da seção atual em uso.
2. O agente barra ideias fora do escopo atual e registra em docs/DECISOES.md como "depois".
3. Sem merge, deploy, domínio, banco, migração ou gasto sem autorização específica. O deploy é manual, feito pelo proprietário.
4. Cálculos são funções puras em `src/domain`, com testes. Dinheiro em centavos inteiros. Margem (lucro ÷ preço) não é markup (lucro ÷ custo).
5. Consumo, tarifa, vida útil e perdas são hipóteses editáveis, nunca valores presumidos como oficiais.
6. Qualquer pessoa precisa conseguir usar: linguagem simples, telas pequenas (320px), foco visível.
7. Documentação curta: README e docs/DECISOES.md. Registrar só o que foi comprovado.
8. Verificar gatilhos de CI antes de push. CI não é homologação visual.
9. Entregue o lote completo sem pedir "vai". Não interrompa o trabalho por mensagem nova, salvo se o dono disser "faça agora".
10. Todo formulário novo segue o checklist de campos de `docs/PADROES.md` (cor, tipo de filamento, marca, fornecedor, data, listas que crescem, abas, janelas). Campo novo nunca nasce solto: usa o componente padrão ou cria um e registra lá.
11. Ao entregar algo que ajuda a vender o app (recurso novo, detalhe visual, diferencial), registrar em `docs/MARKETING.md`.
12. Mais de um chat trabalha na main ao mesmo tempo. Antes de começar e antes de cada push: `git pull --rebase`. Cada chat cuida da sua frente e dos seus arquivos (lista em `docs/FRENTES.md`); arquivo de outra frente só com mudança pequena, dita na mensagem do commit. Commit começa com o nome da frente (ex.: "Dicas: ...").
13. Laboratório (`src/lab`, versão nova das telas feita pelo sócio do dono): quem trabalha nele segue `docs/ONBOARDING_SOCIO.md`, só na branch `socio/ui` e só dentro de `src/lab`. Para esse trabalho, as regras 9 (lote sem perguntar) e 12 (main) não valem. As outras frentes não mexem em `src/lab`. Como as entregas entram na `main`: `docs/FRENTES.md`.
14. O que falta fazer está em `docs/FILA.md`. Ideia nova do dono entra lá, sem parar o trabalho em andamento, salvo "faça isso primeiro". Pergunta "o que falta?" se responde por essa lista. Tirar o que ficou pronto.
