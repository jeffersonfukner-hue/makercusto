-- Dicas: o dono testa e publica (decisão do dono, 04/12/2026). O texto das dicas mora no código (src/dicas.ts);
-- aqui fica só quais estão liberadas para o público. Todo mundo lê; só o dono publica e despublica.
create table public.dicas_publicadas (
  dica_id text primary key check (char_length(dica_id) between 1 and 80 and dica_id ~ '^[a-z0-9-]+$'),
  publicada_em timestamptz not null default now()
);
alter table public.dicas_publicadas enable row level security;
revoke all on public.dicas_publicadas from anon, authenticated;
grant select on public.dicas_publicadas to anon, authenticated;
grant insert, delete on public.dicas_publicadas to authenticated;
create policy "todos leem" on public.dicas_publicadas for select to anon, authenticated using (true);
create policy "dono publica" on public.dicas_publicadas for insert to authenticated with check ((select public.sou_dono()));
create policy "dono despublica" on public.dicas_publicadas for delete to authenticated using ((select public.sou_dono()));
-- A dica da superfície lisa já foi testada pelo dono (29/11/2026).
insert into public.dicas_publicadas (dica_id) values ('superficie-lisa-relevo');
