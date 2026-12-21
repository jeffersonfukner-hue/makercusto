# Laboratório do MakerCusto: guia do sócio

Você vai refazer as telas do MakerCusto para quem nunca usou um sistema de gestão. Seu espaço é o **Laboratório**: uma versão nova das telas dentro do próprio app, que só você e o Jefferson veem.

O sistema atual já calcula certo, mas confunde o usuário comum. A meta é uma pessoa leiga chegar sozinha ao primeiro resultado e querer voltar.

## Como funciona

| | Você | Jefferson |
|---|---|---|
| Onde trabalha | branch `socio/ui`, pasta `src/lab` | branch `main`, o resto |
| Decide | telas, menu, textos e fluxo do Laboratório | cálculos, banco, planos e publicação |

1. Você e o seu Claude constroem em `src/lab` e enviam para a `socio/ui`.
2. O Claude do Jefferson confere e junta na `main`. Não há aprovação item por item.
3. O Jefferson publica. Vocês dois testam em makercusto.com.br, no botão do frasco (no celular: Mais > Laboratório).
4. Quando chegar no ponto, o Laboratório vira o sistema oficial.

## Antes de começar

1. Aceite o convite do repositório no GitHub (chega por e-mail).
2. Conecte essa mesma conta do GitHub ao seu Claude e abra o repositório `jeffersonfukner-hue/makercusto` no Claude Code (computador ou web).
3. Entre em makercusto.com.br com a sua conta Google de sempre. O botão do Laboratório aparece depois da próxima publicação do Jefferson.

## Passo 1: preparar

```
Trabalhe no repositório jeffersonfukner-hue/makercusto, na branch socio/ui. Sou o sócio e cuido do Laboratório.

Leia, nesta ordem: docs/ONBOARDING_SOCIO.md, AGENTS.md, docs/PADROES.md, src/contratoLab.ts e tudo em src/lab.

Regras que valem para toda a conversa:
- Altere somente arquivos dentro de src/lab. Nunca envie nada para a main.
- Não mexa em banco, cálculo, login ou publicação.
- Reaproveite as funções de src/domain para qualquer conta. Não copie fórmula.
- Se faltar um dado, anote em "Pedidos para o app" em src/lab/NOTAS.md e siga com o que existe.

Instale as dependências, rode npm run lab:conferir e me diga se passou. Não crie nada ainda.
```

## Passo 2: diagnóstico

```
Use o sistema atual como alguém que vende peças impressas em 3D, sabe usar WhatsApp e nunca usou um sistema de gestão. Rode npm run dev, abra #/demo e percorra Início, Calculadora e Produto, no celular (360 px) e no computador.

A tarefa dessa pessoa: descobrir por quanto vender a primeira peça e guardar o resultado.

Liste onde ela trava, o que não entende e o que não precisava estar ali. Ordene pelo que mais faz a pessoa desistir. Separe o que você observou do que é suposição.
```

Junte a sua experiência a essa lista: o que você já apontou ao Jefferson vale mais que o palpite do Claude.

## Passo 3: proposta

```
Com o diagnóstico e as minhas observações abaixo, proponha o novo caminho da primeira peça: quais telas, o que cada uma pede, o que fica escondido até ser necessário e o texto dos botões. Mostre 2 opções bem diferentes e diga qual você escolheria e por quê. Não programe ainda.

Minhas observações:
[escreva aqui]
```

Escolhida a opção, peça para registrar em `src/lab/NOTAS.md`.

## Passo 4: construir uma tela por vez

```
Construa a tela [nome] do Laboratório conforme a opção escolhida.

- Componente em src/lab, ligado em src/lab/telas.ts, com a situação "em teste".
- Dados e gravação só pelo que chega em "dados" (src/contratoLab.ts).
- CSS em src/lab/lab.css, sempre começando com .lab.
- Funciona em 320 px, com teclado e nos temas claro e escuro.
- Trate conta vazia, campo faltando e erro ao salvar.

Teste no navegador com os dados de exemplo e me mostre as telas no celular e no computador.
```

## Passo 5: testar como leigo

```
Percorra a tela [nome] com a conta vazia, sem usar nada do que você sabe do código. Diga em cada passo o que a pessoa vê, o que ela acha que deve fazer e onde hesita. Corrija o que fez hesitar e repita.
```

Melhor ainda: dê o celular para alguém que nunca viu o app e só observe.

## Passo 6: entregar

```
Atualize a socio/ui com a origin/main, rode npm run lab:conferir e corrija o que falhar. Atualize src/lab/NOTAS.md. Faça o commit começando com "Lab: " e envie para a socio/ui. No fim, escreva um resumo de até 5 linhas para eu mandar ao Jefferson: o que mudou, o que testar e o que ficou pendente.
```

Mande o resumo ao Jefferson. Se o seu Claude só conseguir enviar para uma branch própria (acontece no Claude Code na web), peça a ele para abrir um pull request dessa branch para a `socio/ui`, nunca para a `main`, e aceite você mesmo.

## Para retomar em outro dia

```
Continue o Laboratório do MakerCusto na branch socio/ui. Leia docs/ONBOARDING_SOCIO.md e src/lab/NOTAS.md, atualize com a origin/main e me diga em até 5 linhas onde paramos e qual é o próximo passo.
```

Se preferir, transforme os passos 4 a 6 em uma skill sua.

## Cuidados

- **Dados reais:** com a sua conta, o Laboratório publicado mostra os dados da oficina do Jefferson. O que você salvar ou excluir vale de verdade. Para testar, use o botão "Usar dados de exemplo", no topo.
- **No seu computador:** `npm run dev` abre sem login e guarda tudo só no navegador. Endereço: `http://localhost:5173/#/laboratorio`.
- **Não crie** `.env.local` nem use `npm run preview` para testar: os dois podem ligar no banco real.
- **O repositório é público.** Nada de senha, dado de cliente ou conversa particular nos arquivos.

## Primeira entrega

Início, Calculadora e Produto: o caminho da primeira peça. Fica para depois: Financeiro, Pedidos, Canais de venda e o resto.

Pronto quando uma pessoa que nunca viu o app chegar ao preço da peça e salvar, sem pedir ajuda.
