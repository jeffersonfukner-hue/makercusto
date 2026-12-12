-- Lançamento detalhado (12/12/2026, autorizado pelo dono): forma do pagamento, quem pagou ou recebeu, CPF/CNPJ
-- e ligação com o cliente ou o fornecedor cadastrado. Vem lido do texto do extrato e serve para relatórios e a DRE.
alter table public.lancamentos
  add column forma text not null default '' check (forma in ('', 'pix', 'ted', 'doc', 'boleto', 'cartao_credito', 'cartao_debito', 'dinheiro', 'deposito', 'transferencia', 'tarifa', 'rendimento', 'outro')),
  add column contraparte text not null default '' check (char_length(contraparte) <= 120),
  add column documento text not null default '' check (documento ~ '^([0-9]{11}|[0-9]{14})?$'),
  add column cliente_id uuid references public.clientes (id) on delete set null,
  add column fornecedor_id uuid references public.fornecedores (id) on delete set null;
create index lancamentos_documento_idx on public.lancamentos (user_id, documento) where documento <> '';
create index lancamentos_contraparte_idx on public.lancamentos (user_id, contraparte) where contraparte <> '';

-- A chave estrangeira não passa pelo RLS: sem isto daria para ligar o lançamento ao cliente de outra pessoa.
create or replace function public.lancamento_parte_do_dono() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.cliente_id is not null and not exists (select 1 from public.clientes c where c.id = new.cliente_id and c.user_id = new.user_id) then
    raise exception 'Cliente não encontrado.';
  end if;
  if new.fornecedor_id is not null and not exists (select 1 from public.fornecedores f where f.id = new.fornecedor_id and f.user_id = new.user_id) then
    raise exception 'Fornecedor não encontrado.';
  end if;
  return new;
end $$;
revoke all on function public.lancamento_parte_do_dono() from public, anon, authenticated;
create trigger lancamentos_parte_do_dono before insert or update of cliente_id, fornecedor_id on public.lancamentos
  for each row execute function public.lancamento_parte_do_dono();
