-- Cadastros completos: endereço e CPF/CNPJ em clientes; dados de empresa (documento, responsável, contato, endereço)
-- em fornecedores e lojas (canais). O app confere os campos; aqui ficam o formato (objeto JSON) e o tamanho máximo.

alter table public.clientes
  add column endereco jsonb not null default '{}'::jsonb
    check (jsonb_typeof(endereco) = 'object' and pg_column_size(endereco) <= 2000),
  add column documento text not null default '' check (char_length(documento) <= 18);
-- Cliente antigo: a cidade vai para o endereço.
update public.clientes set endereco = jsonb_build_object('cidade', cidade) where cidade <> '' and endereco = '{}'::jsonb;

alter table public.fornecedores
  add column dados jsonb not null default '{}'::jsonb
    check (jsonb_typeof(dados) = 'object' and pg_column_size(dados) <= 3000);
-- Fornecedor antigo: o contato em texto livre vira o responsável.
update public.fornecedores set dados = jsonb_build_object('responsavel', left(contato, 60)) where contato <> '' and dados = '{}'::jsonb;

alter table public.canais
  add column dados jsonb
    check (dados is null or (jsonb_typeof(dados) = 'object' and pg_column_size(dados) <= 3000));
