-- Meus modelos do MakerMolde na conta (24/12/2026). O que a pessoa já fez, para abrir em qualquer aparelho.
-- Liberada pelo dono em 24/12/2026. Sem ela, o app funciona com a lista só no aparelho.
-- Só cria uma tabela nova e o gatilho dela. Não altera nem lê tabela que já existe.
-- Da oficina (dono_efetivo): o sócio da equipe vê os mesmos. Guarda a configuração, não o arquivo gerado.
-- mudou: relógio do aparelho em milissegundos; na dúvida entre dois aparelhos, vale a mudança mais nova.
-- excluido: a linha fica vazia por 180 dias, para o outro aparelho saber que é para tirar da lista também.
create table public.modelos_makermolde (
  user_id uuid not null default public.dono_efetivo() references auth.users (id) on delete cascade,
  id text not null check (id ~ '^[a-z0-9-]{6,40}$'),
  modelo text not null check (modelo ~ '^[a-z]{2,20}$'),
  nome text not null default '' check (char_length(nome) <= 80),
  medida text not null default '' check (char_length(medida) <= 120),
  mini text not null default '' check (mini = '' or (mini like 'data:image/%' and octet_length(mini) <= 40000)),
  cfg jsonb not null default '{}'::jsonb check (jsonb_typeof(cfg) = 'object' and octet_length(cfg::text) <= 40000),
  marca bigint,
  em bigint not null,
  mudou bigint not null,
  tem_anexo boolean not null default false,
  fora boolean not null default false, -- imagem ou peça grande demais: ficou só no aparelho em que foi feita
  anexo text check (anexo is null or octet_length(anexo) <= 200000),
  excluido boolean not null default false,
  atualizado_em timestamptz not null default now(),
  primary key (user_id, id)
);

-- Até 200 modelos e 10 MB de imagens e peças por oficina. Passou dos 10 MB, o modelo entra sem o anexo e avisa (fora).
create function public.modelos_makermolde_regras() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n integer; peso bigint;
begin
  new.atualizado_em := now();
  if new.excluido then
    new.nome := ''; new.medida := ''; new.mini := ''; new.cfg := '{}'::jsonb; new.marca := null; new.anexo := null; new.tem_anexo := false; new.fora := false;
    delete from public.modelos_makermolde m where m.user_id = new.user_id and m.id <> new.id and m.excluido and m.atualizado_em < now() - interval '180 days';
    return new;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('modelos_makermolde' || new.user_id::text, 0));
  select count(*), coalesce(sum(octet_length(m.anexo)), 0) into n, peso
    from public.modelos_makermolde m where m.user_id = new.user_id and m.id <> new.id and not m.excluido;
  if n >= 200 then raise exception 'Limite de 200 modelos por conta.' using errcode = 'check_violation'; end if;
  if new.anexo is not null and peso + octet_length(new.anexo) > 10000000 then new.anexo := null; new.fora := true; end if;
  return new;
end $$;
revoke all on function public.modelos_makermolde_regras() from public, anon, authenticated;
create trigger modelos_makermolde_regras before insert or update on public.modelos_makermolde
  for each row execute function public.modelos_makermolde_regras();

alter table public.modelos_makermolde enable row level security;
revoke all on public.modelos_makermolde from anon, authenticated;
grant select, insert, update, delete on public.modelos_makermolde to authenticated;
create policy "ver os proprios" on public.modelos_makermolde for select to authenticated using (user_id = (select public.dono_efetivo()));
create policy "criar os proprios" on public.modelos_makermolde for insert to authenticated with check (user_id = (select public.dono_efetivo()));
create policy "alterar os proprios" on public.modelos_makermolde for update to authenticated using (user_id = (select public.dono_efetivo())) with check (user_id = (select public.dono_efetivo()));
create policy "excluir os proprios" on public.modelos_makermolde for delete to authenticated using (user_id = (select public.dono_efetivo()));
