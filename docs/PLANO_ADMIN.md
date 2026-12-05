# Área do super admin e analytics próprio (plano, 04/12/2026)

Pedido do dono: uma área só dele para fazer muita coisa sem pedir ao Claude, com um analytics próprio, enxuto, que ajude a decidir. Ainda não implementado.

## Já existe e vira a base
- Área do dono (`#/qa`, só com `sou_dono()`): aba Tarefas (docs/TAREFAS.md) e Teste guiado (docs/QA.md).
- Publicar e tirar do ar dicas e sites (tabela `dicas_publicadas`).

## Primeira versão (hipótese, para o dono aprovar)
- Painel com poucos números, sempre comparando com o período anterior:
  1. Visitas nas páginas de dica (quais trazem mais gente).
  2. Cliques no convite "Calcular grátis" (por dica).
  3. Cálculos feitos sem conta.
  4. Contas criadas e de onde vieram (dica, vídeo, direto).
  5. Contas que viraram pagas (conversão) e cancelamentos.
- Sem dados pessoais no analytics: só contagem por dia e por página (LGPD). Nada de rastrear pessoa.
- Gravação: tabela de eventos simples no Supabase (nome do evento, página, dia), escrita pelo app, lida só pelo dono.
- Depois: links de afiliado e textos editáveis pela área do admin, sem mexer no código.

## Fora por enquanto
- Gráficos detalhados, funil por pessoa, mapa de calor. Se um número não muda decisão, não entra.
