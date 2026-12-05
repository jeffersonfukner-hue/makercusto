# Plano: equipe e empresa (pedido do dono, 05/12/2026)

Estado: fase 1 feita em 05/12/2026 (autorizada; migração 20261205050000_equipe.sql aplicada). Fases 2 e 3: proposta. Fica fora dos planos pagos por enquanto.

## Fase 1 (agora): sócio com acesso total aos mesmos dados
- Uma "oficina" por dono. Hoje cada dado é da pessoa (`user_id`). A oficina passa a ser o dono dela: quem é membro trabalha nos dados do dono.
- Banco: tabelas `oficinas` (nome, dono) e `oficina_membros` (e-mail convidado, usuário, papel, situação). Uma função `dono_efetivo()` devolve o dono da oficina de quem está logado (ou a própria pessoa). As regras de acesso das tabelas trocam `auth.uid()` por `dono_efetivo()`, e o `user_id` padrão das tabelas também. Plano e limites seguem os do dono.
- Convite: em Conta > Equipe, o dono digita o e-mail do sócio e escolhe o papel (Administrador ou Usuário). O app gera a mensagem com o link para mandar no WhatsApp ou por e-mail. O sócio entra com a conta Google daquele e-mail e o convite é aceito sozinho.
- Por que sem senha e sem e-mail automático: o login do app é pelo Google (sem senha para criar), e mandar e-mail pelo sistema pede serviço de e-mail. Dá para ligar depois.
- O dono pode remover o membro a qualquer hora. Cada registro continua sendo do dono.
- Teste: todos os testes de acesso do banco (rls*.test.ts) rodam de novo, mais um novo: membro vê e grava os dados do dono; quem não é membro não vê nada.

## Fase 2: papéis
- Administrador: tudo. Usuário: produtos, cálculos, pedidos e produção; sem Financeiro, Sócios, Planos e Equipe.
- Na fase 1 o papel já é guardado, mas todo membro tem acesso total.

## Fase 3: de pessoa física para empresa
- "Usar na empresa": a oficina ganha nome, CNPJ, endereço e dados fiscais (mesmos campos e conferência do cadastro de fornecedor). Os dados já cadastrados continuam na oficina, nada é copiado.
- Depois: mais de uma oficina por pessoa, com troca de oficina no menu.
